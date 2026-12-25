/**
 * Live Lo-Fi & Chillhop Vinyl Stream Player (`HTMLAudioElement` + Web Audio FFT).
 *
 * Streams real mastered 24/7 Lo-Fi Hip-Hop & Chill Beats stations directly in the
 * visitor's browser, with clean HTTP stream teardown on pause/switch and safe
 * promise error handling across autoplay/offline states.
 */

export interface LofiRadioStation {
  readonly id: string;
  readonly name: string;
  readonly genre: string;
  readonly streamUrl: string;
}

export const LOFI_RADIO_STATIONS: readonly LofiRadioStation[] = [
  {
    id: 'lofi_chillhop',
    name: 'Lofi Hip-Hop FM',
    genre: 'Chillhop · Boom-Bap',
    streamUrl: 'https://lofi.stream.laut.fm/lofi',
  },
  {
    id: 'beat_blender',
    name: 'SomaFM · Beat Blender',
    genre: 'Downtempo · Jazz-Hop',
    streamUrl: 'https://ice2.somafm.com/beatblender-128-mp3',
  },
  {
    id: 'groove_salad',
    name: 'SomaFM · Groove Salad',
    genre: 'Chill Beats · Ambient',
    streamUrl: 'https://ice2.somafm.com/groovesalad-128-mp3',
  },
];

export class LofiBeatSynth {
  private audioEl: HTMLAudioElement | null = null;
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private freqBins: Uint8Array<ArrayBuffer> | null = null;

  private stationIndex = 0;
  private playing = false;
  private corsAnalyserActive = false;
  private onChange?: () => void;

  public setOnChange(cb: (() => void) | undefined): void {
    this.onChange = cb;
  }

  public get isPlaying(): boolean {
    return this.playing;
  }

  public get currentStation(): LofiRadioStation {
    return LOFI_RADIO_STATIONS[this.stationIndex] ?? LOFI_RADIO_STATIONS[0];
  }

  public get currentStationIndex(): number {
    return this.stationIndex;
  }

  public selectStation(index: number): void {
    const clamped =
      ((index % LOFI_RADIO_STATIONS.length) + LOFI_RADIO_STATIONS.length) %
      LOFI_RADIO_STATIONS.length;
    if (clamped === this.stationIndex && this.playing) return;
    this.stationIndex = clamped;
    if (this.playing) {
      this.loadAndPlayCurrent(true);
    } else {
      this.start();
    }
    this.onChange?.();
  }

  public toggle(): boolean {
    if (this.playing) {
      this.stop();
      return false;
    }
    this.start();
    return true;
  }

  public start(): void {
    if (typeof window === 'undefined') return;
    this.playing = true;
    this.loadAndPlayCurrent(true);
    this.onChange?.();
  }

  public stop(): void {
    this.playing = false;
    this.teardownAudioElement();
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
    this.onChange?.();
  }

  public dispose(): void {
    this.playing = false;
    this.teardownAudioElement();
    if (this.ctx) {
      const closing = this.ctx;
      this.ctx = null;
      this.analyser = null;
      this.freqBins = null;
      closing.close().catch(() => {});
    }
  }

  public sampleEqBands(out: Float32Array, elapsed: number): void {
    if (!this.playing) {
      for (let i = 0; i < out.length; i++) {
        out[i] = 0.12 + 0.05 * Math.sin(elapsed * 1.6 + i * 0.9);
      }
      return;
    }

    if (this.corsAnalyserActive && this.analyser && this.freqBins) {
      this.analyser.getByteFrequencyData(this.freqBins);
      const binIndices = [1, 2, 4, 7, 11, 16];
      let sum = 0;
      for (let i = 0; i < out.length; i++) {
        const raw = this.freqBins[binIndices[i] ?? i] ?? 0;
        sum += raw;
        out[i] = Math.min(1.0, Math.max(0.14, (raw / 255) * 1.32));
      }
      if (sum > 4) return;
    }

    for (let i = 0; i < out.length; i++) {
      const kick =
        Math.pow(Math.max(0, Math.sin(elapsed * 4.6)), 3) *
        (i < 2 ? 0.65 : 0.25);
      const wave = 0.28 + 0.24 * Math.sin(elapsed * (3.1 + i * 0.7) + i * 1.3);
      out[i] = Math.min(1.0, Math.max(0.16, wave + kick));
    }
  }

  private teardownAudioElement(): void {
    if (this.audioEl) {
      this.audioEl.onerror = null;
      this.audioEl.pause();
      this.audioEl.removeAttribute('src');
      this.audioEl.load();
      this.audioEl = null;
    }
    this.mediaSource?.disconnect();
    this.mediaSource = null;
    this.corsAnalyserActive = false;
  }

  private loadAndPlayCurrent(tryCorsFirst: boolean): void {
    const station = this.currentStation;
    this.teardownAudioElement();

    if (!tryCorsFirst && this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }

    const audio = new Audio();
    audio.preload = 'auto';
    audio.volume = 0.55;

    if (tryCorsFirst) {
      audio.crossOrigin = 'anonymous';
    }

    audio.src = station.streamUrl;
    this.audioEl = audio;

    if (tryCorsFirst) {
      this.attachAnalyser(audio);
    }

    audio.onerror = () => {
      if (!this.playing || this.audioEl !== audio) return;
      if (tryCorsFirst) {
        this.loadAndPlayCurrent(false);
      } else if (this.stationIndex < LOFI_RADIO_STATIONS.length - 1) {
        this.stationIndex += 1;
        this.loadAndPlayCurrent(true);
        this.onChange?.();
      } else {
        this.playing = false;
        this.teardownAudioElement();
        this.onChange?.();
      }
    };

    const playPromise = audio.play();
    if (playPromise) {
      playPromise.catch((err: unknown) => {
        if (!this.playing || this.audioEl !== audio) return;
        const isNotAllowed =
          err instanceof DOMException && err.name === 'NotAllowedError';
        if (tryCorsFirst && !isNotAllowed) {
          this.loadAndPlayCurrent(false);
        } else {
          this.playing = false;
          this.teardownAudioElement();
          this.onChange?.();
        }
      });
    }
  }

  private attachAnalyser(audio: HTMLAudioElement): void {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    try {
      if (!this.ctx) {
        const ctx = new AudioCtx();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        analyser.smoothingTimeConstant = 0.78;
        analyser.connect(ctx.destination);

        this.ctx = ctx;
        this.analyser = analyser;
        this.freqBins = new Uint8Array(
          new ArrayBuffer(analyser.frequencyBinCount)
        );
      }

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }

      if (this.analyser) {
        this.mediaSource = this.ctx.createMediaElementSource(audio);
        this.mediaSource.connect(this.analyser);
        this.corsAnalyserActive = true;
      }
    } catch {
      this.corsAnalyserActive = false;
    }
  }
}
