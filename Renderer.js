import { VIEW_WIDTH as VW, VIEW_HEIGHT as VH } from './Physics.js';

/** Palette shared with the CSS theme. */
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
const C = COLORS;
const TAU = Math.PI * 2;

function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function alpha(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/**
 * Draws the whole scene. Everything is procedural: gradients, paths and
 * particles. No bitmap assets are required.
 */
export class Renderer {
  constructor(engine) {
    this.e = engine;
    const r = seeded(11);
    this.stars = Array.from({ length: 110 }, () => ({ x: r() * VW, y: r() * 380, s: r() * 1.3 + 0.3, tw: r() * TAU }));
    this.clouds = Array.from({ length: 10 }, () => ({ x: r() * 1800, y: r() * 200 - 20, w: r() * 300 + 240, h: r() * 70 + 50, sp: r() * 14 + 8 }));
    this.rain = Array.from({ length: 170 }, () => ({ x: r() * VW, y: r() * VH, l: r() * 14 + 12, sp: r() * 300 + 800 }));
    this.streaks = Array.from({ length: 46 }, () => ({ x: r() * VW, y: r() * VH, l: r() * 90 + 40, sp: r() * 0.6 + 0.7 }));
    this.motes = Array.from({ length: 40 }, () => ({ x: r() * VW, y: r() * VH, s: r() * 1.6 + 0.4, sp: r() * 10 + 4, ph: r() * TAU }));
    this.lightning = 0;
    this.nextLightning = 5;
  }

  get quality() {
    return this.e.settings.graphics;
  }

  render(frameDt) {
    const e = this.e;
    const ctx = e.ctx;
    const k = e.view.scale * e.view.dpr;
    const t = e.renderTime;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, e.canvas.width, e.canvas.height);
    ctx.setTransform(k, 0, 0, k, 0, 0);

    let sx = 0;
    let sy = 0;
    if (e.shake > 0 && e.settings.screenShake && !e.paused) {
      sx = (Math.random() - 0.5) * e.shake * 14;
      sy = (Math.random() - 0.5) * e.shake * 10;
    }
    const camX = e.camera.x;
    const theme = e.def.theme;

    if (theme === 'storm') this.drawStormBackground(ctx, t, camX, frameDt);
    else this.drawInteriorBackground(ctx, t, camX);

    ctx.save();
    ctx.translate(-camX + sx, sy);
    const L = e.level;
    const visible = (x, w) => x + w > camX - 80 && x < camX + VW + 80;

    for (const g of L.gates) if (visible(g.x, g.w)) this.drawGate(ctx, g, t);
    for (const p of L.platforms) if (visible(p.x, p.w)) this.drawStone(ctx, p);
    for (const m of L.moving) if (visible(m.x, m.w)) this.drawMoving(ctx, m, t);
    for (const s of L.solenoids) if (visible(s.x - 200, 400)) this.drawSolenoidField(ctx, s, t);
    for (const m of L.magnetic) if (visible(m.x, m.w)) this.drawMagnetic(ctx, m, t);
    for (const s of L.solenoids) if (visible(s.x - 80, 160)) this.drawSolenoid(ctx, s, t);
    for (const c of L.checkpoints) if (visible(c.x - 20, 40)) this.drawCheckpoint(ctx, c, t);
    this.drawExit(ctx, L.exit, t);
    for (const l of L.locks) if (visible(l.x - 80, 160)) this.drawPinLock(ctx, l, t);
    for (const tok of L.tokens) if (!tok.collected && visible(tok.x - 10, 20)) this.drawToken(ctx, tok, t);
    if (e.state !== 'dying' && e.state !== 'gameover') this.drawPlayer(ctx, e.player, t);
    this.drawPrompts(ctx, t);
    e.particles.render(ctx);
    for (const b of L.fog.bands) if (visible(b.x, b.w)) this.drawFogBand(ctx, b, t);
    ctx.restore();

    this.drawWind(ctx, t, frameDt);
    if (theme === 'storm' && this.quality !== 'low') this.drawRain(ctx, frameDt);
    this.drawOverlays(ctx, t);
  }

  // ───────────────────────── backgrounds ─────────────────────────

  drawSky(ctx, stops) {
    const g = ctx.createLinearGradient(0, 0, 0, VH);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VW, VH);
  }

  drawStars(ctx, t, dim = 1) {
    for (const s of this.stars) {
      const a = (0.35 + 0.35 * Math.sin(t * 1.4 + s.tw)) * dim;
      ctx.fillStyle = alpha(C.white, a);
      ctx.fillRect(s.x, s.y, s.s, s.s);
    }
  }

  drawOcean(ctx, t, camX, horizon, rough) {
    const g = ctx.createLinearGradient(0, horizon, 0, VH);
    g.addColorStop(0, '#123B5D');
    g.addColorStop(0.5, '#0B1D33');
    g.addColorStop(1, '#07111F');
    ctx.fillStyle = g;
    ctx.fillRect(0, horizon, VW, VH - horizon);
    const layers = this.quality === 'low' ? 2 : 4;
    for (let i = 0; i < layers; i++) {
      const y0 = horizon + 10 + i * i * 16;
      const amp = (2 + i * 2.2) * (rough ? 2.2 : 1);
      const freq = 0.011 * (1 + i * 0.35);
      const speed = 0.7 + i * 0.45;
      const off = camX * 0.06 * (i + 1);
      ctx.beginPath();
      ctx.moveTo(0, VH);
      for (let x = 0; x <= VW + 20; x += 20) {
        const y = y0 + Math.sin(x * freq + t * speed + off * 0.01) * amp + Math.sin(x * freq * 2.3 - t * speed * 0.7) * amp * 0.4;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(VW, VH);
      ctx.closePath();
      ctx.fillStyle = alpha('#0B1D33', 0.35 + i * 0.12);
      ctx.fill();
      ctx.strokeStyle = alpha(C.cyan, 0.05 + i * 0.025);
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  drawLighthouseBeam(ctx, x, y, t, length, intensity) {
    const ang = t * 0.6;
    const spread = 0.16;
    for (const dir of [0, Math.PI]) {
      const a = ang + dir;
      const vis = Math.abs(Math.cos(a)); // foreshortening as it sweeps
      const g = ctx.createRadialGradient(x, y, 0, x, y, length);
      g.addColorStop(0, alpha(C.gold, 0.32 * intensity * vis));
      g.addColorStop(1, alpha(C.gold, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, y);
      const dx = Math.cos(a) > 0 ? 1 : -1;
      ctx.lineTo(x + dx * length, y - length * spread * vis);
      ctx.lineTo(x + dx * length, y + length * spread * vis * 0.6);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawInteriorBackground(ctx, t, camX) {
    this.drawSky(ctx, [[0, '#07111F'], [0.55, '#0B1D33'], [0.75, '#123B5D'], [1, '#07111F']]);
    this.drawStars(ctx, t);
    // Moon and its glitter path
    const mg = ctx.createRadialGradient(1010, 150, 0, 1010, 150, 120);
    mg.addColorStop(0, alpha(C.white, 0.55));
    mg.addColorStop(0.2, alpha(C.white, 0.15));
    mg.addColorStop(1, alpha(C.white, 0));
    ctx.fillStyle = mg;
    ctx.fillRect(880, 30, 260, 260);
    ctx.fillStyle = alpha(C.white, 0.85);
    ctx.beginPath();
    ctx.arc(1010, 150, 18, 0, TAU);
    ctx.fill();
    // Distant lighthouse across the bay
    ctx.fillStyle = '#0a1828';
    ctx.beginPath();
    ctx.moveTo(250, 420);
    ctx.lineTo(262, 330);
    ctx.lineTo(276, 330);
    ctx.lineTo(288, 420);
    ctx.fill();
    ctx.fillStyle = alpha(C.gold, 0.9);
    ctx.fillRect(264, 322, 10, 8);
    this.drawLighthouseBeam(ctx, 269, 326, t * 0.8, 420, 0.6);
    ctx.fillStyle = '#081523';
    ctx.beginPath();
    ctx.moveTo(120, 470);
    ctx.quadraticCurveTo(260, 400, 420, 470);
    ctx.fill();
    this.drawOcean(ctx, t, camX, 440, false);

    // Interior stone wall with arched windows (even-odd cut-outs)
    const arches = [
      { x: 150, w: 250 },
      { x: 515, w: 250 },
      { x: 880, w: 250 },
    ];
    const top = 110;
    const bottom = 470;
    const archPath = () => {
      ctx.beginPath();
      ctx.rect(0, 0, VW, VH);
      for (const a of arches) {
        ctx.moveTo(a.x, bottom);
        ctx.lineTo(a.x, top + a.w / 2);
        ctx.arc(a.x + a.w / 2, top + a.w / 2, a.w / 2, Math.PI, 0);
        ctx.lineTo(a.x + a.w, bottom);
        ctx.closePath();
      }
    };
    const wall = ctx.createLinearGradient(0, 0, 0, VH);
    wall.addColorStop(0, '#0d1c2e');
    wall.addColorStop(1, '#07111F');
    archPath();
    ctx.fillStyle = wall;
    ctx.fill('evenodd');

    ctx.save();
    archPath();
    ctx.clip('evenodd');
    ctx.strokeStyle = alpha(C.gray, 0.05);
    ctx.lineWidth = 1;
    for (let y = 20; y < VH; y += 34) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(VW, y);
      ctx.stroke();
      const off = (y / 34) % 2 ? 0 : 40;
      for (let x = off; x < VW; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 34);
        ctx.stroke();
      }
    }
    // Brass pipework and gauges along the wall
    ctx.strokeStyle = alpha(C.gold, 0.18);
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 70);
    ctx.lineTo(VW, 70);
    ctx.moveTo(470, 70);
    ctx.lineTo(470, 520);
    ctx.moveTo(840, 70);
    ctx.lineTo(840, 520);
    ctx.stroke();
    for (const gx of [470, 840]) {
      ctx.fillStyle = '#0B1D33';
      ctx.strokeStyle = alpha(C.gold, 0.35);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gx, 300, 16, 0, TAU);
      ctx.fill();
      ctx.stroke();
      const na = Math.sin(t * 0.9 + gx) * 0.8 - 0.6;
      ctx.strokeStyle = alpha(C.cyan, 0.7);
      ctx.beginPath();
      ctx.moveTo(gx, 300);
      ctx.lineTo(gx + Math.cos(na) * 11, 300 + Math.sin(na) * 11);
      ctx.stroke();
    }
    ctx.restore();

    // Window frames
    ctx.strokeStyle = alpha(C.gold, 0.22);
    ctx.lineWidth = 3;
    for (const a of arches) {
      ctx.beginPath();
      ctx.moveTo(a.x, bottom);
      ctx.lineTo(a.x, top + a.w / 2);
      ctx.arc(a.x + a.w / 2, top + a.w / 2, a.w / 2, Math.PI, 0);
      ctx.lineTo(a.x + a.w, bottom);
      ctx.moveTo(a.x + a.w / 2, top);
      ctx.lineTo(a.x + a.w / 2, bottom);
      ctx.moveTo(a.x, 330);
      ctx.lineTo(a.x + a.w, 330);
      ctx.stroke();
    }

    // Warm lamp pool from the lens room above
    const lamp = ctx.createRadialGradient(640, 0, 0, 640, 0, 620);
    lamp.addColorStop(0, alpha(C.gold, 0.16));
    lamp.addColorStop(1, alpha(C.gold, 0));
    ctx.fillStyle = lamp;
    ctx.fillRect(0, 0, VW, VH);

    this.drawFloorHaze(ctx, t);
    this.drawMotes(ctx, t);
  }

  drawStormBackground(ctx, t, camX, frameDt) {
    this.drawSky(ctx, [[0, '#050c17'], [0.5, '#07111F'], [0.78, '#0B1D33'], [1, '#07111F']]);
    this.drawStars(ctx, t, 0.3);

    // Great Fresnel lens: concentric prism rings in the chamber behind
    const lx = 640 - camX * 0.12;
    const ly = 300;
    ctx.save();
    for (let r = 30, i = 0; r < 300; r += 22, i++) {
      ctx.strokeStyle = alpha(i % 3 === 0 ? C.gold : C.cyan, 0.05 + (i % 2) * 0.04);
      ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, TAU);
      ctx.stroke();
    }
    const core = ctx.createRadialGradient(lx, ly, 0, lx, ly, 90);
    core.addColorStop(0, alpha(C.gold, 0.35));
    core.addColorStop(1, alpha(C.gold, 0));
    ctx.fillStyle = core;
    ctx.fillRect(lx - 90, ly - 90, 180, 180);
    const lensPower = 0.35 + this.e.level.locks.filter((l) => l.unlocked).length * 0.3;
    this.drawLighthouseBeam(ctx, lx, ly, t * 0.7, 900, lensPower);
    ctx.restore();

    // Storm clouds
    for (const c of this.clouds) {
      if (!this.e.paused) c.x -= c.sp * frameDt * (1 + Math.abs(this.e.level.wind.force) / 300);
      if (c.x + c.w < -200) c.x = VW + 1600 * Math.random();
      const x = ((c.x - camX * 0.08) % (VW + 600) + VW + 600) % (VW + 600) - 300;
      const g = ctx.createRadialGradient(x, c.y, 0, x, c.y, c.w / 2);
      g.addColorStop(0, 'rgba(18,59,93,0.45)');
      g.addColorStop(1, 'rgba(18,59,93,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, c.y, c.w / 2, c.h, 0, 0, TAU);
      ctx.fill();
    }

    // Lightning
    if (!this.e.paused) {
      this.nextLightning -= frameDt;
      if (this.nextLightning <= 0) {
        this.lightning = 1;
        this.nextLightning = 5 + Math.random() * 8;
      }
      this.lightning = Math.max(0, this.lightning - frameDt * 3);
    }

    this.drawOcean(ctx, t, camX, 500, true);

    // Iron girders of the prism chamber (parallax)
    ctx.save();
    ctx.strokeStyle = 'rgba(11,29,51,0.9)';
    ctx.lineWidth = 10;
    const off = -((camX * 0.45) % 420);
    for (let x = off - 420; x < VW + 420; x += 420) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, VH);
      ctx.moveTo(x, 80);
      ctx.lineTo(x + 210, 300);
      ctx.lineTo(x + 420, 80);
      ctx.stroke();
    }
    ctx.restore();

    this.drawFloorHaze(ctx, t);
  }

  drawFloorHaze(ctx, t) {
    if (this.quality === 'low') return;
    for (let i = 0; i < 3; i++) {
      const x = ((t * (12 + i * 6) + i * 400) % (VW + 600)) - 300;
      const g = ctx.createRadialGradient(x, 650, 0, x, 650, 380);
      g.addColorStop(0, alpha(C.gray, 0.07));
      g.addColorStop(1, alpha(C.gray, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - 380, 420, 760, 300);
    }
  }

  drawMotes(ctx, t) {
    if (this.quality === 'low') return;
    for (const m of this.motes) {
      const y = (m.y - t * m.sp + VH * 10) % VH;
      const x = m.x + Math.sin(t * 0.5 + m.ph) * 14;
      ctx.fillStyle = alpha(C.gold, 0.25 + 0.2 * Math.sin(t + m.ph));
      ctx.fillRect(x, y, m.s, m.s);
    }
  }

  // ───────────────────────── world objects ─────────────────────────

  drawStone(ctx, p) {
    const g = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
    g.addColorStop(0, '#1b2e45');
    g.addColorStop(0.25, '#10203a');
    g.addColorStop(1, '#07111F');
    ctx.fillStyle = g;
    roundRect(ctx, p.x, p.y, p.w, p.h, 4);
    ctx.fill();

    ctx.save();
    roundRect(ctx, p.x, p.y, p.w, p.h, 4);
    ctx.clip();
    ctx.strokeStyle = alpha(C.gray, 0.08);
    ctx.lineWidth = 1;
    for (let y = p.y + 24, row = 0; y < p.y + p.h; y += 26, row++) {
      ctx.beginPath();
      ctx.moveTo(p.x, y);
      ctx.lineTo(p.x + p.w, y);
      ctx.stroke();
      for (let x = p.x + (row % 2 ? 28 : 0); x < p.x + p.w; x += 56) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 26);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Lit top edge
    ctx.fillStyle = alpha(C.cyan, 0.35);
    ctx.fillRect(p.x + 2, p.y, p.w - 4, 2);
    ctx.fillStyle = alpha(C.cyan, 0.08);
    ctx.fillRect(p.x + 2, p.y + 2, p.w - 4, 5);
    if (p.h < 40) {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(p.x + 6, p.y + p.h, p.w - 12, 4);
    }
  }

  drawMoving(ctx, m, t) {
    const g = ctx.createLinearGradient(0, m.y, 0, m.y + m.h);
    g.addColorStop(0, '#2a3b52');
    g.addColorStop(1, '#0f1d30');
    ctx.fillStyle = g;
    roundRect(ctx, m.x, m.y, m.w, m.h, 5);
    ctx.fill();
    ctx.strokeStyle = alpha(C.gold, 0.6);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = C.gold;
    for (let x = m.x + 10; x < m.x + m.w - 6; x += 18) {
      ctx.beginPath();
      ctx.arc(x, m.y + m.h / 2, 1.6, 0, TAU);
      ctx.fill();
    }
    const thr = ctx.createRadialGradient(m.x + m.w / 2, m.y + m.h + 6, 0, m.x + m.w / 2, m.y + m.h + 6, 30);
    thr.addColorStop(0, alpha(C.gold, 0.35 + 0.1 * Math.sin(t * 12)));
    thr.addColorStop(1, alpha(C.gold, 0));
    ctx.fillStyle = thr;
    ctx.fillRect(m.x + m.w / 2 - 30, m.y + m.h - 4, 60, 40);
  }

  drawMagnetic(ctx, m, t) {
    let a = m.glow;
    if (m.flicker) a *= 0.55 + 0.45 * (Math.sin(t * 28) > 0 ? 1 : 0);
    // Emitter caps always visible so the player can see where bridges form
    ctx.fillStyle = alpha(C.cyan, 0.5);
    ctx.fillRect(m.x - 3, m.y + 2, 4, m.h - 4);
    ctx.fillRect(m.x + m.w - 1, m.y + 2, 4, m.h - 4);

    if (m.glow < 0.05) {
      ctx.save();
      ctx.setLineDash([8, 7]);
      ctx.lineDashOffset = -t * 20;
      ctx.strokeStyle = alpha(C.cyan, 0.32);
      ctx.lineWidth = 1.5;
      ctx.strokeRect(m.x, m.y, m.w, m.h);
      ctx.restore();
      return;
    }
    ctx.save();
    if (this.quality !== 'low') {
      ctx.shadowColor = C.cyan;
      ctx.shadowBlur = 22 * a;
    }
    const g = ctx.createLinearGradient(m.x, 0, m.x + m.w, 0);
    g.addColorStop(0, alpha(C.cyan, 0.35 + 0.45 * a));
    g.addColorStop(0.5, alpha(C.teal, 0.3 + 0.4 * a));
    g.addColorStop(1, alpha(C.cyan, 0.35 + 0.45 * a));
    ctx.fillStyle = g;
    roundRect(ctx, m.x, m.y, m.w, m.h, 4);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = alpha(C.white, 0.6 * a);
    ctx.lineWidth = 1;
    ctx.strokeRect(m.x + 0.5, m.y + 0.5, m.w - 1, m.h - 1);
    // Moving field stripes
    ctx.save();
    ctx.beginPath();
    ctx.rect(m.x, m.y, m.w, m.h);
    ctx.clip();
    ctx.strokeStyle = alpha(C.white, 0.25 * a);
    ctx.lineWidth = 2;
    const off = (t * 60) % 24;
    for (let x = m.x - 24 + off; x < m.x + m.w + 24; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, m.y + m.h);
      ctx.lineTo(x + 10, m.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawGate(ctx, g, t) {
    const h = g.h * (1 - g.open);
    ctx.fillStyle = '#0b1a2b';
    ctx.fillRect(g.x - 6, g.y - 14, g.w + 12, 14);
    ctx.strokeStyle = alpha(C.gold, 0.5);
    ctx.strokeRect(g.x - 6, g.y - 14, g.w + 12, 14);
    if (h < 2) return;
    ctx.save();
    ctx.fillStyle = 'rgba(11,29,51,0.8)';
    ctx.fillRect(g.x, g.y, g.w, h);
    ctx.strokeStyle = alpha(C.gold, 0.75);
    ctx.lineWidth = 2;
    for (let x = g.x + 4; x < g.x + g.w; x += 9) {
      ctx.beginPath();
      ctx.moveTo(x, g.y);
      ctx.lineTo(x, g.y + h);
      ctx.stroke();
    }
    ctx.strokeStyle = alpha(C.cyan, 0.4 + 0.3 * Math.sin(t * 6));
    for (let y = g.y + 20; y < g.y + h; y += 40) {
      ctx.beginPath();
      ctx.moveTo(g.x, y);
      ctx.lineTo(g.x + g.w, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawSolenoidField(ctx, s, t) {
    if (!s.active) return;
    const node = s.nodePosition(s.activeNode);
    const color = s.activeNode === 0 ? C.cyan : C.teal;
    // Expanding field rings
    for (let i = 0; i < 3; i++) {
      const k = ((t * 0.9 + i / 3) % 1);
      ctx.strokeStyle = alpha(color, 0.35 * (1 - k));
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(node.x, node.y, 14 + k * 90, 0, TAU);
      ctx.stroke();
    }
    // Field lines arcing to each energised platform
    ctx.save();
    ctx.setLineDash([6, 8]);
    ctx.lineDashOffset = -t * 60;
    ctx.strokeStyle = alpha(color, 0.45);
    ctx.lineWidth = 1.5;
    for (const id of s.nodes[s.activeNode]) {
      const m = this.e.level.magnetic.find((p) => p.id === id);
      if (!m) continue;
      const tx = m.x + m.w / 2;
      const ty = m.y + m.h / 2;
      ctx.beginPath();
      ctx.moveTo(node.x, node.y);
      ctx.quadraticCurveTo((node.x + tx) / 2, Math.min(node.y, ty) - 80, tx, ty);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawSolenoid(ctx, s, t) {
    const { x, y } = s;
    // Pedestal
    ctx.fillStyle = '#0f2236';
    roundRect(ctx, x - 52, y - 26, 104, 26, 4);
    ctx.fill();
    ctx.strokeStyle = alpha(C.cyan, 0.3);
    ctx.lineWidth = 1;
    ctx.stroke();
    // Discharge timer bar
    ctx.fillStyle = 'rgba(7,17,31,0.9)';
    ctx.fillRect(x - 40, y - 16, 80, 6);
    if (s.active) {
      ctx.fillStyle = s.timer < 1.3 ? C.coral : s.activeNode === 0 ? C.cyan : C.teal;
      ctx.fillRect(x - 40, y - 16, 80 * s.remaining, 6);
    }
    // Supports
    ctx.fillStyle = '#18304a';
    ctx.fillRect(x - 48, y - 58, 6, 32);
    ctx.fillRect(x + 42, y - 58, 6, 32);
    // Coil windings
    const cy = s.centerY;
    ctx.fillStyle = '#0b1d33';
    roundRect(ctx, x - 34, cy - 14, 68, 28, 6);
    ctx.fill();
    for (let i = 0; i < 13; i++) {
      const wx = x - 31 + i * 5;
      ctx.fillStyle = i % 2 ? '#b98a46' : C.gold;
      ctx.globalAlpha = s.active ? 0.95 : 0.6;
      ctx.fillRect(wx, cy - 12, 3, 24);
    }
    ctx.globalAlpha = 1;
    // Plunger rod
    const px = x + s.plunger * 22;
    ctx.fillStyle = '#d7e3ee';
    roundRect(ctx, px - 17, cy - 4, 34, 8, 3);
    ctx.fill();
    ctx.fillStyle = s.active ? C.cyan : C.gray;
    ctx.fillRect(px + (s.plunger < 0 ? -19 : 15), cy - 4, 4, 8);
    // Nodes
    for (let i = 0; i < 2; i++) {
      const n = s.nodePosition(i);
      const on = s.activeNode === i;
      const col = i === 0 ? C.cyan : C.teal;
      if (on) {
        const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, 34);
        g.addColorStop(0, alpha(col, 0.6));
        g.addColorStop(1, alpha(col, 0));
        ctx.fillStyle = g;
        ctx.fillRect(n.x - 34, n.y - 34, 68, 68);
      }
      ctx.fillStyle = on ? col : '#0B1D33';
      ctx.strokeStyle = alpha(col, on ? 1 : 0.55);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 11, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = on ? C.navy : alpha(col, 0.8);
      ctx.font = '600 11px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), n.x, n.y + 0.5);
    }
    if (s.pulseFlash > 0) {
      ctx.fillStyle = alpha(C.white, s.pulseFlash * 0.4);
      ctx.beginPath();
      ctx.arc(x, cy, 50 * (1.4 - s.pulseFlash * 0.4), 0, TAU);
      ctx.fill();
    }
  }

  drawPinLock(ctx, l, t) {
    const { x, y } = l;
    // Pedestal
    ctx.fillStyle = '#10223a';
    ctx.beginPath();
    ctx.moveTo(x - 26, y);
    ctx.lineTo(x - 16, y - 46);
    ctx.lineTo(x + 16, y - 46);
    ctx.lineTo(x + 26, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = alpha(l.unlocked ? C.teal : C.gold, 0.5);
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const c = l.ringCenter;
    let shakeX = 0;
    if (l.feedback?.type === 'miss') shakeX = Math.sin(t * 60) * 4 * l.feedback.time;
    const cx = c.x + shakeX;
    const cy = c.y;
    const R = 34 + l.zoom * 12;

    // Stem
    ctx.strokeStyle = alpha(C.gray, 0.4);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y - 46);
    ctx.lineTo(x, cy + R);
    ctx.stroke();

    // Backplate
    ctx.fillStyle = 'rgba(7,17,31,0.85)';
    ctx.beginPath();
    ctx.arc(cx, cy, R + 10, 0, TAU);
    ctx.fill();

    if (l.unlocked) {
      const k = Math.min(1, l.unlockTime * 2);
      ctx.strokeStyle = C.teal;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU + t * 0.4;
        ctx.strokeStyle = alpha(C.teal, 0.35 * k);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (R + 14), cy + Math.sin(a) * (R + 14));
        ctx.lineTo(cx + Math.cos(a) * (R + 26 * k + 14), cy + Math.sin(a) * (R + 26 * k + 14));
        ctx.stroke();
      }
    } else {
      // Track
      ctx.strokeStyle = alpha(C.gray, 0.25);
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.stroke();
      // Target zone
      ctx.save();
      if (this.quality !== 'low') {
        ctx.shadowColor = C.gold;
        ctx.shadowBlur = 14;
      }
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(cx, cy, R, l.target - l.window - Math.PI / 2, l.target + l.window - Math.PI / 2);
      ctx.stroke();
      ctx.restore();
      // Marker trail and dot
      ctx.strokeStyle = alpha(C.cyan, 0.4);
      ctx.lineWidth = 4;
      ctx.beginPath();
      const a0 = l.angle - Math.PI / 2;
      ctx.arc(cx, cy, R, l.dir > 0 ? a0 - 0.5 : a0, l.dir > 0 ? a0 : a0 + 0.5);
      ctx.stroke();
      const mx = cx + Math.sin(l.angle) * R;
      const my = cy - Math.cos(l.angle) * R;
      ctx.fillStyle = C.white;
      ctx.beginPath();
      ctx.arc(mx, my, 6, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = C.cyan;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    if (l.feedback) {
      const col = l.feedback.type === 'hit' ? C.teal : C.coral;
      ctx.strokeStyle = alpha(col, l.feedback.time * 1.6);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, R + 6, 0, TAU);
      ctx.stroke();
    }

    // Padlock body in the centre
    const lift = l.unlocked ? Math.min(1, l.unlockTime * 2) * 7 : 0;
    ctx.strokeStyle = l.unlocked ? C.teal : C.gold;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy - 4 - lift, 7, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = l.unlocked ? C.teal : C.gold;
    roundRect(ctx, cx - 10, cy - 4, 20, 15, 3);
    ctx.fill();

    // Pins (sequence progress)
    const gap = 12;
    const sx = x - ((l.steps - 1) * gap) / 2;
    for (let i = 0; i < l.steps; i++) {
      const done = l.unlocked || i < l.progress;
      ctx.fillStyle = done ? C.teal : 'rgba(145,168,190,0.25)';
      ctx.beginPath();
      ctx.arc(sx + i * gap, y - 30, 4, 0, TAU);
      ctx.fill();
    }
  }

  drawCheckpoint(ctx, c, t) {
    ctx.fillStyle = '#18304a';
    ctx.fillRect(c.x - 2, c.y - 48, 4, 48);
    ctx.fillStyle = '#0B1D33';
    ctx.strokeStyle = alpha(c.active ? C.gold : C.gray, 0.7);
    ctx.lineWidth = 1.5;
    roundRect(ctx, c.x - 8, c.y - 64, 16, 18, 3);
    ctx.fill();
    ctx.stroke();
    if (c.active) {
      const f = 0.8 + 0.2 * Math.sin(t * 9 + c.x);
      const g = ctx.createRadialGradient(c.x, c.y - 55, 0, c.x, c.y - 55, 46);
      g.addColorStop(0, alpha(C.gold, 0.55 * f));
      g.addColorStop(1, alpha(C.gold, 0));
      ctx.fillStyle = g;
      ctx.fillRect(c.x - 46, c.y - 101, 92, 92);
      ctx.fillStyle = C.gold;
      ctx.beginPath();
      ctx.ellipse(c.x, c.y - 55, 3.5, 5 * f, 0, 0, TAU);
      ctx.fill();
    } else {
      ctx.fillStyle = alpha(C.gray, 0.5);
      ctx.beginPath();
      ctx.arc(c.x, c.y - 55, 3, 0, TAU);
      ctx.fill();
    }
  }

  drawExit(ctx, ex, t) {
    const { x, y } = ex;
    const camX = this.e.camera.x;
    if (x < camX - 500 || x > camX + VW + 500) return;
    const glow = ex.glow;
    if (glow > 0.02) {
      this.drawLighthouseBeam(ctx, x, y - 104, t * 1.4, 520 + this.e.completeGlow * 600, glow * (1 + this.e.completeGlow));
      const g = ctx.createRadialGradient(x, y - 104, 0, x, y - 104, 120);
      g.addColorStop(0, alpha(C.gold, 0.6 * glow));
      g.addColorStop(1, alpha(C.gold, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - 120, y - 224, 240, 240);
    }
    // Tower
    ctx.fillStyle = '#10223a';
    ctx.beginPath();
    ctx.moveTo(x - 22, y);
    ctx.lineTo(x - 14, y - 84);
    ctx.lineTo(x + 14, y - 84);
    ctx.lineTo(x + 22, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = alpha(C.gold, 0.45);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = alpha(C.gold, 0.25);
    ctx.fillRect(x - 18, y - 40, 36, 4);
    // Lamp room
    ctx.fillStyle = glow > 0.1 ? alpha(C.gold, 0.4 + glow * 0.6) : '#1d2f45';
    roundRect(ctx, x - 13, y - 118, 26, 30, 5);
    ctx.fill();
    ctx.strokeStyle = alpha(C.gold, 0.8);
    ctx.stroke();
    ctx.fillStyle = '#10223a';
    ctx.beginPath();
    ctx.moveTo(x - 17, y - 118);
    ctx.lineTo(x, y - 134);
    ctx.lineTo(x + 17, y - 118);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (glow < 0.1) {
      ctx.fillStyle = alpha(C.coral, 0.6 + 0.4 * Math.sin(t * 3));
      ctx.beginPath();
      ctx.arc(x, y - 103, 3, 0, TAU);
      ctx.fill();
    }
  }

  drawToken(ctx, tok, t) {
    const spin = Math.cos(t * 3 + tok.phase);
    const g = ctx.createRadialGradient(tok.x, tok.y, 0, tok.x, tok.y, 20);
    g.addColorStop(0, alpha(C.teal, 0.45));
    g.addColorStop(1, alpha(C.teal, 0));
    ctx.fillStyle = g;
    ctx.fillRect(tok.x - 20, tok.y - 20, 40, 40);
    ctx.save();
    ctx.translate(tok.x, tok.y);
    ctx.scale(Math.max(0.15, Math.abs(spin)), 1);
    ctx.fillStyle = spin > 0 ? C.teal : '#2bb894';
    ctx.strokeStyle = C.white;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(7, 0);
    ctx.lineTo(0, 9);
    ctx.lineTo(-7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawPlayer(ctx, p, t) {
    const e = this.e;
    if (e.grace > 0 && Math.floor(t * 14) % 2 === 0) return;
    const cx = p.x + p.w / 2;
    const foot = p.y + p.h;
    const sy = p.squash;
    const sxs = 1 / Math.sqrt(sy);
    ctx.save();
    ctx.translate(cx, foot);
    ctx.scale(sxs * p.facing, sy);

    // Lantern glow
    const lg = ctx.createRadialGradient(14, -18, 0, 14, -18, 70);
    lg.addColorStop(0, alpha(C.gold, 0.28));
    lg.addColorStop(1, alpha(C.gold, 0));
    ctx.fillStyle = lg;
    ctx.fillRect(-56, -88, 140, 140);

    // Legs
    const swing = p.onGround ? Math.sin(p.walkCycle * 2) * 6 : 3;
    ctx.fillStyle = '#0B1D33';
    ctx.fillRect(-7 + swing * 0.5, -12, 5, 12);
    ctx.fillRect(2 - swing * 0.5, -12, 5, 12);
    // Coat
    ctx.fillStyle = C.ocean;
    roundRect(ctx, -11, -30, 22, 20, 5);
    ctx.fill();
    ctx.strokeStyle = alpha(C.gold, 0.8);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-11, -14);
    ctx.lineTo(11, -14);
    ctx.stroke();
    // Head with visor
    ctx.fillStyle = '#1a3350';
    ctx.beginPath();
    ctx.arc(0, -34, 8, 0, TAU);
    ctx.fill();
    ctx.fillStyle = C.cyan;
    roundRect(ctx, 1, -37, 8, 4, 2);
    ctx.fill();
    // Cap brim
    ctx.fillStyle = '#0B1D33';
    ctx.fillRect(-9, -42, 18, 4);
    // Arm and lantern
    ctx.strokeStyle = '#0B1D33';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(6, -26);
    ctx.lineTo(13, -18);
    ctx.stroke();
    ctx.fillStyle = C.gold;
    roundRect(ctx, 10, -18, 7, 9, 2);
    ctx.fill();
    ctx.restore();

    if (e.fogExposure > 0.05) {
      ctx.strokeStyle = alpha(C.coral, Math.min(1, e.fogExposure));
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, p.y + p.h / 2, 26, -Math.PI / 2, -Math.PI / 2 + TAU * e.fogExposure);
      ctx.stroke();
    }
  }

  drawBadge(ctx, x, y, label, t) {
    const pulse = 0.85 + 0.15 * Math.sin(t * 5);
    ctx.font = '600 12px "Space Grotesk", sans-serif';
    const w = Math.max(24, ctx.measureText(label).width + 16);
    ctx.fillStyle = 'rgba(7,17,31,0.85)';
    roundRect(ctx, x - w / 2, y - 12, w, 24, 12);
    ctx.fill();
    ctx.strokeStyle = alpha(C.cyan, pulse);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = C.white;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 1);
  }

  drawPrompts(ctx, t) {
    const e = this.e;
    if (e.state !== 'playing') return;
    const touch = e.isTouch;
    if (e.engagedLock) {
      const c = e.engagedLock.ringCenter;
      this.drawBadge(ctx, c.x, c.y - 74, touch ? 'Pulse' : 'F', t);
      return;
    }
    const lock = e.nearestLock();
    if (lock) {
      this.drawBadge(ctx, lock.x, lock.ringCenter.y - 62, touch ? 'Interact' : 'E', t);
      return;
    }
    const sol = e.nearestSolenoid();
    if (sol) this.drawBadge(ctx, sol.x, sol.y - 98, touch ? 'Pulse' : 'F', t);
  }

  drawFogBand(ctx, b, t) {
    ctx.save();
    const g = ctx.createLinearGradient(b.x, 0, b.x + b.w, 0);
    g.addColorStop(0, alpha(C.gray, 0.08));
    g.addColorStop(0.5, alpha(C.white, 0.22));
    g.addColorStop(1, alpha(C.gray, 0.08));
    ctx.fillStyle = g;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.beginPath();
    ctx.rect(b.x, b.y, b.w, b.h);
    ctx.clip();
    if (this.quality !== 'low') {
      for (let i = 0; i < 6; i++) {
        const yy = b.y + ((t * 26 + i * (b.h / 6)) % b.h);
        const xx = b.x + b.w / 2 + Math.sin(t * 1.3 + i) * b.w * 0.3;
        const r = 26 + (i % 3) * 8;
        const cg = ctx.createRadialGradient(xx, yy, 0, xx, yy, r);
        cg.addColorStop(0, alpha(C.white, 0.14));
        cg.addColorStop(1, alpha(C.white, 0));
        ctx.fillStyle = cg;
        ctx.fillRect(xx - r, yy - r, r * 2, r * 2);
      }
    }
    // Prismatic refraction lines
    ctx.strokeStyle = alpha(C.cyan, 0.25);
    ctx.lineWidth = 1;
    for (let y = b.y + ((t * 40) % 18); y < b.y + b.h; y += 18) {
      ctx.beginPath();
      ctx.moveTo(b.x, y);
      ctx.lineTo(b.x + b.w, y - 8);
      ctx.stroke();
    }
    ctx.restore();
    // Clear hazard boundaries
    ctx.save();
    ctx.setLineDash([10, 6]);
    ctx.lineDashOffset = -t * 30;
    ctx.strokeStyle = alpha(C.coral, 0.75);
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.restore();
  }

  // ───────────────────────── screen-space effects ─────────────────────────

  drawWind(ctx, t, frameDt) {
    const w = this.e.level.wind;
    if (!w.enabled) return;
    const intensity = w.intensity;
    if (w.state === 'warning') {
      // Chevrons flash on the upwind edge
      const blink = Math.sin(t * 14) > 0 ? 1 : 0.35;
      const xEdge = w.dir > 0 ? 40 : VW - 40;
      ctx.save();
      ctx.strokeStyle = alpha(C.gold, 0.85 * blink);
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        const cx = xEdge + w.dir * i * 22;
        ctx.beginPath();
        ctx.moveTo(cx - w.dir * 8, 330);
        ctx.lineTo(cx + w.dir * 8, 360);
        ctx.lineTo(cx - w.dir * 8, 390);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (intensity < 0.05) return;
    ctx.save();
    ctx.strokeStyle = alpha(C.white, 0.22 * intensity);
    ctx.lineWidth = 1.5;
    for (const s of this.streaks) {
      if (!this.e.paused) s.x += w.force * s.sp * frameDt * 1.6;
      if (s.x > VW + 100) { s.x = -100; s.y = Math.random() * VH; }
      if (s.x < -100) { s.x = VW + 100; s.y = Math.random() * VH; }
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - Math.sign(w.force) * s.l * intensity, s.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawRain(ctx, frameDt) {
    const slant = this.e.level.wind.force * 0.03;
    ctx.save();
    ctx.strokeStyle = alpha(C.gray, 0.22);
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const r of this.rain) {
      if (!this.e.paused) {
        r.y += r.sp * frameDt;
        r.x += slant * r.sp * frameDt * 0.05;
      }
      if (r.y > VH) { r.y = -20; r.x = Math.random() * VW; }
      if (r.x > VW) r.x -= VW;
      if (r.x < 0) r.x += VW;
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - slant, r.y - r.l);
    }
    ctx.stroke();
    ctx.restore();
  }

  drawOverlays(ctx, t) {
    const e = this.e;
    const v = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VH * 0.95);
    v.addColorStop(0, 'rgba(7,17,31,0)');
    v.addColorStop(1, 'rgba(7,17,31,0.6)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, VW, VH);

    if (e.fogExposure > 0.02) {
      const f = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.25, VW / 2, VH / 2, VH * 0.8);
      f.addColorStop(0, 'rgba(255,101,122,0)');
      f.addColorStop(1, alpha(C.coral, 0.45 * Math.min(1, e.fogExposure)));
      ctx.fillStyle = f;
      ctx.fillRect(0, 0, VW, VH);
    }
    if (this.lightning > 0) {
      ctx.fillStyle = alpha(C.white, this.lightning * 0.18);
      ctx.fillRect(0, 0, VW, VH);
    }
    if (e.completeGlow > 0) {
      ctx.fillStyle = alpha('#FFE8B8', e.completeGlow * 0.55);
      ctx.fillRect(0, 0, VW, VH);
    }
    if (e.state === 'dying') {
      ctx.fillStyle = alpha(C.navy, 0.35 * (1 - e.stateTimer));
      ctx.fillRect(0, 0, VW, VH);
    }
  }
}
