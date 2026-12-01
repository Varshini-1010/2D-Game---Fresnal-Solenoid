import { randRange } from './Physics.js';

/**
 * Periodic coastal gusts: calm -> warning -> gust -> calm.
 * `force` is a horizontal acceleration applied to the player and to
 * lightweight energy tokens.
 */
export class WindSystem {
  constructor(def) {
    this.enabled = !!def?.enabled;
    this.calm = def?.calm ?? [4, 6];
    this.warnTime = def?.warn ?? 1.4;
    this.gust = def?.gust ?? [1.5, 2.5];
    this.strengths = def?.strengths ?? [400];
    this.reset();
  }

  reset() {
    this.state = 'calm';
    this.timer = randRange(this.calm[0], this.calm[1]) * 0.6 + 2;
    this.dir = 1;
    this.strength = 0;
    this.force = 0;
    this.events = [];
  }

  /** 0..1 relative strength of the current gust (for visuals). */
  get intensity() {
    const max = Math.max(...this.strengths);
    return Math.min(1, Math.abs(this.force) / max);
  }

  update(dt) {
    if (!this.enabled) return;
    this.timer -= dt;
    if (this.timer <= 0) {
      if (this.state === 'calm') {
        this.state = 'warning';
        this.dir = Math.random() < 0.5 ? -1 : 1;
        this.strength = this.strengths[Math.floor(Math.random() * this.strengths.length)];
        this.timer = this.warnTime;
        this.events.push('warning');
      } else if (this.state === 'warning') {
        this.state = 'gust';
        this.timer = randRange(this.gust[0], this.gust[1]);
        this.events.push('gust');
      } else {
        this.state = 'calm';
        this.timer = randRange(this.calm[0], this.calm[1]);
      }
    }
    const target = this.state === 'gust' ? this.dir * this.strength : 0;
    this.force += (target - this.force) * Math.min(1, dt * 4);
  }
}
