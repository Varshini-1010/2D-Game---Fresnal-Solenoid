import { FIXED_DT, MAX_STEPS_PER_FRAME, VIEW_WIDTH, VIEW_HEIGHT, clamp, approach } from './Physics.js';
import { Player } from './Player.js';
import { LevelState } from './LevelManager.js';
import { ParticleSystem } from './ParticleSystem.js';
import { Renderer } from './Renderer.js';
import { getLevelDef } from './levels.js';
import { distance } from './Collision.js';
import { audio } from './AudioManager.js';

const KEY_MAP = {
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  Space: 'jump', KeyW: 'jump', ArrowUp: 'jump',
  KeyE: 'interact',
  KeyF: 'pulse',
};

const PULSE_COST = 30;
const FREE_PULSE_COST = 12;
const ENERGY_REGEN = 22;

/**
 * Owns the game loop. Simulation advances on a fixed timestep; rendering
 * happens once per animation frame. React talks to the engine only
 * through its public methods and the callbacks passed in.
 */
export class GameEngine {
  constructor(canvas, { levelId, settings, isTouch, callbacks }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.def = getLevelDef(levelId);
    if (!this.def) throw new Error(`Unknown level ${levelId}`);
    this.settings = settings;
    this.isTouch = !!isTouch;
    this.callbacks = callbacks ?? {};
    this.view = { cssW: VIEW_WIDTH, cssH: VIEW_HEIGHT, dpr: 1, scale: 1 };
    this.input = { left: false, right: false, jump: false, interact: false, pulse: false };
    this.pressed = { jump: false, interact: false, pulse: false };
    this.particles = new ParticleSystem();
    this.renderer = new Renderer(this);
    this.paused = false;
    this.destroyed = false;
    this.renderTime = 0;
    this.hudTimer = 0;
    this.setSettings(settings);
    this.restart();

    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onBlur = this.onBlur.bind(this);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  // ───────────────────────── lifecycle ─────────────────────────

  start() {
    this.last = performance.now() / 1000;
    this.accumulator = 0;
    this.raf = requestAnimationFrame(this.loop);
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }

  restart() {
    this.level = new LevelState(this.def);
    const { x, y } = this.def.spawn;
    this.player = new Player(x, y);
    this.respawnPoint = { x, y };
    this.lives = this.def.lives;
    this.time = 0;
    this.deaths = 0;
    this.tokensCollected = 0;
    this.energy = 100;
    this.pulseCooldown = 0;
    this.fogExposure = 0;
    this.grace = 0.5;
    this.state = 'playing';
    this.stateTimer = 0;
    this.engagedLock = null;
    this.flash = null;
    this.shake = 0;
    this.lightning = 0;
    this.completeGlow = 0;
    this.maxX = x;
    this.particles.items.length = 0;
    this.particles.rings.length = 0;
    this.camera = { x: this.targetCameraX() };
    this.clearInput();
    this.emitHud(true);
  }

  setPaused(paused) {
    this.paused = paused;
    if (paused) this.clearInput();
    this.last = performance.now() / 1000;
  }

  setSettings(settings) {
    this.settings = settings;
    const q = settings.graphics;
    this.particles.configure({
      enabled: settings.particles,
      multiplier: q === 'low' ? 0.4 : q === 'medium' ? 0.7 : 1,
    });
    this.resize(this.view.cssW, this.view.cssH);
  }

  resize(cssW, cssH) {
    const cap = this.settings.graphics === 'low' ? 1 : this.settings.graphics === 'medium' ? 1.5 : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, cap);
    this.view = { cssW, cssH, dpr, scale: cssW / VIEW_WIDTH };
    this.canvas.width = Math.max(1, Math.round(cssW * dpr));
    this.canvas.height = Math.max(1, Math.round(cssH * dpr));
  }

  // ───────────────────────── input ─────────────────────────

  onKeyDown(e) {
    if (e.code === 'Escape') {
      e.preventDefault();
      if (this.state === 'playing' || this.state === 'dying') this.callbacks.onPauseToggle?.();
      return;
    }
    const action = KEY_MAP[e.code];
    if (!action) return;
    e.preventDefault();
    if (this.paused) return;
    if (!this.input[action] && action in this.pressed) this.pressed[action] = true;
    this.input[action] = true;
  }

  onKeyUp(e) {
    const action = KEY_MAP[e.code];
    if (action) this.input[action] = false;
  }

