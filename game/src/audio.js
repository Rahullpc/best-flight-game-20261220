// ECHO FLOCK — procedural WebAudio: engine putter, slipstream wind,
// crane calls when a ring completes twice, stall horn. No audio files.
export class Sound {
  constructor() { this.ctx = null; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      const c = this.ctx;
      this.master = c.createGain(); this.master.gain.value = 0.5;
      this.master.connect(c.destination);
      // Engine: low sawtooth through a puttering amplitude LFO.
      this.engine = c.createOscillator(); this.engine.type = 'sawtooth';
      this.engine.frequency.value = 62;
      const eg = c.createGain(); eg.gain.value = 0.05;
      const lfo = c.createOscillator(); lfo.frequency.value = 11;
      const lfoG = c.createGain(); lfoG.gain.value = 0.028;
      lfo.connect(lfoG); lfoG.connect(eg.gain);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
      this.engine.connect(lp); lp.connect(eg); eg.connect(this.master);
      this.engine.start(); lfo.start();
      this.engineGain = eg;
      // Wind: filtered noise, gain follows airspeed.
      const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const noise = c.createBufferSource(); noise.buffer = buf; noise.loop = true;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.6;
      this.windGain = c.createGain(); this.windGain.gain.value = 0.02;
      noise.connect(bp); bp.connect(this.windGain); this.windGain.connect(this.master);
      noise.start();
    } catch { this.ctx = null; }
  }
  update(f) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.engine.frequency.setTargetAtTime(48 + f.throttle * 46, t, 0.1);
    this.windGain.gain.setTargetAtTime(0.012 + f.speedKt / 140 * 0.07, t, 0.15);
  }
  tone(freq, dur, type = 'sine', gain = 0.12, slide = 0) {
    if (!this.ctx) return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), c.currentTime + dur);
    g.gain.setValueAtTime(gain, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(this.master);
    o.start(); o.stop(c.currentTime + dur);
  }
  ringPilot() { this.tone(880, 0.35, 'sine', 0.1); }
  ringFlock() { // crane bugle: two falling calls
    this.tone(1240, 0.4, 'triangle', 0.12, -420);
    setTimeout(() => this.tone(1170, 0.45, 'triangle', 0.1, -380), 130);
  }
  stall() { this.tone(220, 0.3, 'square', 0.05); }
  landed(grade) { [523, 659, 784].forEach((f, i) => setTimeout(() => this.tone(f, 0.5, 'triangle', 0.1), i * 140)); }
}
