/**
 * Level definitions. Coordinates are world pixels; y grows downward.
 * Platforms: {x, y, w, h}. Magnetic platforms are solid only while their
 * solenoid node is energised. Hints show when the player's centre is in
 * [x1, x2]; `before`/`after` gate them on a pin-lock being solved.
 *
 * Jump reach with the default physics: ~130 px up, ~190 px across.
 */
export const levels = [
  {
    id: 1,
    name: 'The First Beacon',
    difficulty: 'Introductory',
    theme: 'interior',
    parTime: 75,
    world: { width: 1280, height: 720 },
    spawn: { x: 70, y: 570 },
    lives: 5,
    platforms: [
      { x: 0, y: 620, w: 470, h: 100 },
      { x: 470, y: 540, w: 140, h: 180 },
      { x: 900, y: 540, w: 380, h: 180 },
      { x: 1130, y: 360, w: 150, h: 22 },
    ],
    magnetic: [
      { id: 'm1', x: 615, y: 540, w: 280, h: 20, solenoid: 's1' },
      { id: 'm2', x: 650, y: 430, w: 110, h: 18, solenoid: 's1' },
    ],
    moving: [{ id: 'lift', x: 1045, y: 470, w: 80, h: 16, to: { x: 1045, y: 400 }, speed: 45 }],
    gates: [],
    solenoids: [{ id: 's1', x: 540, y: 540, duration: 7, range: 150, nodes: [['m1'], ['m2']] }],
    pinLocks: [{ id: 'L1', x: 975, y: 540, steps: 3, speed: 2.1, window: 0.45, failMode: 'reduce' }],
    checkpoints: [{ x: 935, y: 540 }],
    exit: { x: 1222, y: 540, requires: ['L1'] },
    tokens: [
      [230, 585], [360, 585], [705, 395], [820, 505], [1085, 375], [1185, 325], [1245, 325],
    ],
    fog: [],
    wind: { enabled: false },
    hints: [
      { x1: 0, x2: 300, text: 'Move with A / D or the arrow keys. Jump with Space.', touch: 'Move with the arrow pads. Tap the jump button to leap.' },
      { x1: 300, x2: 470, text: 'Climb the ledge. The solenoid ahead powers the magnetic bridge.' },
      { x1: 470, x2: 615, text: 'Press F to pulse the solenoid. Pulse again to switch to its second node.', touch: 'Tap Pulse near the solenoid. Tap again to switch to its second node.' },
      { x1: 615, x2: 900, text: 'The bridge holds for seven seconds. Keep moving.' },
      { x1: 900, x2: 1060, before: 'L1', text: 'Press E at the pin-lock, then F as the marker crosses the gold zone.', touch: 'Tap Interact at the pin-lock, then Pulse as the marker crosses the gold zone.' },
      { x1: 1060, x2: 1280, before: 'L1', text: 'The beacon stays dark until the pin-lock is open.' },
      { x1: 900, x2: 1280, after: 'L1', text: 'The beacon is lit. Step into the light.' },
    ],
  },
  {
    id: 2,
    name: 'The Storm Lens',
    difficulty: 'Hard',
    theme: 'storm',
    parTime: 170,
    world: { width: 3240, height: 720 },
    spawn: { x: 60, y: 570 },
    lives: 5,
    platforms: [
      { x: 0, y: 620, w: 430, h: 100 },
      { x: 480, y: 560, w: 80, h: 24 },
      { x: 640, y: 500, w: 80, h: 24 },
      { x: 800, y: 560, w: 80, h: 24 },
      { x: 940, y: 600, w: 290, h: 120 },
      { x: 1575, y: 490, w: 45, h: 20 },
      { x: 1900, y: 560, w: 530, h: 160 },
      { x: 2800, y: 400, w: 440, h: 320 },
    ],
    magnetic: [
      { id: 'a1', x: 1255, y: 520, w: 115, h: 18, solenoid: 'sA' },
      { id: 'a2', x: 1440, y: 470, w: 120, h: 18, solenoid: 'sA' },
      { id: 'a3', x: 1240, y: 600, w: 370, h: 18, solenoid: 'sA' },
      { id: 'b1', x: 2470, y: 500, w: 100, h: 18, solenoid: 'sB' },
      { id: 'b2', x: 2640, y: 445, w: 110, h: 18, solenoid: 'sB' },
      { id: 'b3', x: 2465, y: 450, w: 100, h: 18, solenoid: 'sB' },
    ],
    moving: [{ id: 'skiff', x: 1640, y: 500, w: 110, h: 16, to: { x: 1780, y: 500 }, speed: 65 }],
    gates: [{ id: 'g1', x: 2250, y: 330, w: 26, h: 230, lock: 'P1' }],
    solenoids: [
      { id: 'sA', x: 1130, y: 600, duration: 5.5, range: 150, nodes: [['a1', 'a2'], ['a3']] },
      { id: 'sB', x: 2370, y: 560, duration: 4.5, range: 150, nodes: [['b1', 'b2'], ['b3']] },
    ],
    pinLocks: [
      { id: 'P1', x: 2080, y: 560, steps: 4, speed: 3.2, window: 0.32, failMode: 'reset' },
      { id: 'P2', x: 2960, y: 400, steps: 5, speed: 3.8, window: 0.27, failMode: 'reset', reverse: true },
    ],
    checkpoints: [{ x: 965, y: 600 }, { x: 1935, y: 560 }, { x: 2300, y: 560 }, { x: 2835, y: 400 }],
    exit: { x: 3150, y: 400, requires: ['P2'], final: true },
    tokens: [
      [520, 520], [680, 460], [840, 520], [1060, 560], [1310, 480], [1500, 430], [1425, 565],
      [1700, 462], [2000, 520], [2180, 520], [2515, 410], [2695, 405], [2880, 360], [3050, 360],
    ],
    fog: [
      { axis: 'x', x: 440, y: 330, w: 90, h: 110, min: 440, max: 850, speed: 120, phase: 0 },
      { axis: 'x', x: 1240, y: 548, w: 80, h: 70, min: 1240, max: 1530, speed: 90, phase: 1.2 },
      { axis: 'x', x: 2575, y: 250, w: 66, h: 145, min: 2575, max: 2734, speed: 85, phase: 0.4 },
    ],
    wind: { enabled: true, calm: [3.5, 6], warn: 1.5, gust: [1.6, 2.6], strengths: [380, 560, 760] },
    hints: [
      { x1: 0, x2: 440, text: 'Sea fog drifts above the ledges. Wait for it to pass before you jump, and brace when a gust warning flashes.' },
      { x1: 940, x2: 1240, text: 'One pulse raises the stepping platforms. Pulse twice for the low bridge.' },
      { x1: 1240, x2: 1900, text: 'Reach the stone buoy before the coil discharges, then ride the skiff across.' },
      { x1: 1900, x2: 2250, before: 'P1', text: 'Four clean hits open the gate. A single miss resets the lock.' },
      { x1: 2250, x2: 2470, text: 'The second solenoid powers the last crossing. It discharges fast.' },
      { x1: 2800, x2: 3240, before: 'P2', text: 'The final lock reverses direction after every hit.' },
      { x1: 2800, x2: 3240, after: 'P2', text: 'The great lens is aligned. Activate the beacon.' },
    ],
  },
];

export const getLevelDef = (id) => levels.find((l) => l.id === Number(id)) ?? null;
