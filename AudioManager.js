/**
 * Procedural audio built on the Web Audio API. Nothing plays until the
 * first user gesture calls unlock(), so no sound ever autoplays.
 * Buses: master -> { sfx, music, ambience }.
 */
const CHORDS = [
  [146.83, 220.0, 261.63, 329.63],
  [130.81, 196.0, 246.94, 329.63],
  [174.61, 220.0, 261.63, 349.23],
  [164.81, 196.0, 246.94, 293.66],
];
const BELLS = [587.33, 659.25, 783.99, 880.0, 987.77, 1174.66];

class AudioManager {
  constructor() {
    this.ctx = null;
    this.settings = { soundEnabled: true, masterVolume: 0.8, sfxVolume: 0.8, musicVolume: 0.5 };
    this.musicTimer = null;
    this.chordIndex = 0;
    this.lastPlayed = {};
  }

  get ready() {
    return !!this.ctx;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch {
      return;
    }
    const c = this.ctx;
    this.master = c.createGain();
    this.sfx = c.createGain();
    this.music = c.createGain();
    this.ambience = c.createGain();
    this.master.gain.value = 0;
    this.sfx.connect(this.master);
    this.music.connect(this.master);
    this.ambience.connect(this.master);
    this.master.connect(c.destination);

    const len = c.sampleRate * 2;
    this.noiseBuffer = c.createBuffer(1, len, c.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    this.apply(this.settings);
    this.startAmbience();
    this.startMusic();
  }

  apply(settings) {
    this.settings = { ...this.settings, ...settings };
    if (!this.ctx) return;
    const s = this.settings;
    const now = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(s.soundEnabled ? s.masterVolume : 0, now, 0.08);
    this.sfx.gain.setTargetAtTime(s.sfxVolume, now, 0.05);
    this.music.gain.setTargetAtTime(s.musicVolume * 0.55, now, 0.2);
    this.ambience.gain.setTargetAtTime(s.musicVolume * 0.7, now, 0.2);
  }

  tone({ type = 'sine', freq = 440, freqEnd, dur = 0.2, vol = 0.3, attack = 0.005, delay = 0, bus }) {
    const c = this.ctx;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(bus ?? this.sfx);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  noise({ dur = 0.3, vol = 0.2, type = 'bandpass', freq = 1000, freqEnd, q = 1, delay = 0, attack = 0.01 }) {
    const c = this.ctx;
    const t = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = c.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.sfx);
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  play(name) {
    if (!this.ctx || !this.settings.soundEnabled) return;
    // Light throttling so rapid repeats don't stack into noise.
    const now = performance.now();
    if (this.lastPlayed[name] && now - this.lastPlayed[name] < 40) return;
    this.lastPlayed[name] = now;

    switch (name) {
      case 'click':
        this.tone({ type: 'sine', freq: 900, freqEnd: 1300, dur: 0.07, vol: 0.12 });
        break;
      case 'hover':
        this.tone({ type: 'sine', freq: 1400, dur: 0.04, vol: 0.03 });
        break;
      case 'jump':
        this.tone({ type: 'square', freq: 260, freqEnd: 520, dur: 0.12, vol: 0.06 });
        break;
      case 'land':
        this.noise({ dur: 0.12, vol: 0.12, type: 'lowpass', freq: 500 });
        break;
      case 'pulse':
        this.tone({ type: 'sine', freq: 110, freqEnd: 70, dur: 0.6, vol: 0.35, attack: 0.02 });
        this.tone({ type: 'triangle', freq: 440, freqEnd: 880, dur: 0.35, vol: 0.1 });
        this.noise({ dur: 0.4, vol: 0.08, freq: 2400, freqEnd: 600, q: 4 });
        break;
      case 'fizzle':
        this.tone({ type: 'sawtooth', freq: 220, freqEnd: 140, dur: 0.15, vol: 0.05 });
        break;
      case 'platform':
        this.tone({ type: 'triangle', freq: 523.25, dur: 0.3, vol: 0.12, delay: 0.05 });
        this.tone({ type: 'triangle', freq: 783.99, dur: 0.4, vol: 0.1, delay: 0.12 });
        break;
      case 'discharge':
        this.tone({ type: 'sine', freq: 400, freqEnd: 120, dur: 0.4, vol: 0.12 });
        break;
      case 'lockHit':
        this.tone({ type: 'sine', freq: 660, dur: 0.18, vol: 0.2 });
        this.tone({ type: 'sine', freq: 990, dur: 0.3, vol: 0.15, delay: 0.06 });
        break;
      case 'lockMiss':
        this.tone({ type: 'sawtooth', freq: 180, freqEnd: 90, dur: 0.3, vol: 0.12 });
        this.noise({ dur: 0.2, vol: 0.1, type: 'lowpass', freq: 400 });
        break;
      case 'unlock':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone({ type: 'triangle', freq: f, dur: 0.5, vol: 0.14, delay: i * 0.08 }));
        this.noise({ dur: 0.5, vol: 0.06, type: 'highpass', freq: 3000, delay: 0.2 });
        break;
      case 'token':
        this.tone({ type: 'sine', freq: 1318.5, dur: 0.12, vol: 0.12 });
        this.tone({ type: 'sine', freq: 1760, dur: 0.18, vol: 0.1, delay: 0.05 });
        break;
      case 'checkpoint':
        this.tone({ type: 'triangle', freq: 392, dur: 0.3, vol: 0.12 });
        this.tone({ type: 'triangle', freq: 587.33, dur: 0.45, vol: 0.1, delay: 0.1 });
        break;
      case 'engage':
        this.tone({ type: 'sine', freq: 330, freqEnd: 495, dur: 0.15, vol: 0.1 });
        break;
      case 'death':
        this.tone({ type: 'sine', freq: 440, freqEnd: 80, dur: 0.7, vol: 0.2 });
        this.noise({ dur: 0.6, vol: 0.15, freq: 1200, freqEnd: 200, q: 2 });
        break;
      case 'windWarning':
        this.tone({ type: 'sine', freq: 740, dur: 0.12, vol: 0.08 });
        this.tone({ type: 'sine', freq: 740, dur: 0.12, vol: 0.08, delay: 0.2 });
        break;
      case 'gust':
        this.noise({ dur: 2.0, vol: 0.18, freq: 300, freqEnd: 1400, q: 0.8, attack: 0.4 });
        break;
      case 'fog':
        this.noise({ dur: 0.25, vol: 0.05, type: 'highpass', freq: 4000 });
        break;
      case 'beaconOnline':
        [392, 523.25, 659.25].forEach((f, i) => this.tone({ type: 'sine', freq: f, dur: 1.2, vol: 0.12, attack: 0.05, delay: i * 0.15 }));
        break;
      case 'victory':
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.tone({ type: 'triangle', freq: f, dur: 0.9, vol: 0.14, delay: i * 0.12 }));
        this.tone({ type: 'sine', freq: 130.81, dur: 2.2, vol: 0.18, attack: 0.1 });
        break;
      case 'gameover':
        [392, 349.23, 293.66, 220].forEach((f, i) => this.tone({ type: 'sine', freq: f, dur: 0.7, vol: 0.14, delay: i * 0.22 }));
        break;
      default:
        break;
    }
  }