  onBlur() {
    this.clearInput();
  }

  /** Used by the on-screen touch controls. */
  setVirtualInput(action, down) {
    if (this.paused && down) return;
    if (down && !this.input[action] && action in this.pressed) this.pressed[action] = true;
    this.input[action] = down;
  }

  clearInput() {
    for (const k in this.input) this.input[k] = false;
    for (const k in this.pressed) this.pressed[k] = false;
  }

  // ───────────────────────── loop ─────────────────────────

  loop = (ms) => {
    if (this.destroyed) return;
    this.raf = requestAnimationFrame(this.loop);
    const now = ms / 1000;
    const frame = Math.min(0.1, Math.max(0, now - (this.last ?? now)));
    this.last = now;

    if (!this.paused) {
      this.accumulator += frame;
      let steps = 0;
      while (this.accumulator >= FIXED_DT && steps < MAX_STEPS_PER_FRAME) {
        this.step(FIXED_DT);
        this.accumulator -= FIXED_DT;
        steps += 1;
      }
      if (steps === MAX_STEPS_PER_FRAME) this.accumulator = 0;
      this.renderTime += frame;
    }

    this.renderer.render(frame);

    this.hudTimer -= frame;
    if (this.hudTimer <= 0) {
      this.hudTimer = 0.1;
      this.emitHud();
    }
  };

