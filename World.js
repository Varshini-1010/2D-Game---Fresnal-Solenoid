import { VIEW_W, PULSE_COST, clamp } from './constants.js';
import { Player } from './Player.js';
import { overlaps } from './Collision.js';
import { integrate, pingPong } from './Physics.js';
import { Solenoid } from './Solenoid.js';
import { PinLock } from './PinLock.js';
import { WindSystem } from './WindSystem.js';
import { FogSystem } from './FogSystem.js';

const NO_INPUT = { left: false, right: false, run: false, jumpHeld: false, jumpPressed: false };
const RATINGS = ['C', 'B', 'A', 'S'];

/**
 * World = the full, render-free simulation of one level.
 * It emits events (jump, pulse, unlock, death...) that the engine turns into
 * sound, particles and screen shake. Keeping it render-free makes it testable in Node.
 */
export class World {
  constructor(def) {
    this.def = def;
    this.events = [];
    this.build();
  }

  build() {
    const d = this.def;
    const mk = (p, kind, extra = {}) => ({ x: p.x, y: p.y, w: p.w, h: p.h, kind, prevX: p.x, prevY: p.y, ...extra });
    this.statics = d.platforms.map((p) => mk(p, 'static'));
    this.movers = (d.moving || []).map((p) =>
      mk(p, 'moving', { ax: p.x, ay: p.y, bx: p.to.x, by: p.to.y, period: p.period, phase: p.phase || 0 }));
    this.magnets = (d.magnetic || []).map((p) => mk(p, 'magnetic', { solenoid: p.solenoid, node: p.node, active: false, glow: 0 }));
    this.gates = (d.gates || []).map((p) => mk(p, 'gate', { lock: p.lock, solid: true, open: 0 }));
    this.solenoids = (d.solenoids || []).map((s) => new Solenoid(s));
    this.solById = Object.fromEntries(this.solenoids.map((s) => [s.id, s]));
    this.locks = (d.pinLocks || []).map((l) => new PinLock(l));
    this.lockById = Object.fromEntries(this.locks.map((l) => [l.id, l]));
    this.tokens = d.tokens.map(([x, y], i) => ({ id: i, ax: x, ay: y, x, y, ox: 0, vx: 0, collected: false, bob: i * 1.7 }));
    this.checkpoints = (d.checkpoints || []).map((c) => ({ ...c, active: false }));
    this.exit = { x: d.exit.x, y: d.exit.y, active: false, glow: 0 };
    this.wind = new WindSystem(d.wind);
    this.fog = new FogSystem(d.fog || [], d.fogLethal ?? 1);
    this.player = new Player(d.spawn.x, d.spawn.y);
    this.respawnPoint = { ...d.spawn };
    this.lives = d.lives;
    this.maxLives = d.lives;
    this.deaths = 0;
    this.time = 0;
    this.t = 0;
    this.state = 'playing'; // playing | dying | complete | gameover
    this.stateTimer = 0;
    this.completeT = 0;
    this.tokenCount = 0;
    this.camX = 0;
    for (const m of this.magnets) {
      m.active = this.solById[m.solenoid].activeNode === m.node;
      m.glow = m.active ? 1 : 0;
    }
    this.updateCamera(0, true);
  }

  emit(type, data = {}) { this.events.push({ type, ...data }); }

  getSolids() {
    const out = this.statics.concat(this.movers);
    for (const m of this.magnets) if (m.active) out.push(m);
    for (const g of this.gates) if (g.solid) out.push(g);
    return out;
  }

  // ---- Queries -------------------------------------------------------------
  inLockRange(l) {
    const p = this.player;
    return Math.abs(p.cx - l.x) < 64 && Math.abs(p.feet - l.y) < 40;
  }

  nearestLock() {
    return this.locks.find((l) => !l.unlocked && this.inLockRange(l)) || null;
  }

  nearestSolenoid() {
    const p = this.player;
    let best = null;
    let bestD = Infinity;
    for (const s of this.solenoids) {
      const dx = Math.abs(p.cx - s.x);
      if (dx < s.range && Math.abs(p.feet - s.y) < 70 && dx < bestD) {
        best = s;
        bestD = dx;
      }
    }
    return best;
  }

  get engagedLock() { return this.locks.find((l) => l.engaged) || null; }

  progress() {
    const total = this.locks.reduce((a, l) => a + l.steps, 0);
    const done = this.locks.reduce((a, l) => a + (l.unlocked ? l.steps : l.progress), 0);
    const base = total ? done / total : 1;
    return clamp(base * 0.85 + (this.exit.active ? 0.05 : 0) + (this.state === 'complete' ? 0.1 : 0), 0, 1);
  }

