// Procedural audio: every sound is synthesized with WebAudio — cast whoosh,
// splash, nibble plips, the bite alarm, reel clicks, line snap, catch
// chimes that climb with rarity, and a slow wash of harbour waves.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientStarted = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      this.startWaves();
      return true;
    } catch {
      return false;
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, { gain = 0.2, freq = 900, q = 0.8, delay = 0, slideTo = null } = {}) {
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, t0);
    if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t0);
  }

  startWaves() {
    if (this.ambientStarted || !this.ctx) return;
    this.ambientStarted = true;
    const len = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const g = this.ctx.createGain();
    g.gain.value = 0.055;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.032;
    lfo.connect(lfoGain).connect(g.gain);
    src.connect(filter).connect(g).connect(this.master);
    src.start();
    lfo.start();
  }

  cast(power) { this.noise(0.4, { gain: 0.1 + power * 0.12, freq: 500, slideTo: 1900, q: 1.6 }); }
  splash(big) { this.noise(big ? 0.5 : 0.32, { gain: big ? 0.32 : 0.2, freq: 1100, slideTo: 380, q: 0.6 }); }
  nibble() { this.tone(740, 0.09, { type: 'sine', gain: 0.1, slideTo: 520 }); }
  bite() {
    this.tone(1180, 0.14, { type: 'triangle', gain: 0.24 });
    this.tone(1560, 0.2, { type: 'triangle', gain: 0.24, delay: 0.09 });
    this.splash(true);
  }
  hook(rarity) {
    this.tone(300 + rarity * 70, 0.3, { type: 'sawtooth', gain: 0.1, slideTo: 620 + rarity * 90 });
    this.splash(true);
  }
  reelClick() { this.noise(0.03, { gain: 0.07, freq: 2600, q: 3 }); }
  surgeWarn() { this.tone(520, 0.16, { type: 'square', gain: 0.06 }); }
  snap() {
    this.noise(0.16, { gain: 0.3, freq: 3200, slideTo: 500, q: 2 });
    this.tone(900, 0.4, { type: 'sawtooth', gain: 0.12, slideTo: 140 });
  }
  escape() { this.tone(620, 0.45, { type: 'sine', gain: 0.14, slideTo: 240 }); }
  coin() { this.tone(1320, 0.1, { type: 'square', gain: 0.07 }); this.tone(1760, 0.16, { type: 'square', gain: 0.07, delay: 0.07 }); }
  quest() { [660, 880, 1100, 1320].forEach((f, i) => this.tone(f, 0.24, { type: 'triangle', gain: 0.16, delay: i * 0.1 })); }
  levelup() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.3, { type: 'triangle', gain: 0.18, delay: i * 0.11 })); }
  catchChime(rarity) {
    const base = [523, 587, 659, 784, 880, 1046];
    const notes = 3 + rarity;
    for (let i = 0; i < notes; i++) {
      this.tone(base[i % base.length] * (i >= base.length ? 2 : 1), 0.34,
        { type: 'triangle', gain: 0.18, delay: i * 0.09 });
    }
    if (rarity >= 4) this.noise(0.8, { gain: 0.06, freq: 5200, q: 1.2, delay: 0.2 });
  }
  thunder() { this.noise(1.4, { gain: 0.22, freq: 130, slideTo: 60, q: 0.5 }); }
}
