import { approach } from './Physics.js';

/**
 * Beacon-prism solenoid.
 * A coil with two nodes. Each pulse drives the plunger to a node and
 * energises the magnetic platforms linked to that node. Pulsing again
 * while energised switches to the other node. After `duration` seconds
 * the coil discharges and the plunger returns to rest.
 */
export class Solenoid {
  constructor(def) {
    this.id = def.id;
    this.x = def.x; // centre of the base
    this.y = def.y; // top of the floor it stands on
    this.nodes = def.nodes; // [[platformIds], [platformIds]]
    this.duration = def.duration;
    this.range = def.range ?? 140;
    this.reset();
  }

  reset() {
    this.activeNode = -1;
    this.timer = 0;
    this.plunger = 0; // -1 = node 1 side, +1 = node 2 side
    this.pulseFlash = 0;
  }

  get active() {
    return this.activeNode !== -1;
  }

  get remaining() {
    return this.active ? this.timer / this.duration : 0;
  }

  get centerY() {
    return this.y - 58;
  }

  nodePosition(index) {
    return { x: this.x + (index === 0 ? -46 : 46), y: this.y - 58 };
  }

  /** Fires the coil. Returns the node that became active. */
  pulse() {
    if (this.activeNode === -1) this.activeNode = 0;
    else {
      const next = (this.activeNode + 1) % 2;
      if (this.nodes[next] && this.nodes[next].length) this.activeNode = next;
    }
    this.timer = this.duration;
    this.pulseFlash = 1;
    return this.activeNode;
  }

  isPlatformActive(platformId) {
    return this.active && this.nodes[this.activeNode].includes(platformId);
  }

  /** Returns true on the step the coil discharges. */
  update(dt) {
    this.pulseFlash = approach(this.pulseFlash, 0, dt * 2.5);
    const target = this.activeNode === -1 ? 0 : this.activeNode === 0 ? -1 : 1;
    this.plunger = approach(this.plunger, target, dt * 7);
    if (!this.active) return false;
    this.timer -= dt;
    if (this.timer <= 0) {
      this.activeNode = -1;
      this.timer = 0;
      return true;
    }
    return false;
  }
}
