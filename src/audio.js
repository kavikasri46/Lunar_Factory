(() => {
  'use strict';

  class SoundEngine {
    constructor(enabled) {
      this.enabled = enabled;
      this.ctx = null;
      this.lastDrillSound = 0;
      this.lastChargeSound = 0;
      this.lastLowBatSound = 0;
    }

    ensureContext() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setEnabled(val) {
      this.enabled = val;
      if (val) this.ensureContext();
    }

    playTone(freq, duration, type = 'sine', gainPeak = 0.08, endFreq = null, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playClick() {
      this.playTone(680, 0.06, 'triangle', 0.05, 420);
    }

    playSelect() {
      this.playTone(520, 0.07, 'sine', 0.06, 780);
    }

    playAssign() {
      this.playTone(540, 0.08, 'triangle', 0.07, 880);
      this.playTone(880, 0.1, 'sine', 0.05, 1120, 0.05);
    }

    playDrillTick() {
      const nowMs = performance.now();
      if (nowMs - this.lastDrillSound < 190) return;
      this.lastDrillSound = nowMs;
      this.playTone(155 + Math.random() * 45, 0.07, 'sawtooth', 0.02, 110);
    }

    playChargePulse() {
      const nowMs = performance.now();
      if (nowMs - this.lastChargeSound < 550) return;
      this.lastChargeSound = nowMs;
      this.playTone(440, 0.16, 'sine', 0.028, 660);
    }

    playDeliver(mineralKey) {
      if (mineralKey === 'HELIUM3') {
        this.playTone(587.33, 0.12, 'triangle', 0.08);
        this.playTone(880, 0.14, 'sine', 0.08, null, 0.06);
        this.playTone(1174.66, 0.22, 'sine', 0.07, null, 0.12);
      } else if (mineralKey === 'ILMENITE') {
        this.playTone(523.25, 0.11, 'triangle', 0.07);
        this.playTone(783.99, 0.18, 'sine', 0.065, null, 0.06);
      } else {
        this.playTone(440, 0.1, 'triangle', 0.06);
        this.playTone(659.25, 0.14, 'sine', 0.055, null, 0.05);
      }
    }

    playCollision() {
      this.playTone(190, 0.22, 'sawtooth', 0.11, 55);
      this.playTone(320, 0.14, 'square', 0.06, 80, 0.02);
    }

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        this.playTone(n, 0.24, 'triangle', 0.08, null, idx * 0.09);
      });
    }

    playLowBatteryWarning() {
      const nowMs = performance.now();
      if (nowMs - this.lastLowBatSound < 4500) return;
      this.lastLowBatSound = nowMs;
      this.playTone(392, 0.09, 'triangle', 0.04, 294);
    }

    playError() {
      this.playTone(210, 0.09, 'square', 0.04, 140);
    }

    playGameOver() {
      this.playTone(330, 0.22, 'sawtooth', 0.07, 220, 0);
      this.playTone(220, 0.35, 'sawtooth', 0.07, 98, 0.18);
    }
  }

  window.LF_AUDIO = { SoundEngine };
})();
