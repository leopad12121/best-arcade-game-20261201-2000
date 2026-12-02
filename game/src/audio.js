// MOTHLIGHT — synthesized sound effects, WebAudio only, no audio files.
// Every sound is a short oscillator/noise envelope built at play time, so the
// game ships no samples and makes no network request. The context is created
// lazily on the first user gesture; headless play simply stays silent.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  // Create (or resume) the audio context. Safe to call repeatedly.
  ensure() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.5;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch {
      this.ctx = null;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  // A single oscillator note with a pitch glide and an exponential decay.
  tone(freq0, freq1, dur, type, vol, delay = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq0), t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq1), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // audio is decoration; never let it break the game
    }
  }

  // Filtered noise burst (whooshes, shatters, thuds).
  noise(dur, vol, freq, delay = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = freq;
      filter.Q.value = 0.8;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t0);
    } catch {
      // ignore
    }
  }

  // Pollen eaten: a blip that climbs the scale with the combo.
  collect(combo) {
    const base = 520 * Math.pow(1.059, Math.min(combo, 8));
    this.tone(base, base * 1.6, 0.12, 'sine', 0.22);
    this.tone(base * 2, base * 2.4, 0.08, 'triangle', 0.08);
  }

  dash() {
    this.noise(0.22, 0.25, 1400);
    this.tone(300, 90, 0.18, 'sine', 0.12);
  }

  hit() {
    this.tone(160, 55, 0.28, 'sawtooth', 0.3);
    this.noise(0.2, 0.3, 300);
  }

  shieldBreak() {
    this.tone(1400, 2400, 0.16, 'triangle', 0.2);
    this.noise(0.25, 0.2, 3200);
  }

  shieldGet() {
    this.tone(660, 990, 0.18, 'sine', 0.18);
    this.tone(990, 1320, 0.22, 'sine', 0.15, 0.08);
  }

  slowGet() {
    this.tone(880, 440, 0.5, 'sine', 0.14);
    this.tone(1320, 660, 0.5, 'triangle', 0.08, 0.05);
  }

  bloom() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.22, 'sine', 0.16, i * 0.07));
  }

  nearMiss() {
    this.tone(1800, 2400, 0.07, 'square', 0.07);
  }

  waveClear() {
    [392, 523, 659, 784].forEach((f, i) => this.tone(f, f * 1.01, 0.2, 'triangle', 0.18, i * 0.09));
  }

  bossRoar() {
    this.tone(90, 45, 0.7, 'sawtooth', 0.32);
    this.noise(0.6, 0.22, 180);
  }

  bossHit() {
    this.tone(220, 110, 0.2, 'square', 0.25);
    this.noise(0.15, 0.25, 700);
  }

  bossDie() {
    [330, 262, 196, 131].forEach((f, i) => this.tone(f, f * 0.94, 0.3, 'sawtooth', 0.2, i * 0.1));
    this.noise(0.7, 0.3, 240, 0.1);
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, f * 0.97, 0.42, 'triangle', 0.2, i * 0.22));
  }
}
