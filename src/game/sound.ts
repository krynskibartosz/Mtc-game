/**
 * Original procedural Web Audio API sound effects (no external copyrighted audio).
 * Safely handles mute setting and browser autoplay unlock.
 */
class SoundManager {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private suspended = false;
  private lastMatchAt = 0;
  private lastCrateAt = 0;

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
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
    delay = 0,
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
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click() {
    this.playTone(460, 320, 0.06, 'triangle', 0.06);
  }

  swap() {
    this.playTone(340, 520, 0.09, 'sine', 0.05);
  }

  invalid() {
    this.playTone(210, 150, 0.12, 'sawtooth', 0.04);
  }

  match(comboIndex = 0) {
    const nowMs = Date.now();
    if (nowMs - this.lastMatchAt < 55) return;
    this.lastMatchAt = nowMs;
    const base = 440 * Math.pow(1.08, Math.min(comboIndex, 6));
    this.playTone(base, base * 1.24, 0.13, 'triangle', 0.072);
    this.playTone(base * 1.5, base * 1.6, 0.14, 'sine', 0.042, 0.035);
  }

  bonus() {
    this.playTone(320, 880, 0.24, 'triangle', 0.085);
    this.playTone(540, 1080, 0.26, 'sine', 0.055, 0.045);
  }

  crateBreak() {
    const nowMs = Date.now();
    if (nowMs - this.lastCrateAt < 50) return;
    this.lastCrateAt = nowMs;
    this.playTone(180, 95, 0.11, 'square', 0.048);
  }

  discover() {
    this.playTone(523.25, 523.25, 0.14, 'triangle', 0.07, 0);
    this.playTone(659.25, 659.25, 0.14, 'triangle', 0.07, 0.09);
    this.playTone(783.99, 1046.5, 0.28, 'sine', 0.08, 0.18);
  }

  taskComplete() {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.02, 0.22, 'triangle', 0.075, idx * 0.085);
    });
  }

  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.26, 'triangle', 0.085, idx * 0.1);
    });
  }

  harvest() {
    this.playTone(440, 587.33, 0.18, 'sine', 0.06, 0);
    this.playTone(587.33, 880, 0.28, 'triangle', 0.07, 0.12);
  }
}

export const sound = new SoundManager();
