const MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX';
const KOKORO_ESM_URL = 'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm';
const TRANSFORMERS_ESM_URL =
  'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1/+esm';

let ttsInstance = null;
let initPromise = null;
let activeBackend = 'wasm';
let currentSessionId = 0;
let processingQueue = false;

/** @type {Array<{ requestId: string; sessionId: number; text: string; voice: string }>} */
const synthesisQueue = [];

function encodeWavPcm16(samples, sampleRate) {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeAscii = (offset, str) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(
      offset,
      clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff,
      true
    );
    offset += 2;
  }

  return buffer;
}

async function hasUsableWebGpu(preferCompact) {
  if (preferCompact) return false;
  try {
    if (!self.navigator || !('gpu' in self.navigator)) return false;
    const adapter = await self.navigator.gpu.requestAdapter();
    if (!adapter) return false;
    if ('isFallbackAdapter' in adapter && adapter.isFallbackAdapter) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function ensureKokoroLoaded(preferCompact = false) {
  if (ttsInstance) return ttsInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    self.postMessage({
      type: 'status',
      state: 'loading-runtime',
      message: 'Loading Kokoro ONNX runtime…',
    });

    const [{ KokoroTTS }, { env }] = await Promise.all([
      import(KOKORO_ESM_URL),
      import(TRANSFORMERS_ESM_URL),
    ]);

    env.allowLocalModels = false;
    // GitHub Pages has no COOP/COEP headers (crossOriginIsolated === false),
    // so force single-threaded WASM to prevent SharedArrayBuffer worker errors.
    if (!self.crossOriginIsolated && env.backends?.onnx?.wasm) {
      env.backends.onnx.wasm.numThreads = 1;
    }

    const fileProgress = new Map();
    let lastEmit = 0;

    const handleProgress = (info) => {
      if (!info || !info.file) return;
      if (info.status === 'progress') {
        fileProgress.set(info.file, {
          loaded: info.loaded ?? 0,
          total: info.total ?? 0,
        });
      } else if (info.status === 'done') {
        const prev = fileProgress.get(info.file);
        if (prev && prev.total > 0) {
          fileProgress.set(info.file, {
            loaded: prev.total,
            total: prev.total,
          });
        }
      }

      const now = performance.now();
      if (now - lastEmit < 80 && info.status !== 'done') return;
      lastEmit = now;

      let loadedBytes = 0;
      let totalBytes = 0;
      for (const item of fileProgress.values()) {
        loadedBytes += item.loaded;
        totalBytes += item.total;
      }
      const percent =
        totalBytes > 0
          ? Math.min(99, Math.round((loadedBytes / totalBytes) * 100))
          : 0;

      self.postMessage({
        type: 'model-progress',
        percent,
        loadedBytes,
        totalBytes,
        backend: activeBackend,
      });
    };

    const canUseWebGpu = await hasUsableWebGpu(preferCompact);

    if (canUseWebGpu) {
      try {
        activeBackend = 'webgpu';
        self.postMessage({
          type: 'status',
          state: 'loading-model',
          backend: 'webgpu',
        });
        ttsInstance = await KokoroTTS.from_pretrained(MODEL_ID, {
          dtype: 'fp32',
          device: 'webgpu',
          progress_callback: handleProgress,
        });
      } catch {
        fileProgress.clear();
        activeBackend = 'wasm';
      }
    }

    if (!ttsInstance) {
      activeBackend = 'wasm';
      self.postMessage({
        type: 'status',
        state: 'loading-model',
        backend: 'wasm',
      });
      ttsInstance = await KokoroTTS.from_pretrained(MODEL_ID, {
        dtype: 'q8',
        device: 'wasm',
        progress_callback: handleProgress,
      });
    }

    self.postMessage({
      type: 'ready',
      backend: activeBackend,
    });

    return ttsInstance;
  })().catch((err) => {
    initPromise = null;
    throw err;
  });

  return initPromise;
}

async function drainSynthesisQueue(preferCompact = false) {
  if (processingQueue) return;
  processingQueue = true;

  try {
    while (synthesisQueue.length > 0) {
      const job = synthesisQueue.shift();
      if (!job || job.sessionId !== currentSessionId) {
        continue;
      }

      if (!job.text || !/[A-Za-z0-9]/.test(job.text)) {
        self.postMessage({
          type: 'chunk-empty',
          requestId: job.requestId,
          sessionId: job.sessionId,
        });
        continue;
      }

      try {
        const tts = await ensureKokoroLoaded(preferCompact);
        if (job.sessionId !== currentSessionId) continue;

        const rawAudio = await tts.generate(job.text, {
          voice: job.voice || 'af_heart',
          speed: 1,
        });

        if (job.sessionId !== currentSessionId) continue;

        if (!rawAudio?.audio || rawAudio.audio.length === 0) {
          self.postMessage({
            type: 'chunk-empty',
            requestId: job.requestId,
            sessionId: job.sessionId,
          });
          continue;
        }

        const samples = rawAudio.audio;
        const sampleRate = rawAudio.sampling_rate || 24000;
        const wavBuffer = encodeWavPcm16(samples, sampleRate);

        self.postMessage(
          {
            type: 'chunk-ready',
            requestId: job.requestId,
            sessionId: job.sessionId,
            wavBuffer,
          },
          [wavBuffer]
        );
      } catch (err) {
        if (job.sessionId === currentSessionId) {
          self.postMessage({
            type: 'chunk-error',
            requestId: job.requestId,
            sessionId: job.sessionId,
            error:
              err instanceof Error ? err.message : 'Audio synthesis failed',
          });
        }
      }
    }
  } finally {
    processingQueue = false;
  }
}

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data.type !== 'string') return;

  if (data.type === 'init') {
    ensureKokoroLoaded(Boolean(data.preferCompact)).catch((err) => {
      self.postMessage({
        type: 'init-error',
        error:
          err instanceof Error ? err.message : 'Failed to load Kokoro model',
      });
    });
    return;
  }

  if (data.type === 'cancel') {
    if (typeof data.sessionId === 'number') {
      currentSessionId = data.sessionId;
    } else {
      currentSessionId += 1;
    }
    synthesisQueue.length = 0;
    return;
  }

  if (data.type === 'synthesize') {
    if (
      typeof data.sessionId === 'number' &&
      data.sessionId < currentSessionId
    ) {
      return;
    }
    if (
      typeof data.sessionId === 'number' &&
      data.sessionId > currentSessionId
    ) {
      currentSessionId = data.sessionId;
      for (let i = synthesisQueue.length - 1; i >= 0; i--) {
        if (synthesisQueue[i].sessionId < currentSessionId) {
          synthesisQueue.splice(i, 1);
        }
      }
    }
    synthesisQueue.push({
      requestId: data.requestId,
      sessionId: data.sessionId,
      text: data.text,
      voice: data.voice || 'af_heart',
    });
    void drainSynthesisQueue(Boolean(data.preferCompact));
  }
});
