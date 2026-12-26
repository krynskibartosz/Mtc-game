/**
 * Original procedural Web Audio API soundscape (no external copyrighted audio).
 * Warm acoustic-inspired marimba/kalimba plucks, wooden clicks, filtered noise
 * splinters & breeze whooshes, ascending pentatonic cascade chimes, birdsong trills,
 * and a delicate naturalist viewfinder shutter-chime.
 */
class SoundManager {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;
  private suspended = false;
  private lastMatchAt = 0;
  private lastCrateAt = 0;
  private lastLandAt = 0;
  private lastGoalAt = 0;

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  setSuspended(hidden: boolean) {
    this.suspended = hidden;
    if (!this.ctx) return;
    if (hidden && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    } else if (!hidden && this.enabled && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || this.suspended) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 0.45);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
    delay = 0,
    attack = 0.012,
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  /** Warm marimba/kalimba wooden note: fundamental sine + soft octave/3rd harmonic overtone. */
  private playMarimba(freq: number, duration = 0.22, gainPeak = 0.075, delay = 0) {
    this.playTone(freq, freq * 1.004, duration, 'sine', gainPeak, delay, 0.006);
    this.playTone(freq * 2, freq * 1.98, duration * 0.45, 'triangle', gainPeak * 0.28, delay, 0.004);
  }

  /** Bandpass-filtered noise burst for organic wood splinters, leaf rustle, and gentle wind. */
  private playFilteredNoise(
    centerFreq: number,
    endFreq: number,
    q: number,
    duration: number,
    gainPeak: number,
    delay = 0,
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(centerFreq, now);
    if (endFreq !== centerFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(120, endFreq), now + duration);
    }
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.018, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.03);
  }

  click() {
    this.playTone(520, 340, 0.048, 'triangle', 0.055, 0, 0.004);
    this.playTone(1040, 680, 0.026, 'sine', 0.022, 0, 0.003);
  }

  swap() {
    this.playTone(330, 510, 0.08, 'sine', 0.052, 0, 0.008);
    this.playFilteredNoise(1400, 2200, 1.8, 0.065, 0.022, 0);
  }

  land() {
    const nowMs = Date.now();
    if (nowMs - this.lastLandAt < 65) return;
    this.lastLandAt = nowMs;
    this.playTone(215, 138, 0.052, 'sine', 0.034, 0, 0.004);
  }

  invalid() {
    this.playTone(225, 165, 0.085, 'triangle', 0.048, 0, 0.006);
    this.playTone(175, 132, 0.095, 'triangle', 0.042, 0.065, 0.006);
  }

  match(comboIndex = 0) {
    const nowMs = Date.now();
    if (nowMs - this.lastMatchAt < 50) return;
    this.lastMatchAt = nowMs;
    // Major pentatonic ascending ladder (C5, D5, E5, G5, A5, C6, D6, E6)
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const root = pentatonic[Math.min(comboIndex, pentatonic.length - 1)];
    const fifth = root * 1.498;
    this.playMarimba(root, 0.21, 0.078, 0);
    this.playMarimba(fifth, 0.19, 0.048, 0.038);
    if (comboIndex >= 2) {
      this.playTone(root * 2, root * 2.02, 0.22, 'sine', 0.032, 0.075, 0.01);
    }
  }

  goalTick() {
    const nowMs = Date.now();
    if (nowMs - this.lastGoalAt < 70) return;
    this.lastGoalAt = nowMs;
    this.playMarimba(1046.5, 0.15, 0.045, 0);
  }

  bonus(heavy = false) {
    if (heavy) {
      this.playTone(165, 78, 0.22, 'triangle', 0.088, 0, 0.008);
      this.playFilteredNoise(680, 2100, 1.2, 0.26, 0.068, 0);
      this.playMarimba(587.33, 0.26, 0.075, 0.04);
      this.playMarimba(880.0, 0.3, 0.062, 0.095);
    } else {
      this.playFilteredNoise(900, 2400, 1.6, 0.18, 0.045, 0);
      this.playMarimba(523.25, 0.22, 0.075, 0);
      this.playMarimba(783.99, 0.24, 0.06, 0.045);
    }
  }

  sphere() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((n, idx) => {
      this.playMarimba(n, 0.32, 0.058, idx * 0.035);
    });
    this.playFilteredNoise(1800, 3600, 2.2, 0.28, 0.038, 0.02);
  }

  breeze() {
    this.playFilteredNoise(420, 1850, 1.3, 0.34, 0.055, 0);
    this.playMarimba(659.25, 0.22, 0.045, 0.06);
    this.playMarimba(987.77, 0.26, 0.042, 0.13);
  }

  crateBreak() {
    const nowMs = Date.now();
    if (nowMs - this.lastCrateAt < 48) return;
    this.lastCrateAt = nowMs;
    this.playTone(175, 86, 0.095, 'triangle', 0.062, 0, 0.004);
    this.playFilteredNoise(1150, 520, 1.5, 0.095, 0.058, 0);
  }

  ropeCut() {
    this.playFilteredNoise(2600, 1100, 2.8, 0.07, 0.048, 0);
    this.playTone(720, 480, 0.065, 'triangle', 0.045, 0.01, 0.004);
  }

  /** Soft botanical petal tap ripple in the living garden. */
  gardenTap() {
    this.playMarimba(659.25, 0.14, 0.038, 0);
    this.playFilteredNoise(1800, 2600, 2.5, 0.07, 0.015, 0);
  }

  /** Gentle birdsong/nature chirp when greeting a garden creature. */
  birdChirp() {
    this.playTone(1480, 1980, 0.075, 'sine', 0.045, 0, 0.008);
    this.playTone(1860, 1520, 0.07, 'sine', 0.042, 0.075, 0.006);
    this.playTone(1680, 2240, 0.095, 'sine', 0.048, 0.145, 0.008);
  }

  /** Naturalist field-guide viewfinder click + warm reveal shimmer. */
  shutter() {
    this.playFilteredNoise(2400, 900, 2.2, 0.042, 0.045, 0);
    this.playTone(880, 520, 0.032, 'triangle', 0.04, 0, 0.003);
  }

  discover() {
    this.playMarimba(523.25, 0.2, 0.072, 0);
    this.playMarimba(659.25, 0.22, 0.072, 0.085);
    this.playMarimba(783.99, 0.24, 0.075, 0.17);
    this.playMarimba(1046.5, 0.38, 0.082, 0.255);
  }

  taskComplete() {
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((n, idx) => {
      this.playMarimba(n, 0.28, 0.074, idx * 0.08);
    });
    this.playFilteredNoise(1200, 2600, 1.8, 0.26, 0.03, 0.05);
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      this.playMarimba(n, 0.36, 0.082, idx * 0.092);
    });
    this.playTone(261.63, 261.63, 0.55, 'sine', 0.05, 0.28, 0.02);
  }

  harvest() {
    this.playMarimba(440.0, 0.2, 0.062, 0);
    this.playMarimba(587.33, 0.24, 0.068, 0.1);
    this.playMarimba(880.0, 0.34, 0.072, 0.2);
  }
}

export const sound = new SoundManager();