  currentHint(touch = false) {
    const engaged = this.engagedLock;
    if (engaged) {
      return touch
        ? 'Tap PULSE as the marker crosses the gold arc. Tap USE to step away.'
        : 'Press F as the marker crosses the gold arc. Press E to step away.';
    }
    const px = this.player.cx;
    for (const h of this.def.hints || []) {
      if (px < h.x0 || px >= h.x1) continue;
      if (h.cond === 'locked' && this.exit.active) continue;
      if (h.cond === 'open' && !this.exit.active) continue;
      if (h.lock) {
        const l = this.lockById[h.lock];
        if (h.lockState === 'open' && !l.unlocked) continue;
        if (h.lockState === 'locked' && l.unlocked) continue;
      }
      return touch && h.touch ? h.touch : h.text;
    }
    return '';
  }

  stats() {
    const hits = this.locks.reduce((a, l) => a + l.hits, 0);
    const misses = this.locks.reduce((a, l) => a + l.misses, 0);
    const accuracy = hits + misses ? hits / (hits + misses) : 1;
    const tokenRatio = this.tokens.length ? this.tokenCount / this.tokens.length : 1;
    const timeScore = clamp(this.def.par / Math.max(1, this.time), 0, 1);
    const score = 60 * accuracy + 25 * tokenRatio + 15 * timeScore - this.deaths * 6;
    const rating = score >= 90 ? 'S' : score >= 75 ? 'A' : score >= 55 ? 'B' : 'C';
    return {
      levelId: this.def.id,
      time: this.time,
      tokens: this.tokenCount,
      totalTokens: this.tokens.length,
      accuracy,
      hits,
      misses,
      deaths: this.deaths,
      rating,
      ratingIndex: RATINGS.indexOf(rating),
      locksSolved: this.locks.filter((l) => l.unlocked).length,
      totalLocks: this.locks.length,
    };
  }

  // ---- Simulation step -------------------------------------------------------
  update(dt, input) {
    this.t += dt;
    const p = this.player;

    // Ambient systems keep running in every state so the world stays alive.
    const windEvent = this.wind.update(dt);
    if (windEvent === 'warn') this.emit('windWarn', { dir: this.wind.dir, label: this.wind.label });
    if (windEvent === 'gust') this.emit('gust', { dir: this.wind.dir });
    for (const s of this.solenoids) if (s.update(dt) === 'reset') this.emit('solenoidReset', { x: s.x, y: s.y - 30 });
    this.updatePlatforms(dt);
    for (const l of this.locks) if (l.update(dt) === 'miss') this.emit('lockMiss', { x: l.x, y: l.y - 150 });
    this.updateTokens(dt);
    this.updateExit(dt);

    if (this.state === 'complete') {
      this.completeT += dt;
      this.fog.update(dt, p, false);
      return;
    }
    if (this.state === 'gameover') return;
    if (this.state === 'dying') {
      this.stateTimer -= dt;
      this.fog.update(dt, p, false);
      if (this.stateTimer <= 0) this.respawn();
      this.updateCamera(dt);
      return;
    }

    this.time += dt;
    p.prevX = p.x;
    p.prevY = p.y;

    // Ride moving platforms: carry the player by the platform's delta.
    const g = p.ground;
    if (g && (g.kind === 'moving')) {
      p.x += g.x - g.prevX;
      p.y += g.y - g.prevY;
    }
    if (g && ((g.kind === 'magnetic' && !g.active) || (g.kind === 'gate' && !g.solid))) {
      p.ground = null;
      p.onGround = false;
    }

    const engaged = this.engagedLock;
    const controls = engaged
      ? NO_INPUT
      : {
          left: input.down('left'),
          right: input.down('right'),
          run: input.down('run'),
          jumpHeld: input.down('jump'),
          jumpPressed: input.consume('jump'),
        };
    if (engaged) input.consume('jump');

    const wasGround = p.onGround;
    const jumped = p.update(controls, dt, engaged ? 0 : this.wind.current);
    if (jumped) this.emit('jump', { x: p.cx, y: p.feet });
    const vyBefore = p.vy;

    const result = integrate(p, this.getSolids(), dt);
    p.onGround = !!result.ground;
    p.ground = result.ground;
    if (p.onGround && !wasGround && vyBefore > 380) this.emit('land', { x: p.cx, y: p.feet });

    // Interactions -------------------------------------------------------------
    const interact = input.consume('interact');
    const pulse = input.consume('pulse');
    if (interact) {
      if (engaged) {
        engaged.disengage();
        this.emit('lockLeave');
      } else {
        const lock = this.nearestLock();
        if (lock) {
          lock.engage();
          p.vx = 0;
          this.emit('lockEngage', { x: lock.x, y: lock.y - 150 });
        } else {
          const s = this.nearestSolenoid();
          if (s) this.firePulse(s);
        }
      }
    }
    if (pulse) {
      const active = this.engagedLock;
      if (active) {
        const res = active.attempt();
        const pos = { x: active.x, y: active.y - 150, id: active.id };
        if (res === 'hit') this.emit('lockHit', pos);
        else if (res === 'unlock') this.emit('unlock', pos);
        else if (res === 'miss') this.emit('lockMiss', pos);
      } else {
        const s = this.nearestSolenoid();
        if (s) this.firePulse(s);
        else this.emit('fizzle', { x: p.cx, y: p.cy });
      }
    }
    const still = this.engagedLock;
    if (still && !this.inLockRange(still)) still.disengage();

    // Collectibles ----------------------------------------------------------------
    for (const tok of this.tokens) {
      if (tok.collected) continue;
      if (Math.hypot(tok.x - p.cx, tok.y - p.cy) < 30) {
        tok.collected = true;
        this.tokenCount += 1;
        this.emit('token', { x: tok.x, y: tok.y });
      }
    }

    // Checkpoints -----------------------------------------------------------------
    for (const c of this.checkpoints) {
      if (!c.active && Math.abs(p.cx - c.x) < 30 && Math.abs(p.feet - c.y) < 70) {
        c.active = true;
        this.respawnPoint = { x: c.x, y: c.y };
        this.emit('checkpoint', { x: c.x, y: c.y });
      }
    }

    // Exit beacon -----------------------------------------------------------------
    const e = this.exit;
    if (e.active && overlaps(p, { x: e.x - 30, y: e.y - 110, w: 60, h: 110 })) {
      this.state = 'complete';
      this.completeT = 0;
      p.vx = 0;
      p.vy = 0;
      this.locks.forEach((l) => l.disengage());
      this.emit('complete', { x: e.x, y: e.y - 98 });
    }

    // Hazards ---------------------------------------------------------------------
    if (this.state === 'playing') {
      if (this.fog.update(dt, p, true)) this.kill('fog');
      else if (p.y > this.def.world.h + 80) this.kill('fall');
    }

    this.updateCamera(dt);
  }

