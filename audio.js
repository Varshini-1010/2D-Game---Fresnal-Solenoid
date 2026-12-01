// All sound is synthesised live with the Web Audio API (no audio files to license).
// Nothing plays until the first user gesture calls unlock().
const clamp01 = (v) => Math.max(0, Math.min(1, v));

class AudioManager {
  constructor() {
    this.ctx = null;
    this.settings = { sound: true, master: 0.8, sfx: 0.85, music: 0.55 };
    this.ambient = null;
    this.storm = false;
  }

  init() {
    if (this.ctx) return true;
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return false;
    try { this.ctx = new AC(); } catch { return false; }
    const c = this.ctx;
    this.master = c.createGain();
    this.sfxBus = c.createGain();
    this.musicBus = c.createGain();
    this.sfxBus.connect(this.master);
    this.musicBus.connect(this.master);
    this.master.connect(c.destination);
    this.brown = this.makeNoise(3, true);
    this.white = this.makeNoise(1.5, false);
    this.applyGains();
    return true;
  }

  unlock() {
    if (!this.init()) return;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    if (!this.ambient) this.startAmbience();
  }

  applySettings(s) {
    this.settings = { ...this.settings, ...s };
    this.applyGains();
  }

  applyGains() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const on = this.settings.sound ? 1 : 0;
    this.master.gain.setTargetAtTime(on * clamp01(this.settings.master), t, 0.05);
    this.sfxBus.gain.setTargetAtTime(clamp01(this.settings.sfx), t, 0.05);
    this.musicBus.gain.setTargetAtTime(clamp01(this.settings.music), t, 0.05);
  }

  makeNoise(seconds, brown) {
    const c = this.ctx;
    const len = Math.floor(seconds * c.sampleRate);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return buf;
  }

  tone(freq, { dur = 0.15, type = 'sine', vol = 0.3, to = null, delay = 0, attack = 0.005 } = {}) {
    const c = this.ctx;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  noise(dur, { freq = 1200, q = 1, vol = 0.3, type = 'bandpass', delay = 0, to = null } = {}) {
    const c = this.ctx;
    const t = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = this.white;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.3, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.sfxBus);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  play(name) {
    if (!this.ctx || !this.settings.sound || this.ctx.state !== 'running') return;
    switch (name) {
      case 'click': this.tone(880, { dur: 0.06, type: 'triangle', vol: 0.12 }); this.tone(1320, { dur: 0.05, vol: 0.06, delay: 0.02 }); break;
      case 'jump': this.tone(320, { to: 640, dur: 0.14, type: 'square', vol: 0.045 }); break;
      case 'land': this.noise(0.09, { freq: 260, vol: 0.12, type: 'lowpass' }); break;
      case 'pulse':
        this.tone(110, { to: 55, dur: 0.55, type: 'sawtooth', vol: 0.1 });
        this.tone(660, { to: 1320, dur: 0.25, vol: 0.08 });
        this.noise(0.35, { freq: 2200, to: 600, vol: 0.07 });
        break;
      case 'fizzle': this.tone(220, { to: 110, dur: 0.14, type: 'square', vol: 0.04 }); break;
      case 'platform': this.tone(440, { dur: 0.3, type: 'triangle', vol: 0.07 }); this.tone(660, { dur: 0.3, delay: 0.06, type: 'triangle', vol: 0.05 }); break;
      case 'platformOff': this.tone(520, { to: 260, dur: 0.25, type: 'triangle', vol: 0.05 }); break;
      case 'lockEngage': this.tone(392, { dur: 0.12, type: 'triangle', vol: 0.08 }); this.tone(523, { dur: 0.16, delay: 0.07, type: 'triangle', vol: 0.07 }); break;
      case 'lockHit': this.tone(880, { dur: 0.18, type: 'triangle', vol: 0.15 }); this.tone(1320, { dur: 0.22, delay: 0.05, vol: 0.08 }); break;
      case 'lockMiss': this.tone(180, { to: 90, dur: 0.3, type: 'sawtooth', vol: 0.09 }); break;
      case 'unlock': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, { dur: 0.35, type: 'triangle', vol: 0.1, delay: i * 0.08 })); break;
      case 'token': this.tone(1200, { to: 1800, dur: 0.12, vol: 0.08 }); this.tone(1800, { dur: 0.16, delay: 0.06, vol: 0.05 }); break;
      case 'checkpoint': this.tone(392, { dur: 0.25, type: 'triangle', vol: 0.08 }); this.tone(587, { dur: 0.35, delay: 0.1, type: 'triangle', vol: 0.07 }); break;
      case 'death': this.noise(0.6, { freq: 500, to: 120, vol: 0.2, type: 'lowpass' }); this.tone(300, { to: 60, dur: 0.6, type: 'sawtooth', vol: 0.08 }); break;
      case 'windWarn': this.noise(1.3, { freq: 400, to: 900, vol: 0.08, q: 0.7 }); break;
      case 'gust': this.noise(2.2, { freq: 700, to: 350, vol: 0.16, q: 0.6 }); break;
      case 'exitOn': [392, 523, 659, 784].forEach((f, i) => this.tone(f, { dur: 0.6, vol: 0.07, delay: i * 0.12 })); break;
      case 'victory':
        [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, { dur: 0.9, type: 'triangle', vol: 0.09, delay: i * 0.11 }));
        this.tone(262, { dur: 1.6, vol: 0.08, delay: 0.1 });
        break;
      case 'gameover': [392, 330, 262, 196].forEach((f, i) => this.tone(f, { dur: 0.5, type: 'triangle', vol: 0.08, delay: i * 0.16 })); break;
      default: break;
    }
  }

  // Ocean ambience (sfx bus) plus a slow, quiet pad (music bus).
  startAmbience() {
    const c = this.ctx;
    const src = c.createBufferSource();
    src.buffer = this.brown;
    src.loop = true;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    const g = c.createGain();
    g.gain.value = 0.28;
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = c.createGain();
    lfoGain.gain.value = 0.16;
    lfo.connect(lfoGain).connect(g.gain);
    src.connect(lp).connect(g).connect(this.sfxBus);
    src.start();
    lfo.start();

    const pad = c.createGain();
    pad.gain.value = 0.045;
    const padFilter = c.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 900;
    pad.connect(padFilter).connect(this.musicBus);
    const chords = [[220, 277.18, 329.63], [196, 246.94, 293.66], [174.61, 220, 261.63], [196, 246.94, 329.63]];
    const oscs = chords[0].flatMap((f) => ['sine', 'triangle'].map((type, i) => {
      const o = c.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.detune.value = i ? 7 : -5;
      o.connect(pad);
      o.start();
      return o;
    }));
    let idx = 0;
    const timer = setInterval(() => {
      idx = (idx + 1) % chords.length;
      oscs.forEach((o, i) => o.frequency.setTargetAtTime(chords[idx][Math.floor(i / 2)], c.currentTime, 1.4));
    }, 7000);
    this.ambient = { lp, g, timer };
    this.setStorm(this.storm);
  }

  setStorm(on) {
    this.storm = on;
    if (!this.ambient) return;
    const t = this.ctx.currentTime;
    this.ambient.lp.frequency.setTargetAtTime(on ? 900 : 420, t, 0.8);
    this.ambient.g.gain.setTargetAtTime(on ? 0.42 : 0.28, t, 0.8);
  }
}

export const audio = new AudioManager();
