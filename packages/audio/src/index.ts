/**
 * @muse/audio — Web Audio engine with 10-band EQ & ambient synth fallback
 * @author Rohan Prasad (rohan21109)
 */
import type { EqualizerBand } from '@muse/core';

export const EQ_FREQUENCIES: Array<{ frequencyHz: number; label: string }> = [
  { frequencyHz: 32, label: '32' },
  { frequencyHz: 64, label: '64' },
  { frequencyHz: 125, label: '125' },
  { frequencyHz: 250, label: '250' },
  { frequencyHz: 500, label: '500' },
  { frequencyHz: 1000, label: '1K' },
  { frequencyHz: 2000, label: '2K' },
  { frequencyHz: 4000, label: '4K' },
  { frequencyHz: 8000, label: '8K' },
  { frequencyHz: 16000, label: '16K' },
];

export const DEFAULT_EQ_BANDS: EqualizerBand[] = EQ_FREQUENCIES.map((band) => ({
  ...band,
  gainDb: 0,
}));

export const EQ_PRESETS: Record<string, number[]> = {
  Flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  'Bass Boost': [6, 5, 4, 2, 0, 0, 0, 0, 0, 0],
  Vocal: [-2, -1, 0, 2, 4, 4, 3, 1, 0, -1],
  Electronic: [5, 4, 2, 0, -2, 0, 2, 4, 5, 4],
  Rock: [4, 3, 1, -1, -2, 0, 2, 3, 4, 4],
  'Late Night': [3, 2, 1, 1, 0, 0, -1, -2, -2, -3],
};

export type AudioEngineStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

export type AudioEngineCallbacks = {
  onStatusChange?: (status: AudioEngineStatus) => void;
  onTimeUpdate?: (positionSec: number, durationSec: number) => void;
  onEnded?: () => void;
  onError?: (message: string) => void;
};

export class MuseAudioEngine {
  private audio: HTMLAudioElement | null = null;
  private ctx: AudioContext | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private filters: BiquadFilterNode[] = [];
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private currentUrl: string | null = null;
  private callbacks: AudioEngineCallbacks = {};
  private volume = 0.85;
  private muted = false;
  private eqGains = EQ_FREQUENCIES.map(() => 0);

  // Fallback synthetic ambient playback state when protocol is synth://
  private synthTimer: number | null = null;
  private synthOscillators: OscillatorNode[] = [];
  private synthGain: GainNode | null = null;
  private synthDurationSec = 240;
  private synthPositionSec = 0;
  private synthPlaying = false;
  private isSynthSource = false;