  firePulse(s) {
    const p = this.player;
    if (p.energy < PULSE_COST) {
      this.emit('fizzle', { x: s.x, y: s.y - 40, lowEnergy: true });
      return;
    }
    if (s.pulse()) {
      p.energy -= PULSE_COST;
      this.emit('pulse', { x: s.x, y: s.y - 26, id: s.id });
    }
  }

  updatePlatforms(dt) {
    for (const m of this.movers) {
      m.prevX = m.x;
      m.prevY = m.y;
      const k = pingPong(this.t, m.period, m.phase);
      m.x = m.ax + (m.bx - m.ax) * k;
      m.y = m.ay + (m.by - m.ay) * k;
    }
    for (const m of this.magnets) {
      const active = this.solById[m.solenoid].activeNode === m.node;
      if (active !== m.active) {
        m.active = active;
        this.emit(active ? 'platformOn' : 'platformOff', { x: m.x, y: m.y, w: m.w, h: m.h });
      }
      m.glow += ((m.active ? 1 : 0) - m.glow) * Math.min(1, dt * 7);
    }
    for (const g of this.gates) {
      const unlocked = this.lockById[g.lock]?.unlocked;
      g.solid = !unlocked;
      g.open += ((unlocked ? 1 : 0) - g.open) * Math.min(1, dt * 3);
    }
  }

  updateTokens(dt) {
    const wind = this.wind.current;
    for (const tok of this.tokens) {
      if (tok.collected) continue;
      // Tokens are lightweight: gusts shove them, a weak spring returns them home.
      tok.vx += (wind * 1.4 - tok.vx) * Math.min(1, dt * 2);
      tok.ox += tok.vx * dt;
      tok.ox -= tok.ox * 0.8 * dt;
      tok.ox = clamp(tok.ox, -160, 160);
      tok.x = clamp(tok.ax + tok.ox, 20, this.def.world.w - 20);
      tok.y = tok.ay + Math.sin(this.t * 2.4 + tok.bob) * 5;
    }
  }

  updateExit(dt) {
    const open = this.locks.every((l) => l.unlocked);
    if (open && !this.exit.active) {
      this.exit.active = true;
      this.emit('exitOn', { x: this.exit.x, y: this.exit.y - 98 });
    }
    this.exit.glow += ((this.exit.active ? 1 : 0) - this.exit.glow) * Math.min(1, dt * 2.5);
  }

  updateCamera(dt, snap = false) {
    const max = Math.max(0, this.def.world.w - VIEW_W);
    const target = clamp(this.player.cx - VIEW_W * 0.42, 0, max);
    this.camX = snap ? target : this.camX + (target - this.camX) * Math.min(1, dt * 6);
  }

  kill(cause) {
    if (this.state !== 'playing') return;
    const p = this.player;
    this.state = 'dying';
    this.stateTimer = 1.15;
    this.lives -= 1;
    this.deaths += 1;
    this.locks.forEach((l) => l.disengage());
    this.emit('death', { x: p.cx, y: Math.min(p.cy, this.def.world.h - 20), cause });
  }

  respawn() {
    if (this.lives <= 0) {
      this.state = 'gameover';
      this.emit('gameover');
      return;
    }
    const r = this.respawnPoint;
    this.player.reset(r.x, r.y);
    this.fog.exposure = 0;
    this.state = 'playing';
    this.updateCamera(0, true);
    this.emit('respawn', { x: r.x, y: r.y - 20 });
  }
}
