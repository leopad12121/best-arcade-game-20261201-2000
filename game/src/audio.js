// Synthesized WebAudio sound effects only — no audio files, no network.
// Every sound is a short oscillator (or filtered-noise) envelope built on the fly.
// The context is created lazily on the first user gesture; if audio is
// unavailable the whole module silently no-ops.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (this.ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
      return false;
    }
    return true;
  }

  unlock() {
    if (this.ensure() && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  // A single tone with a pitch slide and an exponential fade.
  tone(freqFrom, freqTo, dur, type, vol, delay = 0) {
    if (this.muted || !this.ensure()) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqFrom, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + dur);
      gain.gain.setValueAtTime(0, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // Audio must never break the game.
    }
  }

  // Filtered noise burst (whoosh / thud body).
  noise(dur, filterFreq, vol, delay = 0) {
    if (this.muted || !this.ensure()) return;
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
      filter.frequency.value = filterFreq;
      filter.Q.value = 0.8;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t0);
    } catch {
      // Audio must never break the game.
    }
  }

  // Pollen pickup: the blip climbs a little with the combo.
  collect(combo) {
    const base = 520 + Math.min(combo, 8) * 55;
    this.tone(base, base * 1.6, 0.09, 'sine', 0.22);
  }

  dash() {
    this.noise(0.22, 1400, 0.25);
    this.tone(300, 900, 0.16, 'sine', 0.1);
  }

  hit() {
    this.tone(160, 55, 0.28, 'sawtooth', 0.3);
    this.noise(0.18, 300, 0.3);
  }

  bloom() {
    // Bright little chime: three rising notes.
    this.tone(880, 880, 0.12, 'sine', 0.2);
    this.tone(1108, 1108, 0.12, 'sine', 0.2, 0.07);
    this.tone(1318, 1318, 0.2, 'sine', 0.22, 0.14);
  }

  waveClear() {
    // Short rising arpeggio.
    const notes = [523, 659, 784, 1046];
    notes.forEach((f, i) => this.tone(f, f, 0.14, 'triangle', 0.2, i * 0.08));
  }

  gameOver() {
    // Slow descending line.
    const notes = [392, 330, 262, 196];
    notes.forEach((f, i) => this.tone(f, f * 0.94, 0.3, 'triangle', 0.22, i * 0.16));
  }

  click() {
    this.tone(700, 700, 0.05, 'sine', 0.12);
  }
}
