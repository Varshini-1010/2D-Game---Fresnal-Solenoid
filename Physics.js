/**
 * Physics constants and small numeric helpers.
 * The simulation runs on a fixed timestep (FIXED_DT) so movement feels
 * identical at 30, 60 or 144 frames per second.
 */
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const FIXED_DT = 1 / 120;
export const MAX_STEPS_PER_FRAME = 8;

export const PHYSICS = {
  gravity: 2200,
  fallGravityBoost: 1.25, // extra gravity while falling, for a crisper arc
  lowJumpGravity: 2.1, // extra gravity when jump is released early
  maxFall: 1100,
  runSpeed: 270,
  accelGround: 2600,
  accelAir: 1500,
  friction: 3000,
  jumpVelocity: 760,
  coyoteTime: 0.1,
  jumpBuffer: 0.13,
  windGroundFactor: 0.55,
  windDamping: 2.4,
  maxWindPush: 210,
};

export const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const approach = (value, target, delta) =>
  value < target ? Math.min(value + delta, target) : Math.max(value - delta, target);
export const randRange = (min, max) => min + Math.random() * (max - min);
