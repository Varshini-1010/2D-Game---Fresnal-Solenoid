import { PHYSICS, approach, clamp } from './Physics.js';
import { moveAndCollide } from './Collision.js';

/**
 * The lighthouse keeper. Handles walking, jumping (with coyote time and
 * input buffering), wind push, and riding moving platforms.
 */
export class Player {
  constructor(x, y) {
    this.w = 26;
    this.h = 38;
    this.reset(x, y);
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.pushV = 0;
    this.onGround = false;
    this.ground = null;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.facing = 1;
    this.walkCycle = 0;
    this.squash = 1;
    this.locked = false;
    this.events = [];
  }

  get centerX() {
    return this.x + this.w / 2;
  }

  get centerY() {
    return this.y + this.h / 2;
  }

  /**
   * @param {number} dt fixed timestep
   * @param {{left:boolean,right:boolean,jump:boolean}} input held keys
   * @param {boolean} jumpPressed jump was pressed during this step
   * @param {{solids:Array, windForce:number, width:number}} world
   */
  update(dt, input, jumpPressed, world) {
    const P = PHYSICS;
    this.events.length = 0;

    // Ride moving platforms: apply the platform's own displacement first.
    if (this.ground && (this.ground.dx || this.ground.dy)) {
      this.x += this.ground.dx;
      this.y += this.ground.dy;
    }

    const move = this.locked ? 0 : (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const target = move * P.runSpeed;
    const accel = this.onGround ? (move ? P.accelGround : P.friction) : P.accelAir;
    this.vx = approach(this.vx, target, accel * dt);
    if (move) this.facing = move;

    // Wind builds up a separate push velocity that decays when the gust ends.
    if (this.locked) {
      this.pushV = 0;
    } else {
      const factor = this.onGround ? P.windGroundFactor : 1;
      this.pushV += world.windForce * factor * dt;
      this.pushV *= Math.exp(-P.windDamping * dt);
      this.pushV = clamp(this.pushV, -P.maxWindPush, P.maxWindPush);
    }

    // Jumping with coyote time and a short input buffer.
    this.coyote = this.onGround ? P.coyoteTime : this.coyote - dt;
    this.jumpBuffer = jumpPressed ? P.jumpBuffer : this.jumpBuffer - dt;
    if (!this.locked && this.jumpBuffer > 0 && this.coyote > 0) {
      this.vy = -P.jumpVelocity;
      this.jumpBuffer = 0;
      this.coyote = 0;
      this.onGround = false;
      this.ground = null;
      this.squash = 1.25;
      this.events.push('jump');
    }

    let gravity = P.gravity;
    if (this.vy > 0) gravity *= P.fallGravityBoost;
    else if (!input.jump || this.locked) gravity *= P.lowJumpGravity;
    this.vy = Math.min(this.vy + gravity * dt, P.maxFall);

    const wasGround = this.onGround;
    const fallSpeed = this.vy;
    const res = moveAndCollide(this, (this.vx + this.pushV) * dt, this.vy * dt, world.solids);

    if (res.hitCeiling && this.vy < 0) this.vy = 0;
    if (res.hitWall) this.pushV *= 0.5;

    if (res.onGround) {
      if (!wasGround && fallSpeed > 420) {
        this.squash = 0.78;
        this.events.push('land');
      }
      this.vy = 0;
      this.onGround = true;
      this.ground = res.ground;
    } else {
      this.onGround = false;
      this.ground = null;
    }

    // Keep inside the horizontal bounds of the world.
    this.x = clamp(this.x, 0, world.width - this.w);

    this.squash = approach(this.squash, 1, dt * 3);
    if (this.onGround && Math.abs(this.vx) > 10) this.walkCycle += dt * Math.abs(this.vx) * 0.045;
    else this.walkCycle = approach(this.walkCycle % Math.PI, 0, dt * 8);
  }
}