  step(dt) {
    const level = this.level;
    const player = this.player;
    level.update(dt);
    this.particles.update(dt);
    this.shake = approach(this.shake, 0, dt * 2.5);
    this.completeGlow = approach(this.completeGlow, this.state === 'complete' ? 1 : 0, dt * 0.9);
    if (this.flash) {
      this.flash.time -= dt;
      if (this.flash.time <= 0) this.flash = null;
    }
    this.handleLevelEvents();
    this.handleWindEvents();
    this.updateTokens(dt);

    if (this.state === 'dying') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) this.finishDeath();
      this.consumePresses();
      return;
    }
    if (this.state === 'complete') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0 && !this.completeSent) {
        this.completeSent = true;
        this.callbacks.onComplete?.(this.buildStats());
      }
      this.consumePresses();
      return;
    }
    if (this.state !== 'playing') {
      this.consumePresses();
      return;
    }

    this.time += dt;
    this.grace = Math.max(0, this.grace - dt);
    this.energy = Math.min(100, this.energy + ENERGY_REGEN * dt);
    this.pulseCooldown = Math.max(0, this.pulseCooldown - dt);

    if (this.pressed.interact) this.handleInteract();
    if (this.pressed.pulse) this.handlePulse();

    const solids = level.getSolids();
    player.locked = !!this.engagedLock;
    player.update(dt, this.input, this.pressed.jump, { solids, windForce: level.wind.force, width: level.width });
    for (const ev of player.events) {
      if (ev === 'jump') {
        audio.play('jump');
        this.particles.emit(player.centerX, player.y + player.h, { count: 6, color: '#91A8BE', speed: 90, spread: Math.PI, angle: Math.PI / 2, life: 0.4 });
      }
      if (ev === 'land') {
        audio.play('land');
        this.particles.emit(player.centerX, player.y + player.h, { count: 8, color: '#91A8BE', speed: 110, spread: 1, angle: -Math.PI / 2, life: 0.35, gravity: 400 });
      }
    }
    this.maxX = Math.max(this.maxX, player.centerX);

    this.checkCheckpoints();
    this.checkHazards(dt);
    this.checkExit();
    this.updateCamera(dt);
    this.consumePresses();
  }

  consumePresses() {
    this.pressed.jump = false;
    this.pressed.interact = false;
    this.pressed.pulse = false;
  }

  // ───────────────────────── interactions ─────────────────────────

  nearestLock() {
    const p = this.player;
    let best = null;
    for (const l of this.level.locks) {
      if (l.unlocked) continue;
      const d = Math.abs(p.centerX - l.x);
      if (d < 64 && Math.abs(p.y + p.h - l.y) < 30 && (!best || d < best.d)) best = { lock: l, d };
    }
    return best?.lock ?? null;
  }

  nearestSolenoid() {
    const p = this.player;
    let best = null;
    for (const s of this.level.solenoids) {
      const d = distance(p.centerX, p.centerY, s.x, s.centerY);
      if (d <= s.range && (!best || d < best.d)) best = { s, d };
    }
    return best?.s ?? null;
  }

  handleInteract() {
    if (this.engagedLock) {
      this.engagedLock.engaged = false;
      this.engagedLock = null;
      return;
    }
    const lock = this.nearestLock();
    if (lock) {
      lock.engaged = true;
      this.engagedLock = lock;
      this.player.vx = 0;
      audio.play('engage');
      return;
    }
    // Interacting with a solenoid is the same as pulsing it.
    if (this.nearestSolenoid()) {
      this.handlePulse();
      return;
    }
    if (!this.level.exit.active && Math.abs(this.player.centerX - this.level.exit.x) < 70) {
      this.showFlash('The beacon needs its pin-lock opened first.');
    }
  }

  handlePulse() {
    const p = this.player;
    if (this.engagedLock) {
      const lock = this.engagedLock;
      const c = lock.ringCenter;
      const result = lock.attempt();
      if (result === 'hit') {
        audio.play('lockHit');
        this.particles.ring(c.x, c.y, { color: '#42F5C5', radius: 70, life: 0.5 });
        this.particles.emit(c.x, c.y, { count: 14, color: '#42F5C5', speed: 200, life: 0.5 });
      } else if (result === 'miss') {
        audio.play('lockMiss');
        this.addShake(0.25);
        this.particles.ring(c.x, c.y, { color: '#FF657A', radius: 50, life: 0.4 });
      } else if (result === 'unlock') {
        audio.play('unlock');
        this.addShake(0.5);
        this.engagedLock = null;
        this.particles.ring(c.x, c.y, { color: '#FFC66D', radius: 160, life: 0.9, width: 5 });
        this.particles.emit(c.x, c.y, { count: 40, color: '#FFC66D', speed: 320, life: 0.9 });
        this.showFlash('Pin-lock open.');
      }
      return;
    }

    const sol = this.nearestSolenoid();
    if (sol) {
      if (this.energy < PULSE_COST || this.pulseCooldown > 0) {
        audio.play('fizzle');
        this.showFlash('Pulse recharging…');
        return;
      }
      this.energy -= PULSE_COST;
      this.pulseCooldown = 0.35;
      const node = sol.pulse();
      const np = sol.nodePosition(node);
      audio.play('pulse');
      this.addShake(0.2);
      this.particles.ring(np.x, np.y, { color: node === 0 ? '#35E0F2' : '#42F5C5', radius: 180, life: 0.8, width: 4 });
      this.particles.ring(p.centerX, p.centerY, { color: '#35E0F2', radius: 60, life: 0.4 });
      this.particles.emit(np.x, np.y, { count: 24, color: node === 0 ? '#35E0F2' : '#42F5C5', speed: 240, life: 0.7 });
      return;
    }

    if (this.nearestLock()) {
      this.showFlash(this.isTouch ? 'Tap Interact to engage the pin-lock first.' : 'Press E to engage the pin-lock first.');
      return;
    }

    // A free pulse draws nearby energy tokens toward the keeper.
    if (this.energy < FREE_PULSE_COST) {
      audio.play('fizzle');
      return;
    }
    this.energy -= FREE_PULSE_COST;
    audio.play('pulse');
    this.particles.ring(p.centerX, p.centerY, { color: '#35E0F2', radius: 170, life: 0.6 });
    for (const t of this.level.tokens) {
      if (!t.collected && distance(t.x, t.y, p.centerX, p.centerY) < 180) t.attract = 0.6;
    }
  }

  showFlash(text, time = 2.2) {
    this.flash = { text, time };
  }

  addShake(amount) {
    if (this.settings.screenShake) this.shake = Math.min(1, this.shake + amount);
  }

  handleLevelEvents() {
    for (const ev of this.level.events) {
      if (ev.type === 'platformOn') {
        audio.play('platform');
        const m = ev.platform;
        this.particles.emit(m.x + m.w / 2, m.y + m.h / 2, { count: 16, color: '#35E0F2', speed: 140, life: 0.5 });
      } else if (ev.type === 'discharge') {
        audio.play('discharge');
      } else if (ev.type === 'beaconOnline') {
        audio.play('beaconOnline');
        const e = this.level.exit;
        this.particles.ring(e.x, e.y - 90, { color: '#FFC66D', radius: 220, life: 1.2, width: 5 });
      }
    }
  }

  handleWindEvents() {
    const w = this.level.wind;
    for (const ev of w.events) {
      if (ev === 'warning') audio.play('windWarning');
      if (ev === 'gust') audio.play('gust');
    }
    w.events.length = 0;
  }

  updateTokens(dt) {
    const p = this.player;
    const wind = this.level.wind.force;
    const t = this.level.simTime = (this.level.simTime ?? 0) + dt;
    for (const tok of this.level.tokens) {
      if (tok.collected) continue;
      // Tokens are light: gusts push them, a spring pulls them home.
      tok.vx += wind * 0.32 * dt + (tok.x0 - tok.x) * 5 * dt;
      tok.vx *= Math.exp(-1.6 * dt);
      if (tok.attract > 0) {
        tok.attract -= dt;
        tok.x += (p.centerX - tok.x) * Math.min(1, dt * 7);
        tok.y += (p.centerY - tok.y) * Math.min(1, dt * 7);
      } else {
        tok.x += tok.vx * dt;
        tok.y += (tok.y0 + Math.sin(t * 2.2 + tok.phase) * 5 - tok.y) * Math.min(1, dt * 6);
      }
      if (this.state === 'playing' && distance(tok.x, tok.y, p.centerX, p.centerY) < 26) {
        tok.collected = true;
        this.tokensCollected += 1;
        audio.play('token');
        this.particles.emit(tok.x, tok.y, { count: 14, color: '#42F5C5', speed: 160, life: 0.5 });
        this.particles.ring(tok.x, tok.y, { color: '#42F5C5', radius: 30, life: 0.35, width: 2 });
      }
    }
  }

  checkCheckpoints() {
    const p = this.player;
    for (const cp of this.level.checkpoints) {
      if (cp.active) continue;
      if (Math.abs(p.centerX - cp.x) < 28 && Math.abs(p.y + p.h - cp.y) < 60) {
        this.level.checkpoints.forEach((c) => (c.active = c === cp || c.active));
        cp.active = true;
        this.respawnPoint = { x: cp.x - p.w / 2, y: cp.y - p.h - 2 };
        audio.play('checkpoint');
        this.particles.emit(cp.x, cp.y - 52, { count: 20, color: '#FFC66D', speed: 120, life: 0.7 });
        this.showFlash('Checkpoint lit.', 1.6);
      }
    }
  }

  checkHazards(dt) {
    const p = this.player;
    if (p.y > this.level.height + 60) {
      this.die('fall');
      return;
    }
    const inFog = this.grace <= 0 && this.level.fog.hits(p);
    if (inFog) {
      if (Math.random() < 0.3) audio.play('fog');
      this.fogExposure += dt * 1.35;
      if (Math.random() < 0.5) this.particles.emit(p.centerX, p.centerY, { count: 1, color: '#FF657A', speed: 60, life: 0.4 });
    } else {
      this.fogExposure = Math.max(0, this.fogExposure - dt * 0.9);
    }
    if (this.fogExposure >= 1) this.die('fog');
  }

  checkExit() {
    const e = this.level.exit;
    if (!e.active) return;
    const p = this.player;
    if (Math.abs(p.centerX - e.x) < 30 && p.y + p.h > e.y - 130 && p.y < e.y) {
      this.state = 'complete';
      this.stateTimer = 1.8;
      this.completeSent = false;
      if (this.engagedLock) this.engagedLock.engaged = false;
      this.engagedLock = null;
      audio.play('victory');
      this.particles.ring(e.x, e.y - 90, { color: '#FFC66D', radius: 420, life: 1.6, width: 6 });
      this.particles.emit(e.x, e.y - 90, { count: 70, color: '#FFC66D', speed: 380, life: 1.4 });
    }
  }

  die(reason) {
    if (this.state !== 'playing') return;
    this.state = 'dying';
    this.stateTimer = 1.05;
    this.deathReason = reason;
    this.deaths += 1;
    this.lives -= 1;
    if (this.engagedLock) this.engagedLock.engaged = false;
    this.engagedLock = null;
    audio.play('death');
    this.addShake(0.7);
    const p = this.player;
    const y = Math.min(p.centerY, this.level.height - 20);
    this.particles.emit(p.centerX, y, { count: 36, color: reason === 'fog' ? '#FF657A' : '#35E0F2', speed: 260, life: 0.9 });
    this.particles.ring(p.centerX, y, { color: '#FF657A', radius: 90, life: 0.6 });
  }

  finishDeath() {
    if (this.lives <= 0) {
      this.state = 'gameover';
      audio.play('gameover');
      this.callbacks.onGameOver?.({ reason: this.deathReason, stats: this.buildStats() });
      return;
    }
    this.player.reset(this.respawnPoint.x, this.respawnPoint.y);
    this.level.softReset();
    this.fogExposure = 0;
    this.grace = 1.2;
    this.state = 'playing';
    this.particles.ring(this.player.centerX, this.player.centerY, { color: '#35E0F2', radius: 60, life: 0.5 });
    this.showFlash(this.deathReason === 'fog' ? 'The fog scattered your light. Back to the checkpoint.' : 'Lost to the sea. Back to the checkpoint.', 2);
  }

  // ───────────────────────── camera, stats & HUD ─────────────────────────

  targetCameraX() {
    const p = this.player;
    const target = p.centerX - VIEW_WIDTH / 2 + p.facing * 70;
    return clamp(target, 0, Math.max(0, this.level.width - VIEW_WIDTH));
  }

  updateCamera(dt) {
    this.camera.x += (this.targetCameraX() - this.camera.x) * Math.min(1, dt * 4.5);
  }

  accuracy() {
    let hits = 0;
    let misses = 0;
    for (const l of this.level.locks) {
      hits += l.hits;
      misses += l.misses;
    }
    return hits + misses === 0 ? 1 : hits / (hits + misses);
  }

  buildStats() {
    const total = this.level.tokens.length;
    const tokenFrac = total ? this.tokensCollected / total : 1;
    const accuracy = this.accuracy();
    const timeScore = clamp(this.def.parTime / Math.max(1, this.time), 0, 1);
    const score = 40 * tokenFrac + 30 * accuracy + 30 * timeScore - this.deaths * 4;
    const rating = score >= 88 ? 'S' : score >= 72 ? 'A' : score >= 55 ? 'B' : 'C';
    return {
      levelId: this.def.id,
      levelName: this.def.name,
      time: this.time,
      tokens: this.tokensCollected,
      totalTokens: total,
      accuracy,
      deaths: this.deaths,
      score: Math.round(clamp(score, 0, 100)),
      rating,
    };
  }

  currentHint() {
    if (this.flash) return this.flash.text;
    if (this.engagedLock) {
      return this.isTouch
        ? 'Tap Pulse as the marker crosses the gold zone. Tap Interact to step away.'
        : 'Press F as the marker crosses the gold zone. E steps away.';
    }
    const cx = this.player.centerX;
    let text = null;
    for (const h of this.def.hints) {
      if (cx < h.x1 || cx > h.x2) continue;
      if (h.before && this.level.lock(h.before)?.unlocked) continue;
      if (h.after && !this.level.lock(h.after)?.unlocked) continue;
      text = this.isTouch && h.touch ? h.touch : h.text;
    }
    return text;
  }

  emitHud(force = false) {
    if (!this.callbacks.onHud) return;
    const level = this.level;
    const activeSol = level.solenoids.filter((s) => s.active).sort((a, b) => b.timer - a.timer)[0];
    const locksSolved = level.locks.filter((l) => l.unlocked).length;
    const exitX = level.exit.x;
    const distProgress = clamp(this.maxX / exitX, 0, 1);
    this.callbacks.onHud({
      force,
      levelName: this.def.name,
      levelNumber: this.def.id,
      time: this.time,
      tokens: this.tokensCollected,
      totalTokens: level.tokens.length,
      lives: this.lives,
      maxLives: this.def.lives,
      energy: this.energy,
      pulseReady: this.energy >= PULSE_COST && this.pulseCooldown <= 0,
      progress: clamp(distProgress * 0.7 + (locksSolved / Math.max(1, level.locks.length)) * 0.3, 0, 1),
      locksSolved,
      locksTotal: level.locks.length,
      beaconOnline: level.exit.active,
      solenoid: activeSol ? { remaining: activeSol.remaining, node: activeSol.activeNode } : null,
      nearSolenoid: !!this.nearestSolenoid(),
      lock: this.engagedLock ? { progress: this.engagedLock.progress, steps: this.engagedLock.steps } : null,
      wind: level.wind.enabled ? { state: level.wind.state, dir: level.wind.dir } : null,
      fogExposure: this.fogExposure,
      hint: this.currentHint(),
      state: this.state,
    });
  }
}
