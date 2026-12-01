import { overlaps, inset } from './Collision.js';

/**
 * Sea-fog refraction bands. Each band glides back and forth along one
 * axis with an eased (cosine) motion so its turnarounds are readable.
 * Standing inside a band builds up exposure; full exposure is fatal.
 */
export class FogSystem {
  constructor(bands = []) {
    this.bands = bands.map((b, i) => ({ ...b, t: b.phase ?? i * 1.7 }));
    this.update(0);
  }

  update(dt) {
    for (const b of this.bands) {
      b.t += dt;
      const range = b.max - b.min;
      const omega = (b.speed * Math.PI) / Math.max(1, range);
      const pos = b.min + range * (0.5 - 0.5 * Math.cos(b.t * omega));
      if (b.axis === 'y') b.y = pos;
      else b.x = pos;
    }
  }

  /** A small inset keeps grazing contacts from counting, for fairness. */
  hits(rect) {
    return this.bands.some((b) => overlaps(rect, inset(b, 6)));
  }
}
