/**
 * Optional, capability-detected tactile feedback via Navigator.vibrate.
 * Never assumes universal device support and always respects user settings.
 */
class HapticsManager {
  private enabled = true;

  isSupported(): boolean {
    return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  private pulse(pattern: number | number[]) {
    if (!this.enabled || !this.isSupported()) return;
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore browser blocks before user gesture
    }
  }

  tap() {
    this.pulse(8);
  }

  invalid() {
    this.pulse([16, 26, 16]);
  }

  match() {
    this.pulse(12);
  }

  bonus() {
    this.pulse([18, 22, 26]);
  }

  victory() {
    this.pulse([20, 40, 20, 40, 40]);
  }
}

export const haptics = new HapticsManager();
