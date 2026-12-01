const TAU = Math.PI * 2;

/** Smallest signed difference between two angles, in radians. */
export function angleDiff(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

/**
 * Rhythm pin-lock.
 * A marker orbits a timing ring. The player pulses when it crosses the
 * gold target zone. Each clean hit sets one pin; a miss removes one pin
 * ('reduce') or all of them ('reset').
 */
export class PinLock {
  constructor(def) {
    this.id = def.id;
    this.x = def.x;
    this.y = def.y;
    this.steps = def.steps;
    this.speed = def.speed; // radians per second
    this.window = def.window; // half-width of the target zone in radians
    this.failMode = def.failMode ?? 'reduce';
    this.reverse = !!def.reverse;
    this.unlocked = false;
    this.hits = 0;
    this.misses = 0;
    this.resetSequence();
  }

  resetSequence() {
    if (this.unlocked) return;
    this.progress = 0;
    this.angle = 0;
    this.dir = 1;
    this.target = 2.2;
    this.engaged = false;
    this.zoom = 0;
    this.feedback = null; // { type: 'hit' | 'miss', time }
    this.unlockTime = 0;
  }

  get ringCenter() {
    return { x: this.x, y: this.y - 104 };
  }

  update(dt) {
    if (!this.unlocked) this.angle = (this.angle + this.speed * this.dir * dt + TAU) % TAU;
    const zoomTarget = this.engaged ? 1 : 0;
    this.zoom += (zoomTarget - this.zoom) * Math.min(1, dt * 8);
    if (this.feedback) {
      this.feedback.time -= dt;
      if (this.feedback.time <= 0) this.feedback = null;
    }
    if (this.unlocked) this.unlockTime += dt;
  }

  /** Player pulsed while engaged. Returns 'hit', 'miss' or 'unlock'. */
  attempt() {
    if (this.unlocked) return 'none';
    const off = Math.abs(angleDiff(this.angle, this.target));
    if (off <= this.window) {
      this.hits += 1;
      this.progress += 1;
      this.feedback = { type: 'hit', time: 0.45 };
      if (this.progress >= this.steps) {
        this.unlocked = true;
        this.engaged = false;
        return 'unlock';
      }
      if (this.reverse) this.dir *= -1;
      this.target = (this.angle + this.dir * (1.5 + Math.random() * 2.2) + TAU) % TAU;
      return 'hit';
    }
    this.misses += 1;
    this.progress = this.failMode === 'reset' ? 0 : Math.max(0, this.progress - 1);
    this.feedback = { type: 'miss', time: 0.5 };
    return 'miss';
  }
}
