// audio.js — every sound is synthesized with WebAudio: no audio files, no network.
// The context is created on the first user gesture; until then the game is silent.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.master = null;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.5;
        this.master.connect(this.ctx.destination);
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  setEnabled(on) {
    this.enabled = on;
    if (this.master) this.master.gain.value = on ? 0.5 : 0;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noise(dur, vol, lowpass) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t0);
  }

  swing() { this.noise(0.12, 0.25, 1800); }
  hit() { this.tone(150, 0.12, 'sine', 0.6, 60); this.noise(0.1, 0.5, 900); }
  heavyHit() { this.tone(110, 0.2, 'sine', 0.8, 40); this.noise(0.18, 0.6, 700); }
  block() { this.tone(880, 0.07, 'square', 0.18, 660); this.noise(0.06, 0.25, 3200); }
  jump() { this.noise(0.14, 0.18, 1200); }
  special() { this.tone(220, 0.35, 'sawtooth', 0.3, 880); this.noise(0.3, 0.35, 2400); }
  ko() { this.tone(90, 0.6, 'sine', 0.9, 30); this.noise(0.5, 0.7, 500); }
  round() { this.tone(523, 0.12, 'triangle', 0.35); this.tone(784, 0.2, 'triangle', 0.35); }
  click() { this.tone(660, 0.06, 'triangle', 0.25); }
}
