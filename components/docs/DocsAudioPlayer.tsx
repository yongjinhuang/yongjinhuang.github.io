'use client';

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  HiPlay,
  HiPause,
  HiBackward,
  HiForward,
  HiXMark,
  HiSpeakerWave,
  HiAdjustmentsHorizontal,
  HiCheck,
  HiChevronDown,
  HiChevronUp,
  HiEye,
} from 'react-icons/hi2';
import { cn } from '@/lib/utils';
import {
  DOCS_STORAGE_KEYS,
  KOKORO_VOICES,
  extractSpeechSegments,
  findBestSpeechSegmentIndex,
  registerWarmKokoroSynthesizer,
  type KokoroVoiceId,
} from '@/lib/docs';
import { LruCache } from '@/lib/docs/lru-cache';
import { useDismissablePopover } from '@/lib/docs/hooks/useDismissablePopover';

type TtsEngine = 'kokoro' | 'browser';

const SPEED_OPTIONS = [0.85, 1, 1.15, 1.25, 1.5] as const;
const CHUNK_BLOB_CACHE_MAX = 16;
const SHORT_CLIP_CACHE_MAX = 48;

interface StoredTtsPrefs {
  readonly engine?: TtsEngine;
  readonly voice?: KokoroVoiceId;
  readonly speed?: number;
  readonly followAlong?: boolean;
}

interface PendingRequest {
  resolve: (blobUrl: string) => void;
  reject: (err: Error) => void;
}

// Module-level singleton Worker so switching docs or closing/reopening the bar
// keeps the loaded Kokoro-82M ONNX session warm in memory (0ms reload).
let sharedWorker: Worker | null = null;
let sharedModelReady = false;
let workerSessionCounter = 1;
let activePlayerBusy = false;
let shortClipRequestCounter = 0;
const pendingWorkerRequests = new Map<string, PendingRequest>();
const workerListeners = new Set<(msg: Record<string, unknown>) => void>();
const shortClipCache = new LruCache<string, string>(
  SHORT_CLIP_CACHE_MAX,
  (_key, url) => {
    if (url) {
      URL.revokeObjectURL(url);
    }
  }
);
const shortClipInflight = new Map<string, Promise<string | null>>();

async function synthesizeKokoroShortClip(
  text: string,
  voice: KokoroVoiceId
): Promise<string | null> {
  const trimmed = text.trim();
  if (!trimmed) return null;
  if (!sharedWorker || !sharedModelReady || activePlayerBusy) {
    return null;
  }

  const cacheKey = `${voice}:${trimmed}`;
  const cached = shortClipCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const inflight = shortClipInflight.get(cacheKey);
  if (inflight) return inflight;

  const worker = sharedWorker;
  const sessionId = workerSessionCounter;
  shortClipRequestCounter += 1;
  const requestId = `glossary:${sessionId}:${shortClipRequestCounter}:${Math.random().toString(36).slice(2, 8)}`;

  const promise = new Promise<string>((resolve, reject) => {
    pendingWorkerRequests.set(requestId, { resolve, reject });
    worker.postMessage({
      type: 'synthesize',
      requestId,
      sessionId,
      text: trimmed,
      voice,
    });
  })
    .then((blobUrl) => {
      if (!blobUrl) return null;
      shortClipCache.set(cacheKey, blobUrl);
      return activePlayerBusy ? null : blobUrl;
    })
    .catch(() => null)
    .finally(() => {
      shortClipInflight.delete(cacheKey);
    });

  shortClipInflight.set(cacheKey, promise);
  return promise;
}

if (typeof window !== 'undefined') {
  registerWarmKokoroSynthesizer(synthesizeKokoroShortClip);
}

function getOrCreateKokoroWorker(): Worker {
  if (sharedWorker) return sharedWorker;
  const worker = new Worker('/workers/kokoro-tts.worker.js', {
    type: 'module',
  });
  worker.addEventListener('message', (event: MessageEvent) => {
    const data = event.data as Record<string, unknown> | null;
    if (!data || typeof data.type !== 'string') return;

    if (data.type === 'ready') {
      sharedModelReady = true;
    }

    if (data.type === 'chunk-ready' && typeof data.requestId === 'string') {
      const pending = pendingWorkerRequests.get(data.requestId);
      if (pending && data.wavBuffer instanceof ArrayBuffer) {
        pendingWorkerRequests.delete(data.requestId);
        const blob = new Blob([data.wavBuffer], { type: 'audio/wav' });
        const url = URL.createObjectURL(blob);
        pending.resolve(url);
      }
      return;
    }

    if (data.type === 'chunk-empty' && typeof data.requestId === 'string') {
      const pending = pendingWorkerRequests.get(data.requestId);
      if (pending) {
        pendingWorkerRequests.delete(data.requestId);
        pending.resolve('');
      }
      return;
    }

    if (data.type === 'chunk-error' && typeof data.requestId === 'string') {
      const pending = pendingWorkerRequests.get(data.requestId);
      if (pending) {
        pendingWorkerRequests.delete(data.requestId);
        pending.reject(
          new Error(
            typeof data.error === 'string'
              ? data.error
              : 'Kokoro synthesis failed'
          )
        );
      }
      return;
    }

    if (data.type === 'init-error') {
      for (const [, req] of pendingWorkerRequests) {
        req.reject(
          new Error(
            typeof data.error === 'string'
              ? data.error
              : 'Failed to load Kokoro model'
          )
        );
      }
      pendingWorkerRequests.clear();
    }

    for (const listener of workerListeners) {
      listener(data);
    }
  });

  const handleWorkerCrash = () => {
    worker.terminate();
    if (sharedWorker === worker) {
      sharedWorker = null;
      sharedModelReady = false;
    }
    const crashMsg = 'Audio engine stopped — try System Voice mode';
    for (const [, req] of pendingWorkerRequests) {
      req.reject(new Error(crashMsg));
    }
    pendingWorkerRequests.clear();
    for (const listener of workerListeners) {
      listener({ type: 'init-error', error: crashMsg });
    }
  };

  worker.addEventListener('error', handleWorkerCrash);
  worker.addEventListener('messageerror', handleWorkerCrash);

  sharedWorker = worker;
  return worker;
}

