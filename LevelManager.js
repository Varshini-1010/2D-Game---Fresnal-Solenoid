import { Solenoid } from './Solenoid.js';
import { PinLock } from './PinLock.js';
import { FogSystem } from './FogSystem.js';
import { WindSystem } from './WindSystem.js';
import { approach } from './Physics.js';

/**
 * Builds the mutable runtime state of a level from its definition and
 * advances every environmental object each fixed step.
 */
export class LevelState {
  constructor(def) {
    this.def = def;
    this.width = def.world.width;
    this.height = def.world.height;
    this.platforms = def.platforms.map((p) => ({ ...p, kind: 'stone' }));
    this.magnetic = def.magnetic.map((m) => ({ ...m, kind: 'magnetic', active: false, glow: 0, flicker: false }));
    this.moving = def.moving.map((m) => ({ ...m, kind: 'moving', ox: m.x, oy: m.y, t: 0, dir: 1, dx: 0, dy: 0 }));
    this.gates = def.gates.map((g) => ({ ...g, kind: 'gate', open: 0 }));
    this.solenoids = def.solenoids.map((s) => new Solenoid(s));
    this.locks = def.pinLocks.map((l) => new PinLock(l));
    this.tokens = def.tokens.map(([x, y], i) => ({ id: i, x0: x, y0: y, x, y, vx: 0, collected: false, phase: i * 1.3, attract: 0 }));
    this.checkpoints = def.checkpoints.map((c) => ({ ...c, active: false }));
    this.exit = { ...def.exit, active: false, glow: 0 };
    this.fog = new FogSystem(def.fog);
    this.wind = new WindSystem(def.wind);
    this.events = [];
  }

  lock(id) {
    return this.locks.find((l) => l.id === id);
  }

  solenoid(id) {
    return this.solenoids.find((s) => s.id === id);
  }

  /** Resets transient machinery after a respawn (solved locks stay solved). */
  softReset() {
    this.solenoids.forEach((s) => s.reset());
    this.locks.forEach((l) => l.resetSequence());
    this.magnetic.forEach((m) => {
      m.active = false;
      m.glow = 0;
    });
  }

  update(dt) {
    this.events.length = 0;

    for (const m of this.moving) {
      const dist = Math.hypot(m.to.x - m.ox, m.to.y - m.oy) || 1;
      m.t += (m.speed * dt * m.dir) / dist;
      if (m.t >= 1) { m.t = 1; m.dir = -1; }
      if (m.t <= 0) { m.t = 0; m.dir = 1; }
      const e = m.t * m.t * (3 - 2 * m.t); // smoothstep easing at the ends
      const nx = m.ox + (m.to.x - m.ox) * e;
      const ny = m.oy + (m.to.y - m.oy) * e;
      m.dx = nx - m.x;
      m.dy = ny - m.y;
      m.x = nx;
      m.y = ny;
    }

    for (const s of this.solenoids) {
      if (s.update(dt)) this.events.push({ type: 'discharge', solenoid: s });
    }

    for (const m of this.magnetic) {
      const s = this.solenoid(m.solenoid);
      const wasActive = m.active;
      m.active = s.isPlatformActive(m.id);
      m.flicker = m.active && s.timer < 1.3;
      m.glow = approach(m.glow, m.active ? 1 : 0, dt * 6);
      if (m.active && !wasActive) this.events.push({ type: 'platformOn', platform: m });
    }

    this.locks.forEach((l) => l.update(dt));

    for (const g of this.gates) {
      if (this.lock(g.lock)?.unlocked) g.open = approach(g.open, 1, dt * 0.9);
    }

    this.fog.update(dt);
    this.wind.update(dt);

    const wasActive = this.exit.active;
    this.exit.active = this.exit.requires.every((id) => this.lock(id)?.unlocked);
    this.exit.glow = approach(this.exit.glow, this.exit.active ? 1 : 0, dt * 1.5);
    if (this.exit.active && !wasActive) this.events.push({ type: 'beaconOnline' });
  }

  /** Every rectangle the player can collide with this step. */
  getSolids() {
    const solids = [...this.platforms, ...this.moving];
    for (const m of this.magnetic) if (m.active) solids.push(m);
    for (const g of this.gates) {
      if (g.open < 0.92) solids.push({ x: g.x, y: g.y, w: g.w, h: g.h * (1 - g.open), kind: 'gate' });
    }
    return solids;
  }
}
