// Headless tests of the gameplay simulation (no canvas required).
import { createWorld } from '../src/game/LevelManager.js';
import { STEP } from '../src/game/constants.js';

class ScriptInput {
  constructor() { this.held = new Set(); this.pressed = new Set(); }
  down(a) { return this.held.has(a); }
  consume(a) { if (this.pressed.has(a)) { this.pressed.delete(a); return true; } return false; }
  hold(...a) { a.forEach((x) => this.held.add(x)); }
  release(...a) { a.forEach((x) => this.held.delete(x)); }
  press(a) { this.pressed.add(a); }
  clear() { this.held.clear(); this.pressed.clear(); }
}

let failures = 0;
const check = (name, ok, info = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${info ? '  — ' + info : ''}`);
  if (!ok) failures++;
};
const run = (w, input, seconds, each) => {
  const n = Math.round(seconds / STEP);
  for (let i = 0; i < n; i++) { w.update(STEP, input); if (each && each(w) === false) break; }
};
const place = (w, x, feetY) => { w.player.reset(x, feetY); w.player.onGround = false; };
const events = (w) => { const e = w.events.map((x) => x.type); w.events.length = 0; return e; };
const forceHit = (lock) => { lock.angle = lock.target; };

// ---------- Level 1 ----------
{
  const w = createWorld(1); const inp = new ScriptInput();
  run(w, inp, 0.5);
  check('L1 player lands on floor at spawn', Math.abs(w.player.feet - 620) < 0.5 && w.player.onGround, `feet=${w.player.feet.toFixed(2)}`);

  inp.hold('right'); run(w, inp, 0.6); inp.release('right');
  check('L1 walking is blocked by step block (needs jump)', w.player.x + w.player.w <= 196.01, `x=${w.player.x.toFixed(1)}`);
  inp.hold('right'); inp.press('jump'); inp.hold('jump'); run(w, inp, 0.5); inp.clear(); run(w, inp, 0.3);
  check('L1 can jump onto the step block', w.player.onGround, `feet=${w.player.feet.toFixed(1)} x=${w.player.x.toFixed(0)}`);

  // Pulse near solenoid
  place(w, 345, 620); run(w, inp, 0.2); events(w);
  check('L1 bridge inactive before pulse', !w.magnets[0].active);
  inp.press('pulse'); run(w, inp, 0.05);
  const ev = events(w);
  check('L1 pulse energises solenoid + bridge', w.solById.S1.energized && w.magnets[0].active && ev.includes('pulse') && ev.includes('platformOn'), ev.join(','));
  check('L1 pulse spends beacon energy', w.player.energy < 75, `energy=${w.player.energy.toFixed(0)}`);
  inp.hold('right'); run(w, inp, 2.2); inp.release('right'); run(w, inp, 0.3);
  check('L1 crossed magnetic bridge to middle floor', w.player.cx > 700 && w.state === 'playing' && w.player.onGround, `cx=${w.player.cx.toFixed(0)} state=${w.state}`);
  run(w, inp, 6);
  check('L1 solenoid resets after duration', !w.solById.S1.energized && !w.magnets[0].active);

  // Fall into the pit -> death and respawn at checkpoint
  check('L1 checkpoint activated', w.checkpoints[0].active);
  place(w, 560, 400); run(w, inp, 2.5);
  check('L1 falling into sea kills and respawns at checkpoint', w.deaths === 1 && w.state === 'playing' && Math.abs(w.player.cx - 728) < 2, `deaths=${w.deaths} cx=${w.player.cx}`);

  // Pin-lock
  place(w, 812, 620); run(w, inp, 0.2); inp.press('interact'); run(w, inp, 0.02);
  const lock = w.locks[0];
  check('L1 E engages pin-lock', lock.engaged);
  inp.press('pulse'); lock.angle = lock.target + 1.6; run(w, inp, 0.01);
  check('L1 off-beat pulse is a miss', lock.misses === 1 && lock.progress === 0);
  for (let i = 0; i < 3; i++) { forceHit(lock); inp.press('pulse'); run(w, inp, STEP); }
  check('L1 three on-beat pulses unlock', lock.unlocked && !lock.engaged, `progress=${lock.progress}`);
  run(w, inp, 0.05);
  check('L1 exit beacon activates', w.exit.active);

  // Ride the lift to the ledge and reach the exit
  place(w, 945, 560); run(w, inp, 0.05);
  // wait until on platform and the platform is near the top
  run(w, inp, 6, (ww) => !(ww.player.ground && ww.player.ground.kind === 'moving' && ww.movers[0].y < 386));
  check('L1 player rides moving lift up', w.player.ground?.kind === 'moving' && w.player.feet < 390, `feet=${w.player.feet.toFixed(1)}`);
  inp.hold('right', 'run'); inp.press('jump'); inp.hold('jump'); run(w, inp, 0.35); inp.release('jump'); run(w, inp, 1.5);
  check('L1 reaching the lit beacon completes the level', w.state === 'complete', `state=${w.state} x=${w.player.cx.toFixed(0)} feet=${w.player.feet.toFixed(0)}`);
  const s = w.stats();
  check('L1 stats are sane', s.totalTokens === 6 && s.accuracy > 0 && ['S', 'A', 'B', 'C'].includes(s.rating), JSON.stringify(s));
}

// Helper: from a standing spot, run+jump right and see if we land on target
function jumpTest(levelId, x, feet, label, { run: runKey = true, holdJump = 0.4, wantFeet, wantMinX, setup } = {}) {
  const w = createWorld(levelId); const inp = new ScriptInput();
  w.wind.enabled = false; w.fog.bands = [];
  if (setup) setup(w);
  place(w, x, feet); run(w, inp, 0.2);
  inp.hold('right'); if (runKey) inp.hold('run'); run(w, inp, 0.05);
  inp.press('jump'); inp.hold('jump'); run(w, inp, holdJump); inp.release('jump');
  run(w, inp, 1.4, (ww) => !(ww.player.onGround && ww.player.cx > wantMinX));
  inp.clear(); run(w, inp, 0.2);
  const ok = w.state === 'playing' && w.player.onGround && Math.abs(w.player.feet - wantFeet) < 1 && w.player.cx > wantMinX;
  check(`${label}`, ok, `feet=${w.player.feet.toFixed(1)} cx=${w.player.cx.toFixed(0)} state=${w.state}`);
}

// ---------- Level 2 reachability ----------
jumpTest(2, 280, 600, 'L2 start ledge -> f1', { wantFeet: 540, wantMinX: 380, holdJump: 0.3 });
jumpTest(2, 470, 540, 'L2 f1 -> f2', { wantFeet: 480, wantMinX: 560, holdJump: 0.3 });
jumpTest(2, 650, 480, 'L2 f2 -> ledge2', { wantFeet: 560, wantMinX: 740, holdJump: 0.2 });
const energise = (id) => (w) => { w.solById[id].pulse(); w.solById[id].duration = 99; w.solById[id].timer = 99; w.updatePlatforms(0); };
jumpTest(2, 1000, 560, 'L2 ledge2 -> magnetic m1', { run: false, wantFeet: 520, wantMinX: 1080, holdJump: 0.3, setup: energise('S1') });
jumpTest(2, 1170, 520, 'L2 m1 -> m2', { run: false, wantFeet: 470, wantMinX: 1250, holdJump: 0.3, setup: energise('S1') });
jumpTest(2, 1340, 470, 'L2 m2 -> ledge3', { wantFeet: 520, wantMinX: 1420, holdJump: 0.25, setup: energise('S1') });
jumpTest(2, 2280, 540, 'L2 ledge4 -> b1 (wall down)', { run: false, wantFeet: 490, wantMinX: 2370, holdJump: 0.3, setup: energise('S2') });
jumpTest(2, 2460, 490, 'L2 b1 -> b2', { run: false, wantFeet: 450, wantMinX: 2530, holdJump: 0.3, setup: energise('S2') });
jumpTest(2, 2615, 450, 'L2 b2 -> final ledge', { wantFeet: 420, wantMinX: 2660, holdJump: 0.3, setup: energise('S2') });

{
  // Magnetic wall blocks progress while node A is powered
  const w = createWorld(2); const inp = new ScriptInput(); w.wind.enabled = false; w.fog.bands = [];
  place(w, 2250, 540); run(w, inp, 0.2); inp.hold('right', 'run'); inp.press('jump'); inp.hold('jump'); run(w, inp, 1.2);
  check('L2 node-A magnetic wall blocks the path at rest', w.player.x + w.player.w <= 2296.5, `x=${w.player.x.toFixed(1)}`);
  // Gate blocks until L2A solved
  place(w, 1640, 520); run(w, inp, 0.2); inp.clear(); inp.hold('right'); run(w, inp, 0.6);
  check('L2 gate blocks before lock solved', w.player.x + w.player.w <= 1676.5, `x=${w.player.x.toFixed(1)}`);
  const l = w.lockById.L2A; l.engage(); while (!l.unlocked) { l.angle = l.target; l.attempt(); }
  run(w, inp, 0.8);
  check('L2 gate opens after lock solved', w.player.x > 1690, `x=${w.player.x.toFixed(1)}`);
}
{
  // Strict lock: letting the target pass costs progress
  const w = createWorld(2); const l = w.lockById.L2A; l.engage(); l.angle = l.target; l.attempt();
  const before = l.progress; const inp = new ScriptInput();
  place(w, 1570, 520); run(w, inp, 0.01); l.engaged = true;
  let missed = false; run(w, inp, 3, () => { if (l.misses > 0) { missed = true; return false; } });
  check('L2 strict lock penalises a passed beat', missed && l.progress === before - 1, `progress ${before}->${l.progress}`);
}
{
  // Wind cycle + push
  const w = createWorld(2); const inp = new ScriptInput(); w.fog.bands = [];
  place(w, 150, 600); run(w, inp, 0.2);
  const seen = new Set(); const x0 = w.player.x; let maxDrift = 0;
  run(w, inp, 12, (ww) => { ww.events.forEach((e) => seen.add(e.type)); ww.events.length = 0; maxDrift = Math.max(maxDrift, Math.abs(ww.wind.current)); });
  check('L2 wind warns, gusts and calms', seen.has('windWarn') && seen.has('gust'), [...seen].join(','));
  check('L2 gust pushes an idle player', Math.abs(w.player.x - x0) > 20 && maxDrift > 50, `moved ${(w.player.x - x0).toFixed(0)}px, drift ${maxDrift.toFixed(0)}`);
  const tokMoved = w.tokens.some((t) => Math.abs(t.ox) > 5);
  check('L2 wind displaces lightweight tokens', tokMoved);
}
{
  // Fog lethal if lingering; brief contact survivable
  const w = createWorld(2); const inp = new ScriptInput(); w.wind.enabled = false;
  const b = w.fog.bands[1];
  w.fog.bands = [b]; b.speed = 0; b.phase = 0; b.update(0); // parked at min x
  place(w, b.x + b.w / 2, 520); w.player.y = 300; w.player.vy = 0; // drop into fog over nothing? use a ledge instead
  place(w, 1440, 520); b.minX = 1420; b.maxX = 1520; b.update(0);
  run(w, inp, 0.5);
  check('L2 brief fog contact is survivable', w.state === 'playing' && w.fog.exposure > 0.3, `exposure=${w.fog.exposure.toFixed(2)}`);
  run(w, inp, 1.0);
  check('L2 lingering in fog kills', w.deaths === 1, `deaths=${w.deaths}`);
  // Game over after lives exhausted
  for (let i = 0; i < 6 && w.state !== 'gameover'; i++) { run(w, inp, 1.3); if (w.state === 'playing') w.kill('fall'); }
  run(w, inp, 1.3);
  check('L2 game over after all lives lost', w.state === 'gameover' && w.lives === 0, `state=${w.state} lives=${w.lives}`);
}
{
  // Camera follows in the wide level
  const w = createWorld(2); const inp = new ScriptInput(); place(w, 1500, 520); run(w, inp, 2);
  check('L2 camera scrolls with the player', w.camX > 800 && w.camX < 1700, `camX=${w.camX.toFixed(0)}`);
}

console.log(failures ? `\n${failures} FAILURE(S)` : '\nAll engine checks passed.');
process.exit(failures ? 1 : 0);