  /** Looping filtered noise with slow swells: distant surf. */
  startAmbience() {
    const c = this.ctx;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const swell = c.createGain();
    swell.gain.value = 0.18;
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = c.createGain();
    lfoGain.gain.value = 0.12;
    lfo.connect(lfoGain).connect(swell.gain);
    src.connect(filter).connect(swell).connect(this.ambience);
    src.start();
    lfo.start();
  }

  /** Slow evolving pad with occasional bell tones. */
  startMusic() {
    if (this.musicTimer) return;
    const playChord = () => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const c = this.ctx;
      const t = c.currentTime;
      const chord = CHORDS[this.chordIndex % CHORDS.length];
      this.chordIndex += 1;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      filter.connect(this.music);
      chord.forEach((f, i) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = i === 0 ? 'sine' : 'triangle';
        osc.frequency.value = f;
        osc.detune.value = (Math.random() - 0.5) * 8;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.05, t + 2);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 7.5);
        osc.connect(g).connect(filter);
        osc.start(t);
        osc.stop(t + 7.6);
      });
      if (Math.random() < 0.7) {
        const f = BELLS[Math.floor(Math.random() * BELLS.length)];
        this.tone({ type: 'sine', freq: f, dur: 2.5, vol: 0.03, attack: 0.01, delay: 1 + Math.random() * 3, bus: this.music });
      }
    };
    playChord();
    this.musicTimer = setInterval(playChord, 6000);
  }
}

export const audio = new AudioManager();
