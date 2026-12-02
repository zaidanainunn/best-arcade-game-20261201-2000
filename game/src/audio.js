// EMBER KEEP — synthesised sound. One job: every effect is an oscillator or a
// filtered noise burst made in code, so the game ships no audio assets at all.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    try {
      this.muted = window.localStorage.getItem('ember-keep-muted') === '1';
    } catch {
      this.muted = false;
    }
  }

  // The AudioContext only exists after a real gesture; staged screenshots never
  // create one, so a headless render stays silent and deterministic.
  ensure() {
    if (this.ctx || this.muted) return false;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return false;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  unlock() {
    if (this.ensure() && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      window.localStorage.setItem('ember-keep-muted', this.muted ? '1' : '0');
    } catch {
      // Best score and mute are nice-to-haves; a blocked store never breaks play.
    }
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.32;
    return this.muted;
  }

  tone(freqFrom, freqTo, dur, type, vol, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, cutoff, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  shoot() {
    this.tone(920, 240, 0.09, 'square', 0.10);
  }

  kill(combo) {
    const base = 420 + Math.min(combo, 16) * 28;
    this.tone(base, base * 1.9, 0.12, 'triangle', 0.16);
    this.noise(0.08, 0.10, 3200);
  }

  split() {
    this.tone(300, 640, 0.14, 'sawtooth', 0.10);
  }

  leak() {
    this.tone(180, 52, 0.5, 'sawtooth', 0.22);
    this.noise(0.35, 0.18, 700);
  }

  waveStart() {
    this.tone(262, 262, 0.12, 'triangle', 0.14);
    this.tone(392, 392, 0.12, 'triangle', 0.14, 0.12);
    this.tone(523, 523, 0.22, 'triangle', 0.16, 0.24);
  }

  boss() {
    this.tone(98, 46, 0.9, 'sawtooth', 0.22);
    this.noise(0.7, 0.14, 420);
  }

  powerup() {
    this.tone(523, 784, 0.1, 'sine', 0.16);
    this.tone(784, 1047, 0.16, 'sine', 0.16, 0.09);
  }

  gameOver() {
    this.tone(392, 392, 0.25, 'triangle', 0.16);
    this.tone(311, 311, 0.25, 'triangle', 0.16, 0.25);
    this.tone(233, 175, 0.7, 'triangle', 0.18, 0.5);
  }

  click() {
    this.tone(660, 660, 0.06, 'sine', 0.12);
  }
}