export interface AudioSeekRequest {
  readonly id: number;
  readonly startLine: number | null;
  readonly text: string;
}

export interface AudioReadingSyncState {
  readonly activeLine: number | null;
  readonly isPlaying: boolean;
  readonly followAlong: boolean;
}

export interface DocsAudioPlayerProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly docKey: string;
  readonly docTitle: string;
  readonly vaultLabel: string;
  readonly markdown: string;
  readonly seekRequest?: AudioSeekRequest | null;
  readonly onReadingSyncChange?: (state: AudioReadingSyncState) => void;
  readonly onJumpToSection?: (slug: string) => void;
}

export function DocsAudioPlayer({
  isOpen,
  onClose,
  docKey,
  docTitle,
  vaultLabel,
  markdown,
  seekRequest,
  onReadingSyncChange,
  onJumpToSection,
}: DocsAudioPlayerProps) {
  const [engine, setEngine] = useState<TtsEngine>('kokoro');
  const [voice, setVoice] = useState<KokoroVoiceId>('af_heart');
  const [speed, setSpeed] = useState<number>(1);
  const [followAlong, setFollowAlong] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [modelState, setModelState] = useState<
    'idle' | 'loading' | 'ready' | 'error'
  >(() => (sharedModelReady ? 'ready' : 'idle'));
  const [modelPercent, setModelPercent] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const pausedSegmentRef = useRef<number | null>(null);
  const settingsRef = useRef<HTMLDivElement>(null);
  const settingsTriggerRef = useRef<HTMLButtonElement>(null);
  const chunkBlobUrlsRef = useRef<LruCache<string, string> | null>(null);
  const deferredRevokeUrlsRef = useRef<Set<string>>(new Set());
  const inflightChunksRef = useRef<Map<string, Promise<string>>>(new Map());
  const mountedRef = useRef(true);
  const cacheGenerationRef = useRef(0);
  const pendingVoiceResumeRef = useRef<number | null>(null);
  const playTokenRef = useRef(0);
  const sessionIdRef = useRef(workerSessionCounter);
  const playerActiveRef = useRef(false);
  const speedRef = useRef(speed);
  const playNextRef = useRef<((idx: number) => Promise<void>) | null>(null);
  const handledSeekIdRef = useRef<number>(0);

  const revokeDeferredUrls = useCallback((keepUrl?: string) => {
    if (deferredRevokeUrlsRef.current.size === 0) return;
    for (const url of Array.from(deferredRevokeUrlsRef.current)) {
      if (keepUrl && url === keepUrl) continue;
      URL.revokeObjectURL(url);
      deferredRevokeUrlsRef.current.delete(url);
    }
  }, []);

  const cleanupAudioElement = useCallback((audio: HTMLAudioElement) => {
    audio.pause();
    audio.onended = null;
    audio.onerror = null;
    audio.removeAttribute('src');
    audio.load();
  }, []);

  const setAudioElement = useCallback(
    (el: HTMLAudioElement | null) => {
      audioRef.current = el;
      if (!el) return;
      return () => {
        cleanupAudioElement(el);
        if (audioRef.current === el) {
          audioRef.current = null;
        }
      };
    },
    [cleanupAudioElement]
  );

  const resetAudioElement = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      cleanupAudioElement(audio);
    }
    revokeDeferredUrls();
  }, [cleanupAudioElement, revokeDeferredUrls]);

  const getChunkBlobCache = useCallback(() => {
    if (!chunkBlobUrlsRef.current) {
      chunkBlobUrlsRef.current = new LruCache<string, string>(
        CHUNK_BLOB_CACHE_MAX,
        (_key, url) => {
          if (!url) return;
          if (url === audioRef.current?.src) {
            deferredRevokeUrlsRef.current.add(url);
          } else {
            URL.revokeObjectURL(url);
          }
        }
      );
    }
    return chunkBlobUrlsRef.current;
  }, []);

  useEffect(() => {
    activePlayerBusy = isOpen && (isPlaying || isSynthesizing);
  }, [isOpen, isPlaying, isSynthesizing]);

  const segments = useMemo(
    () => (isOpen ? extractSpeechSegments(markdown) : []),
    [isOpen, markdown]
  );

  const cjkRatio = useMemo(() => {
    if (segments.length === 0) return 0;
    const cjkCount = segments.filter((s) => s.isCjk).length;
    return cjkCount / segments.length;
  }, [segments]);

  // Hydrate saved TTS preferences
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DOCS_STORAGE_KEYS.ttsPrefs);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredTtsPrefs;
        if (parsed.engine === 'kokoro' || parsed.engine === 'browser') {
          setEngine(parsed.engine);
        }
        if (parsed.voice && KOKORO_VOICES.some((v) => v.id === parsed.voice)) {
          setVoice(parsed.voice);
        }
        if (
          typeof parsed.speed === 'number' &&
          SPEED_OPTIONS.includes(parsed.speed as (typeof SPEED_OPTIONS)[number])
        ) {
          setSpeed(parsed.speed);
        }
        if (typeof parsed.followAlong === 'boolean') {
          setFollowAlong(parsed.followAlong);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const persistPrefs = useCallback(
    (next: {
      engine?: TtsEngine;
      voice?: KokoroVoiceId;
      speed?: number;
      followAlong?: boolean;
    }) => {
      try {
        const payload: StoredTtsPrefs = {
          engine: next.engine ?? engine,
          voice: next.voice ?? voice,
          speed: next.speed ?? speed,
          followAlong: next.followAlong ?? followAlong,
        };
        window.localStorage.setItem(
          DOCS_STORAGE_KEYS.ttsPrefs,
          JSON.stringify(payload)
        );
      } catch {
        // Ignore storage errors
      }
    },
    [engine, voice, speed, followAlong]
  );

  const revokeAllCachedUrls = useCallback(() => {
    cacheGenerationRef.current += 1;
    chunkBlobUrlsRef.current?.clear();
    inflightChunksRef.current.clear();
  }, []);

  const stopPlayback = useCallback(() => {
    const wasPlayerActive = playerActiveRef.current || activePlayerBusy;
    const speechActive =
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      (window.speechSynthesis.speaking || window.speechSynthesis.paused);

    playerActiveRef.current = false;
    activePlayerBusy = false;
    playTokenRef.current += 1;
    pausedSegmentRef.current = null;
    pendingVoiceResumeRef.current = null;

    if (wasPlayerActive) {
      workerSessionCounter += 1;
      sessionIdRef.current = workerSessionCounter;
      for (const [, req] of pendingWorkerRequests) {
        req.reject(new Error('Kokoro synthesis cancelled'));
      }
      pendingWorkerRequests.clear();

      if (sharedWorker) {
        sharedWorker.postMessage({
          type: 'cancel',
          sessionId: sessionIdRef.current,
        });
      }
    } else {
      sessionIdRef.current = workerSessionCounter;
    }

    if (
      (wasPlayerActive || speechActive) &&
      typeof window !== 'undefined' &&
      'speechSynthesis' in window
    ) {
      window.speechSynthesis.cancel();
    }

    resetAudioElement();
    setIsPlaying(false);
    setIsSynthesizing(false);
  }, [resetAudioElement]);

  const pausePlayback = useCallback(() => {
    activePlayerBusy = false;
    const audioPlaying = Boolean(
      audioRef.current && !audioRef.current.paused && audioRef.current.src
    );
    const speechSpeaking =
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      window.speechSynthesis.speaking;

    if (audioPlaying || speechSpeaking) {
      pausedSegmentRef.current = currentIndex;
      if (audioPlaying && audioRef.current) {
        audioRef.current.pause();
      }
      if (speechSpeaking) {
        window.speechSynthesis.pause();
      }
    } else {
      playTokenRef.current += 1;
      pausedSegmentRef.current = null;
    }

    setIsPlaying(false);
    setIsSynthesizing(false);
  }, [currentIndex]);

  // Subscribe to Kokoro worker status / progress messages while open
  useEffect(() => {
    if (!isOpen || engine !== 'kokoro') return;

    const worker = getOrCreateKokoroWorker();
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

    const handleWorkerMsg = (data: Record<string, unknown>) => {
      if (data.type === 'status') {
        setModelState('loading');
      } else if (data.type === 'model-progress') {
        setModelState('loading');
        if (typeof data.percent === 'number') {
          setModelPercent(data.percent);
        }
      } else if (data.type === 'ready') {
        setModelState('ready');
        setModelPercent(100);
        setErrorMsg(null);
      } else if (data.type === 'init-error') {
        setModelState('error');
        setErrorMsg(
          typeof data.error === 'string'
            ? data.error
            : 'Unable to load Kokoro Neural voice model'
        );
      }
    };

    workerListeners.add(handleWorkerMsg);
    if (!sharedModelReady) {
      setModelState('loading');
      worker.postMessage({ type: 'init', preferCompact: isMobile });
    } else {
      setModelState('ready');
    }

    return () => {
      workerListeners.delete(handleWorkerMsg);
    };
  }, [isOpen, engine]);

  const resetPlayerSession = useCallback(() => {
    stopPlayback();
    revokeAllCachedUrls();
    setCurrentIndex(0);
    setErrorMsg(null);
  }, [stopPlayback, revokeAllCachedUrls]);

  // Reset state when switching documents
  useEffect(() => {
    resetPlayerSession();
  }, [docKey, resetPlayerSession]);

  // Stop playback cleanly when closing the audio bar
  useEffect(() => {
    if (!isOpen) {
      resetPlayerSession();
    }
  }, [isOpen, resetPlayerSession]);

  // Update HTMLAudioElement playbackRate live when speed changes
  useEffect(() => {
    speedRef.current = speed;
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  useDismissablePopover({
    isOpen: settingsOpen,
    containerRef: settingsRef,
    triggerRef: settingsTriggerRef,
    onClose: closeSettings,
    stopEscapePropagation: true,
  });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopPlayback();
      revokeAllCachedUrls();
      revokeDeferredUrls();
    };
  }, [stopPlayback, revokeAllCachedUrls, revokeDeferredUrls]);

  const synthesizeKokoroChunk = useCallback(
    (segIdx: number): Promise<string> => {
      const seg = segments[segIdx];
      if (!seg) return Promise.reject(new Error('Invalid segment'));

      const cache = getChunkBlobCache();
      const cacheKey = `${docKey}:${voice}:${segIdx}`;
      const cached = cache.get(cacheKey);
      if (cached !== undefined) return Promise.resolve(cached);

      const inflight = inflightChunksRef.current.get(cacheKey);
      if (inflight) return inflight;

      const worker = getOrCreateKokoroWorker();
      const requestId = `${sessionIdRef.current}:${cacheKey}:${Math.random().toString(36).slice(2, 8)}`;
      const gen = cacheGenerationRef.current;

      const promise = new Promise<string>((resolve, reject) => {
        pendingWorkerRequests.set(requestId, { resolve, reject });
        worker.postMessage({
          type: 'synthesize',
          requestId,
          sessionId: sessionIdRef.current,
          text: seg.kokoroText,
          voice,
        });
      })
        .then((blobUrl) => {
          if (!mountedRef.current || gen !== cacheGenerationRef.current) {
            if (blobUrl) {
              URL.revokeObjectURL(blobUrl);
            }
            throw new Error('Stale audio chunk');
          }
          getChunkBlobCache().set(cacheKey, blobUrl);
          return blobUrl;
        })
        .finally(() => {
          if (inflightChunksRef.current.get(cacheKey) === promise) {
            inflightChunksRef.current.delete(cacheKey);
          }
        });

      inflightChunksRef.current.set(cacheKey, promise);
      return promise;
    },
    [segments, docKey, voice, getChunkBlobCache]
  );

  const playFromIndex = useCallback(
    async (idx: number) => {
      if (segments.length === 0) return;
      if (idx < 0 || idx >= segments.length) {
        stopPlayback();
        setCurrentIndex(0);
        return;
      }

      playTokenRef.current += 1;
      const myToken = playTokenRef.current;
      playerActiveRef.current = true;
      activePlayerBusy = true;
      pausedSegmentRef.current = null;
      setCurrentIndex(idx);
      setIsPlaying(true);
      setErrorMsg(null);

      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }

      // Unlock iOS silent-switch playback channel when AudioSession API exists
      if (typeof navigator !== 'undefined' && 'audioSession' in navigator) {
        try {
          (
            navigator as Navigator & { audioSession: { type: string } }
          ).audioSession.type = 'playback';
        } catch {
          // Ignore unsupported environments
        }
      }

      const seg = segments[idx];
      const useBrowserForSegment = engine === 'browser' || seg.isCjk;

      // Prefetch upcoming English chunks on Kokoro worker in background!
      if (engine === 'kokoro') {
        for (const offset of [1, 2]) {
          const nextSeg = segments[idx + offset];
          if (nextSeg && !nextSeg.isCjk) {
            void synthesizeKokoroChunk(idx + offset).catch(() => {
              // Silent prefetch error
            });
          }
        }
      }

      if (useBrowserForSegment) {
        resetAudioElement();
        setIsSynthesizing(false);
        if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
          playerActiveRef.current = false;
          activePlayerBusy = false;
          setErrorMsg('Speech synthesis is not supported in this browser.');
          setIsPlaying(false);
          return;
        }
        const utterance = new SpeechSynthesisUtterance(
          seg.isCjk ? seg.text : seg.kokoroText
        );
        utterance.lang = seg.isCjk ? 'zh-CN' : 'en-US';
        utterance.rate = speedRef.current;
        utterance.onend = () => {
          if (playTokenRef.current !== myToken) return;
          if (idx + 1 < segments.length) {
            void playNextRef.current?.(idx + 1);
          } else {
            playerActiveRef.current = false;
            activePlayerBusy = false;
            setIsPlaying(false);
          }
        };
        utterance.onerror = () => {
          if (playTokenRef.current !== myToken) return;
          playerActiveRef.current = false;
          activePlayerBusy = false;
          setIsPlaying(false);
        };
        window.speechSynthesis.speak(utterance);
        return;
      }

      try {
        setIsSynthesizing(true);
        const blobUrl = await synthesizeKokoroChunk(idx);
        if (playTokenRef.current !== myToken) return;
        setIsSynthesizing(false);

        if (!blobUrl) {
          if (idx + 1 < segments.length) {
            void playNextRef.current?.(idx + 1);
          } else {
            playerActiveRef.current = false;
            activePlayerBusy = false;
            setIsPlaying(false);
          }
          return;
        }

        const audio = audioRef.current;
        if (!audio) {
          playerActiveRef.current = false;
          activePlayerBusy = false;
          setIsPlaying(false);
          return;
        }
        audio.src = blobUrl;
        revokeDeferredUrls(blobUrl);
        audio.playbackRate = speedRef.current;
        audio.onended = () => {
          if (playTokenRef.current !== myToken) return;
          if (idx + 1 < segments.length) {
            void playNextRef.current?.(idx + 1);
          } else {
            playerActiveRef.current = false;
            activePlayerBusy = false;
            setIsPlaying(false);
          }
        };
        await audio.play();
      } catch (err) {
        if (playTokenRef.current !== myToken) return;
        playerActiveRef.current = false;
        activePlayerBusy = false;
        setIsSynthesizing(false);
        setIsPlaying(false);
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Audio playback failed — try System Voice mode'
        );
      }
    },
    [
      segments,
      engine,
      stopPlayback,
      resetAudioElement,
      revokeDeferredUrls,
      synthesizeKokoroChunk,
    ]
  );

  useEffect(() => {
    playNextRef.current = playFromIndex;
  }, [playFromIndex]);

  // Clear cached audio blobs when voice changes and resume with the fresh voice if requested
  useEffect(() => {
    revokeAllCachedUrls();
    const resumeIdx = pendingVoiceResumeRef.current;
    if (resumeIdx !== null) {
      pendingVoiceResumeRef.current = null;
      void playNextRef.current?.(resumeIdx);
    }
  }, [voice, revokeAllCachedUrls]);

  // Handle "Listen from here" external seek requests from SelectionActionToolbar
  useEffect(() => {
    if (!isOpen || !seekRequest || segments.length === 0) return;
    if (handledSeekIdRef.current === seekRequest.id) return;
    handledSeekIdRef.current = seekRequest.id;
    setMinimized(false);
    const targetIdx = findBestSpeechSegmentIndex(segments, {
      startLine: seekRequest.startLine,
      text: seekRequest.text,
    });
    void playFromIndex(targetIdx);
  }, [isOpen, seekRequest, segments, playFromIndex]);

  // Broadcast active spoken line to DocsViewer for Immersion Reading highlighting & auto-scroll
  useEffect(() => {
    if (!onReadingSyncChange) return;
    if (!isOpen || segments.length === 0) {
      onReadingSyncChange({
        activeLine: null,
        isPlaying: false,
        followAlong,
      });
      return;
    }
    const seg = segments[currentIndex];
    onReadingSyncChange({
      activeLine: seg?.startLine ?? null,
      isPlaying,
      followAlong,
    });
  }, [
    isOpen,
    segments,
    currentIndex,
    isPlaying,
    followAlong,
    onReadingSyncChange,
  ]);

  const togglePlayPause = useCallback(() => {
    if (isPlaying) {
      pausePlayback();
      return;
    }
    if (pausedSegmentRef.current === currentIndex) {
      const audio = audioRef.current;
      if (audio && audio.src && audio.currentTime > 0 && !audio.ended) {
        pausedSegmentRef.current = null;
        playerActiveRef.current = true;
        activePlayerBusy = true;
        audio.playbackRate = speedRef.current;
        setIsPlaying(true);
        void audio.play().catch(() => {
          void playFromIndex(currentIndex);
        });
        return;
      }
      if (
        typeof window !== 'undefined' &&
        'speechSynthesis' in window &&
        window.speechSynthesis.paused
      ) {
        pausedSegmentRef.current = null;
        playerActiveRef.current = true;
        activePlayerBusy = true;
        window.speechSynthesis.resume();
        setIsPlaying(true);
        return;
      }
    }
    void playFromIndex(currentIndex);
  }, [isPlaying, currentIndex, pausePlayback, playFromIndex]);

  const currentIndexRef = useRef(currentIndex);
  const isPlayingRef = useRef(isPlaying);
  const segmentsLengthRef = useRef(segments.length);
  const togglePlayPauseRef = useRef(togglePlayPause);
  const pausePlaybackRef = useRef(pausePlayback);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
    isPlayingRef.current = isPlaying;
    segmentsLengthRef.current = segments.length;
    togglePlayPauseRef.current = togglePlayPause;
    pausePlaybackRef.current = pausePlayback;
  }, [
    currentIndex,
    isPlaying,
    segments.length,
    togglePlayPause,
    pausePlayback,
  ]);

  const hasMediaSession = isOpen && segments.length > 0;
  const activeSectionTitle = segments[currentIndex]?.sectionTitle ?? '';

  // Register stable OS / Lock Screen MediaSession action handlers once while active
  useEffect(() => {
    if (
      !hasMediaSession ||
      typeof navigator === 'undefined' ||
      !('mediaSession' in navigator)
    ) {
      return;
    }
    const actions = ['play', 'pause', 'previoustrack', 'nexttrack'] as const;
    try {
      navigator.mediaSession.setActionHandler('play', () => {
        if (!isPlayingRef.current) togglePlayPauseRef.current();
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        pausePlaybackRef.current();
      });
      navigator.mediaSession.setActionHandler('previoustrack', () => {
        void playNextRef.current?.(Math.max(0, currentIndexRef.current - 1));
      });
      navigator.mediaSession.setActionHandler('nexttrack', () => {
        if (currentIndexRef.current + 1 < segmentsLengthRef.current) {
          void playNextRef.current?.(currentIndexRef.current + 1);
        }
      });
    } catch {
      // Ignore MediaSession errors
    }

    return () => {
      try {
        for (const action of actions) {
          navigator.mediaSession.setActionHandler(action, null);
        }
        navigator.mediaSession.metadata = null;
        navigator.mediaSession.playbackState = 'none';
      } catch {
        // Ignore MediaSession cleanup errors
      }
    };
  }, [hasMediaSession]);

  // Update MediaMetadata only when doc or active section changes
  useEffect(() => {
    if (
      !hasMediaSession ||
      typeof navigator === 'undefined' ||
      !('mediaSession' in navigator) ||
      typeof MediaMetadata === 'undefined'
    ) {
      return;
    }
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: activeSectionTitle
          ? `${docTitle} — ${activeSectionTitle}`
          : docTitle,
        artist: vaultLabel,
        album: 'Knowledge Base Audio Reader',
      });
    } catch {
      // Ignore MediaSession metadata errors
    }
  }, [hasMediaSession, docTitle, vaultLabel, activeSectionTitle]);

  // Sync MediaSession playbackState cleanly
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return;
    }
    try {
      if (!hasMediaSession) {
        navigator.mediaSession.playbackState = 'none';
      } else if (isPlaying) {
        navigator.mediaSession.playbackState = 'playing';
      } else {
        navigator.mediaSession.playbackState =
          pausedSegmentRef.current !== null || currentIndex > 0
            ? 'paused'
            : 'none';
      }
    } catch {
      // Ignore MediaSession playbackState errors
    }
  }, [hasMediaSession, isPlaying, currentIndex]);

  if (!isOpen) return null;

  const activeSegment = segments[currentIndex];
  const progressPct =
    segments.length > 0
      ? Math.round(
          ((isPlaying || currentIndex > 0 ? currentIndex + 1 : 0) /
            segments.length) *
            100
        )
      : 0;
  const remainingMinutes =
    segments.length > 0
      ? Math.max(
          1,
          Math.ceil(((segments.length - currentIndex) * 14) / 60 / speed)
        )
      : 0;

  const cycleSpeed = () => {
    const idx = SPEED_OPTIONS.indexOf(speed as (typeof SPEED_OPTIONS)[number]);
    const nextSpeed = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setSpeed(nextSpeed);
    persistPrefs({ speed: nextSpeed });
  };

  return (
    <div
      data-docs-ui="true"
      role="region"
      aria-label="Document audio reader"
      className={cn(
        'fixed lg:absolute z-30 rounded-2xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)]/95 backdrop-blur-md shadow-2xl overflow-visible bottom-[max(0.75rem,env(safe-area-inset-bottom))]',
        minimized
          ? 'right-4 sm:right-6 w-auto max-w-[calc(100vw-2rem)]'
          : 'left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-[min(36rem,calc(100%-2rem))]'
      )}
    >
      <audio ref={setAudioElement} preload="auto" className="hidden" />

      {/* Top Segment / Model Download Progress Bar */}
      <div className="h-1 w-full bg-black/[0.06] dark:bg-white/10 rounded-t-2xl overflow-hidden">
        <div
          className={cn(
            'h-full transition-[width] duration-200',
            engine === 'kokoro' && modelState === 'loading'
              ? 'bg-amber-500 animate-pulse'
              : 'bg-accent'
          )}
          style={{
            width: `${
              engine === 'kokoro' && modelState === 'loading'
                ? Math.max(8, modelPercent)
                : progressPct
            }%`,
          }}
        />
      </div>

      {minimized ? (
        <div className="px-2.5 py-1.5 flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            disabled={segments.length === 0}
            onClick={togglePlayPause}
            aria-label={isPlaying ? 'Pause audio' : 'Play document audio'}
            className="h-11 sm:h-8 px-3 sm:px-2.5 rounded-lg inline-flex items-center justify-center gap-1.5 bg-accent text-accent-foreground font-bold text-xs hover:opacity-90 disabled:opacity-40 transition-[opacity,transform] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1"
          >
            {isSynthesizing ? (
              <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
            ) : isPlaying ? (
              <HiPause aria-hidden="true" className="w-3.5 h-3.5" />
            ) : (
              <HiPlay aria-hidden="true" className="w-3.5 h-3.5" />
            )}
            <span className="font-mono tabular-nums text-xs">
              {segments.length > 0
                ? `${currentIndex + 1}/${segments.length}`
                : '0/0'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMinimized(false)}
            aria-label="Expand audio player"
            title="Expand audio player"
            className="w-11 h-11 sm:w-8 sm:h-8 rounded-lg inline-flex items-center justify-center text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)] hover:bg-[var(--docs-chrome-bg)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <HiChevronUp aria-hidden="true" className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              stopPlayback();
              onClose();
            }}
            aria-label="Close audio player"
            className="w-11 h-11 sm:w-8 sm:h-8 rounded-lg inline-flex items-center justify-center text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)] hover:bg-[var(--docs-chrome-bg)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <HiXMark aria-hidden="true" className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="p-2.5 sm:px-3.5 sm:py-2.5 flex flex-col gap-1.5">
          {/* Status & Current Sentence Preview */}
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-accent/12 text-accent-text font-medium tabular-nums shrink-0">
                {engine === 'kokoro'
                  ? modelState === 'loading'
                    ? `Kokoro Neural · ${modelPercent}%`
                    : activeSegment?.isCjk
                      ? 'System Voice (ZH)'
                      : 'Kokoro Neural'
                  : 'System Voice'}
              </span>
              {activeSegment?.sectionTitle && (
                <button
                  type="button"
                  onClick={() => {
                    if (activeSegment.sectionSlug) {
                      onJumpToSection?.(activeSegment.sectionSlug);
                    }
                  }}
                  className="truncate text-[var(--docs-muted-fg)] hover:text-accent-text font-mono transition-colors rounded px-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  title={`Jump to ${activeSegment.sectionTitle}`}
                >
                  {activeSegment.sectionTitle}
                </button>
              )}
            </div>

            <span className="font-mono tabular-nums text-[var(--docs-muted-fg)] shrink-0">
              {segments.length > 0
                ? `${currentIndex + 1}/${segments.length} · ~${remainingMinutes}m`
                : '0/0'}
            </span>
          </div>

          <p className="text-xs text-[var(--docs-body-fg)] line-clamp-1 leading-snug">
            {errorMsg ? (
              <span role="alert" className="text-red-700 dark:text-red-400">
                {errorMsg}
              </span>
            ) : engine === 'kokoro' &&
              modelState === 'loading' &&
              isSynthesizing ? (
              <span className="text-amber-800 dark:text-amber-400 tabular-nums">
                Downloading voice model ({modelPercent}%) — cached in browser
                for reuse…
              </span>
            ) : cjkRatio > 0.5 && engine === 'kokoro' && !isPlaying ? (
              <span className="text-[var(--docs-muted-fg)]">
                Chinese sections use System Voice; English sections use Kokoro
                Neural.
              </span>
            ) : (
              activeSegment?.text || 'No readable text in this document.'
            )}
          </p>

          {segments.length > 1 && (
            <input
              type="range"
              min={0}
              max={segments.length - 1}
              value={currentIndex}
              aria-label="Seek paragraph segment"
              aria-valuetext={`Paragraph ${currentIndex + 1} of ${segments.length}`}
              onChange={(e) => {
                const nextIdx = Number(e.target.value);
                if (isPlaying) {
                  void playFromIndex(nextIdx);
                } else {
                  stopPlayback();
                  setCurrentIndex(nextIdx);
                }
              }}
              className="w-full h-9 sm:h-5 accent-[var(--accent)] cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1"
            />
          )}

          {/* Playback & Voice Controls */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 pt-0.5">
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={currentIndex <= 0 || segments.length === 0}
                onClick={() =>
                  void playFromIndex(Math.max(0, currentIndex - 1))
                }
                aria-label="Previous paragraph"
                title="Previous paragraph"
                className="w-11 h-11 sm:w-8 sm:h-8 rounded-lg inline-flex items-center justify-center text-[var(--docs-muted-fg)] hover:bg-[var(--docs-chrome-bg)] hover:text-accent-text disabled:opacity-35 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <HiBackward aria-hidden="true" className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={segments.length === 0}
                onClick={togglePlayPause}
                aria-label={isPlaying ? 'Pause audio' : 'Play document audio'}
                className="h-11 sm:h-8 px-4 sm:px-3.5 rounded-lg inline-flex items-center justify-center gap-1.5 bg-accent text-accent-foreground font-bold text-xs hover:opacity-90 disabled:opacity-40 transition-[opacity,transform] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1"
              >
                {isSynthesizing ? (
                  <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
                ) : isPlaying ? (
                  <HiPause aria-hidden="true" className="w-4 h-4" />
                ) : (
                  <HiPlay aria-hidden="true" className="w-4 h-4" />
                )}
                <span>
                  {isSynthesizing ? 'Loading…' : isPlaying ? 'Pause' : 'Listen'}
                </span>
              </button>

              <button
                type="button"
                disabled={
                  currentIndex >= segments.length - 1 || segments.length === 0
                }
                onClick={() =>
                  void playFromIndex(
                    Math.min(segments.length - 1, currentIndex + 1)
                  )
                }
                aria-label="Next paragraph"
                title="Next paragraph"
                className="w-11 h-11 sm:w-8 sm:h-8 rounded-lg inline-flex items-center justify-center text-[var(--docs-muted-fg)] hover:bg-[var(--docs-chrome-bg)] hover:text-accent-text disabled:opacity-35 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <HiForward aria-hidden="true" className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-pressed={followAlong}
                onClick={() => {
                  const next = !followAlong;
                  setFollowAlong(next);
                  persistPrefs({ followAlong: next });
                }}
                aria-label={
                  followAlong
                    ? 'Disable synchronized paragraph auto-scroll'
                    : 'Enable synchronized paragraph auto-scroll'
                }
                title={
                  followAlong
                    ? 'Follow-along highlight & auto-scroll: ON'
                    : 'Enable follow-along auto-scroll'
                }
                className={cn(
                  'min-w-11 h-11 sm:min-w-0 sm:h-8 px-2.5 sm:px-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                  followAlong
                    ? 'bg-accent/15 text-accent-text font-semibold'
                    : 'text-[var(--docs-muted-fg)] bg-[var(--docs-chrome-bg)] hover:text-accent-text'
                )}
              >
                <HiEye aria-hidden="true" className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Follow</span>
              </button>

              <button
                type="button"
                onClick={cycleSpeed}
                aria-label={`Playback speed ${speed}x`}
                title="Change playback speed"
                className="min-w-11 h-11 sm:min-w-0 sm:h-8 px-2.5 sm:px-2 rounded-lg text-xs font-mono font-semibold text-[var(--docs-muted-fg)] bg-[var(--docs-chrome-bg)] hover:text-accent-text transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {speed}x
              </button>

              {/* Voice & Engine Settings Popover */}
              <div ref={settingsRef} className="relative">
                <button
                  ref={settingsTriggerRef}
                  type="button"
                  onClick={() => setSettingsOpen((prev) => !prev)}
                  aria-expanded={settingsOpen}
                  aria-label="Voice and audio engine settings"
                  title="Voice & Engine settings"
                  className={cn(
                    'w-11 h-11 sm:w-8 sm:h-8 rounded-lg inline-flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                    settingsOpen
                      ? 'bg-accent/15 text-accent-text'
                      : 'text-[var(--docs-muted-fg)] hover:bg-[var(--docs-chrome-bg)] hover:text-accent-text'
                  )}
                >
                  <HiAdjustmentsHorizontal
                    aria-hidden="true"
                    className="w-4 h-4"
                  />
                </button>

                {settingsOpen && (
                  <div
                    role="dialog"
                    aria-label="Audio settings"
                    className="absolute right-0 bottom-12 sm:bottom-10 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-[var(--docs-border)] bg-[var(--docs-elevated-bg)] shadow-2xl p-2.5 z-50 space-y-2"
                  >
                    <div className="text-xs font-medium text-[var(--docs-muted-fg)] px-1">
                      Voice Engine
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          stopPlayback();
                          setEngine('kokoro');
                          persistPrefs({ engine: 'kokoro' });
                        }}
                        className={cn(
                          'min-h-11 sm:min-h-0 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                          engine === 'kokoro'
                            ? 'bg-accent text-accent-foreground'
                            : 'bg-[var(--docs-chrome-bg)] text-[var(--docs-body-fg)] hover:text-[var(--docs-heading-fg)]'
                        )}
                      >
                        <div>Kokoro Neural</div>
                        <div className="text-xs font-normal opacity-80">
                          Local · EN
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          stopPlayback();
                          setEngine('browser');
                          persistPrefs({ engine: 'browser' });
                        }}
                        className={cn(
                          'min-h-11 sm:min-h-0 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                          engine === 'browser'
                            ? 'bg-accent text-accent-foreground'
                            : 'bg-[var(--docs-chrome-bg)] text-[var(--docs-body-fg)] hover:text-[var(--docs-heading-fg)]'
                        )}
                      >
                        <div>System Voice</div>
                        <div className="text-xs font-normal opacity-80">
                          Instant · EN/ZH
                        </div>
                      </button>
                    </div>

                    {engine === 'kokoro' && (
                      <>
                        <div className="h-px bg-[var(--docs-border)]" />
                        <div className="text-xs font-medium text-[var(--docs-muted-fg)] px-1 flex items-center justify-between">
                          <span>Kokoro Neural Voice</span>
                          <HiSpeakerWave
                            aria-hidden="true"
                            className="w-3.5 h-3.5"
                          />
                        </div>
                        <div className="max-h-44 overflow-y-auto overscroll-contain space-y-0.5 scrollbar-thin">
                          {KOKORO_VOICES.map((v) => {
                            const active = v.id === voice;
                            return (
                              <button
                                key={v.id}
                                type="button"
                                onClick={() => {
                                  if (v.id === voice) {
                                    setSettingsOpen(false);
                                    return;
                                  }
                                  const wasPlaying = isPlaying;
                                  stopPlayback();
                                  pendingVoiceResumeRef.current = wasPlaying
                                    ? currentIndex
                                    : null;
                                  setVoice(v.id);
                                  persistPrefs({ voice: v.id });
                                  setSettingsOpen(false);
                                }}
                                className={cn(
                                  'min-h-10 sm:min-h-8 w-full px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                                  active
                                    ? 'bg-accent/15 text-accent-text font-semibold'
                                    : 'text-[var(--docs-body-fg)] hover:bg-[var(--docs-chrome-bg)] hover:text-[var(--docs-heading-fg)]'
                                )}
                              >
                                <span>{v.label}</span>
                                {active && (
                                  <HiCheck
                                    aria-hidden="true"
                                    className="w-3.5 h-3.5 text-accent-text"
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setMinimized(true)}
                aria-label="Minimize audio player"
                title="Minimize to pill"
                className="w-11 h-11 sm:w-8 sm:h-8 rounded-lg inline-flex items-center justify-center text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)] hover:bg-[var(--docs-chrome-bg)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <HiChevronDown aria-hidden="true" className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  stopPlayback();
                  onClose();
                }}
                aria-label="Close audio player"
                title="Close audio player"
                className="w-11 h-11 sm:w-8 sm:h-8 rounded-lg inline-flex items-center justify-center text-[var(--docs-muted-fg)] hover:text-[var(--docs-heading-fg)] hover:bg-[var(--docs-chrome-bg)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <HiXMark aria-hidden="true" className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