  setCallbacks(callbacks: AudioEngineCallbacks): void {
    this.callbacks = callbacks;
  }

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) {
        return null;
      }
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;

      this.filters = EQ_FREQUENCIES.map((band, index) => {
        const filter = this.ctx!.createBiquadFilter();
        filter.type =
          index === 0
            ? 'lowshelf'
            : index === EQ_FREQUENCIES.length - 1
              ? 'highshelf'
              : 'peaking';
        filter.frequency.value = band.frequencyHz;
        filter.Q.value = 1.1;
        filter.gain.value = this.eqGains[index] ?? 0;
        return filter;
      });

      let previous: AudioNode = this.filters[0];
      for (let idx = 1; idx < this.filters.length; idx++) {
        previous.connect(this.filters[idx]);
        previous = this.filters[idx];
      }
      previous.connect(this.masterGain);
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private ensureElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined') {
      return null;
    }
    if (this.audio) {
      return this.audio;
    }

    const audio = new Audio();
    audio.crossOrigin = 'anonymous';
    audio.preload = 'auto';

    audio.addEventListener('canplay', () => {
      if (!this.isSynthSource && audio.paused) {
        this.callbacks.onStatusChange?.('paused');
      }
    });
    audio.addEventListener('playing', () => {
      if (!this.isSynthSource) {
        this.callbacks.onStatusChange?.('playing');
      }
    });
    audio.addEventListener('pause', () => {
      if (!this.isSynthSource && !audio.ended && this.currentUrl) {
        this.callbacks.onStatusChange?.('paused');
      }
    });
    audio.addEventListener('timeupdate', () => {
      if (!this.isSynthSource) {
        this.callbacks.onTimeUpdate?.(
          audio.currentTime || 0,
          Number.isFinite(audio.duration) ? audio.duration : 0,
        );
      }
    });
    audio.addEventListener('ended', () => {
      if (!this.isSynthSource) {
        this.callbacks.onEnded?.();
      }
    });
    audio.addEventListener('error', () => {
      if (!this.isSynthSource && this.currentUrl) {
        this.callbacks.onStatusChange?.('error');
        this.callbacks.onError?.(
          audio.error?.message || 'Unable to decode or reach audio stream',
        );
      }
    });

    const ctx = this.ensureAudioContext();
    if (ctx && this.filters.length > 0) {
      try {
        this.sourceNode = ctx.createMediaElementSource(audio);
        this.sourceNode.connect(this.filters[0]);
      } catch {
        // Fallback: HTMLAudioElement plays directly if MediaElementSource fails
      }
    }

    audio.volume = this.muted ? 0 : this.volume;
    this.audio = audio;
    return audio;
  }

  private stopSynth(): void {
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
    for (const osc of this.synthOscillators) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // already stopped
      }
    }
    this.synthOscillators = [];
    if (this.synthGain) {
      try {
        this.synthGain.disconnect();
      } catch {
        // ignore
      }
      this.synthGain = null;
    }
    this.synthPlaying = false;
  }

  private startSynthAudio(): void {
    this.stopSynth();
    const ctx = this.ensureAudioContext();
    if (ctx && this.filters.length > 0) {
      const gain = ctx.createGain();
      gain.gain.value = 0.08;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;

      const freqs = [110, 164.81, 220, 277.18];
      const oscs = freqs.map((hz, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = hz;
        osc.connect(filter);
        osc.start();
        return osc;
      });
      filter.connect(gain);
      gain.connect(this.filters[0]);
      this.synthOscillators = oscs;
      this.synthGain = gain;
    }

    this.synthPlaying = true;
    this.callbacks.onStatusChange?.('playing');
    this.synthTimer = window.setInterval(() => {
      if (!this.synthPlaying) return;
      this.synthPositionSec += 0.25;
      if (this.synthPositionSec >= this.synthDurationSec) {
        this.stopSynth();
        this.callbacks.onEnded?.();
        return;
      }
      this.callbacks.onTimeUpdate?.(this.synthPositionSec, this.synthDurationSec);
    }, 250);
  }

  async loadAndPlay(url: string, durationHintSec = 240, autoPlay = true): Promise<void> {
    this.stopSynth();
    this.currentUrl = url;

    if (url.startsWith('synth://')) {
      this.isSynthSource = true;
      if (this.audio) {
        this.audio.pause();
        this.audio.removeAttribute('src');
      }
      this.synthDurationSec = durationHintSec > 0 ? durationHintSec : 240;
      this.synthPositionSec = 0;
      this.callbacks.onTimeUpdate?.(0, this.synthDurationSec);
      if (autoPlay) {
        this.startSynthAudio();
      } else {
        this.callbacks.onStatusChange?.('paused');
      }
      return;
    }

    this.isSynthSource = false;
    const audio = this.ensureElement();
    if (!audio) {
      return;
    }

    this.callbacks.onStatusChange?.('loading');
    audio.src = url;
    audio.load();

    if (autoPlay) {
      await this.play();
    }
  }

  async play(): Promise<void> {
    if (this.isSynthSource) {
      if (!this.synthPlaying) {
        this.startSynthAudio();
      }
      return;
    }

    const audio = this.audio;
    if (!audio || !this.currentUrl) {
      return;
    }
    this.ensureAudioContext();
    try {
      await audio.play();
      this.callbacks.onStatusChange?.('playing');
    } catch (error) {
      this.callbacks.onStatusChange?.('error');
      this.callbacks.onError?.(
        error instanceof Error ? error.message : 'Playback blocked or failed',
      );
    }
  }

  pause(): void {
    if (this.isSynthSource) {
      this.stopSynth();
      this.callbacks.onStatusChange?.('paused');
      return;
    }
    this.audio?.pause();
  }

  stop(): void {
    this.stopSynth();
    this.currentUrl = null;
    if (this.audio) {
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio.load();
    }
    this.callbacks.onTimeUpdate?.(0, 0);
    this.callbacks.onStatusChange?.('idle');
  }

  seekTo(seconds: number): void {
    if (this.isSynthSource) {
      this.synthPositionSec = Math.max(0, Math.min(this.synthDurationSec, seconds));
      this.callbacks.onTimeUpdate?.(this.synthPositionSec, this.synthDurationSec);
      return;
    }
    if (this.audio && Number.isFinite(seconds)) {
      this.audio.currentTime = Math.max(0, seconds);
    }
  }

  setVolume(volume01: number): void {
    this.volume = Math.max(0, Math.min(1, volume01));
    this.syncGain();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncGain();
  }

  private syncGain(): void {
    const effective = this.muted ? 0 : this.volume;
    if (this.masterGain) {
      this.masterGain.gain.value = effective;
    }
    if (this.audio) {
      this.audio.volume = this.sourceNode ? 1 : effective;
    }
  }

  setEqBand(index: number, gainDb: number): void {
    const clamped = Math.max(-12, Math.min(12, gainDb));
    this.eqGains[index] = clamped;
    if (this.filters[index]) {
      this.filters[index].gain.value = clamped;
    }
  }

  setAllEqBands(gainsDb: number[]): void {
    gainsDb.forEach((gain, idx) => this.setEqBand(idx, gain));
  }

  getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser) {
      return false;
    }
    this.analyser.getByteFrequencyData(target);
    return true;
  }
}

export const audioEngine = new MuseAudioEngine();
