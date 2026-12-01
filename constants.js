// Fixed logical resolution of the game view. The canvas is scaled to fit any screen.
export const VIEW_W = 1280;
export const VIEW_H = 720;

// Fixed simulation step: physics is frame-rate independent.
export const STEP = 1 / 120;

export const GRAVITY = 2300;
export const MAX_FALL = 1150;
export const JUMP_VELOCITY = 790; // ~135px jump height
export const WALK_SPEED = 230;
export const RUN_SPEED = 360;

// Beacon energy: each solenoid pulse costs energy that recharges over time.
export const PULSE_COST = 30;
export const ENERGY_RECHARGE = 24;

export const COLORS = {
  navy: '#07111F',
  deep: '#0B1D33',
  ocean: '#123B5D',
  cyan: '#35E0F2',
  teal: '#42F5C5',
  gold: '#FFC66D',
  white: '#F4F8FC',
  gray: '#91A8BE',
  coral: '#FF657A',
};

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
