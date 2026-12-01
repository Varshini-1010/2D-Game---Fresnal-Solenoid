import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../hooks/useMedia.js';

const TAU = Math.PI * 2;
const rgba = (r, g, b, a) => `rgba(${r},${g},${b},${a})`;

/**
 * Animated nighttime lighthouse scene for the home hero and the final
 * victory screen. mode="victory" brightens the beam and lights the sea.
 */
export default function HeroLighthouse({ mode = 'hero', className = 'hero__canvas' }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    let w = 0;
    let h = 0;
    let raf = 0;
    let visible = true;
    let t = mode === 'victory' ? 0 : 3;
    let last = performance.now();
    const rand = (() => {
      let s = 42;
      return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    })();
    const stars = Array.from({ length: 160 }, () => ({ x: rand(), y: rand() * 0.62, s: rand() * 1.4 + 0.3, p: rand() * TAU }));
    const motes = Array.from({ length: 50 }, () => ({ x: rand(), y: rand(), s: rand() * 1.8 + 0.5, v: rand() * 0.012 + 0.004, p: rand() * TAU }));
    const fogs = Array.from({ length: 6 }, (_, i) => ({ x: rand(), y: 0.66 + rand() * 0.12, r: 0.25 + rand() * 0.2, v: 0.004 + rand() * 0.006, i }));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = () => {
      const narrow = w < 860;
      const horizon = h * (narrow ? 0.74 : 0.7);
      const lx = narrow ? w * 0.72 : w * 0.74;
      const towerH = Math.min(h * (narrow ? 0.34 : 0.46), 440);
      const baseY = horizon + h * 0.02;
      const lampY = baseY - towerH - 18;
      const victory = mode === 'victory';

      // Sky
      const sky = ctx.createLinearGradient(0, 0, 0, horizon);
      sky.addColorStop(0, '#050d18');
      sky.addColorStop(0.6, '#0B1D33');
      sky.addColorStop(1, victory ? '#2a4a68' : '#123B5D');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      for (const s of stars) {
        ctx.fillStyle = rgba(244, 248, 252, 0.25 + 0.35 * Math.sin(t * 1.3 + s.p) ** 2);
        ctx.fillRect(s.x * w, s.y * horizon, s.s, s.s);
      }
      // Moon
      const mx = w * (narrow ? 0.88 : 0.42);
      const my = narrow ? Math.max(110, h * 0.13) : h * 0.18;
      const mg = ctx.createRadialGradient(mx, my, 0, mx, my, 140);
      mg.addColorStop(0, rgba(244, 248, 252, 0.35));
      mg.addColorStop(1, rgba(244, 248, 252, 0));
      ctx.fillStyle = mg;
      ctx.fillRect(mx - 140, my - 140, 280, 280);
      ctx.fillStyle = rgba(244, 248, 252, 0.9);
      ctx.beginPath();
      ctx.arc(mx, my, 16, 0, TAU);
      ctx.fill();

      // Rotating beam: two opposite cones, foreshortened as they sweep
      const ang = t * (victory ? 0.35 : 0.55);
      const reach = Math.max(w, h) * 1.25;
      for (const off of [0, Math.PI]) {
        const a = ang + off;
        const c = Math.cos(a);
        const side = c >= 0 ? 1 : -1;
        const vis = Math.abs(c);
        const spread = 0.06 + 0.1 * (1 - vis);
        const power = (victory ? 0.5 : 0.28) * (0.35 + 0.65 * vis);
        const ex = lx + side * reach;
        const g = ctx.createLinearGradient(lx, lampY, ex, lampY);
        g.addColorStop(0, rgba(255, 198, 109, power));
        g.addColorStop(0.5, rgba(255, 198, 109, power * 0.35));
        g.addColorStop(1, rgba(255, 198, 109, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(lx, lampY - 4);
        ctx.lineTo(ex, lampY - reach * spread - Math.sin(a) * 40);
        ctx.lineTo(ex, lampY + reach * spread * 0.55 - Math.sin(a) * 40);
        ctx.lineTo(lx, lampY + 4);
        ctx.closePath();
        ctx.fill();
      }

      // Ocean
      const sea = ctx.createLinearGradient(0, horizon, 0, h);
      sea.addColorStop(0, '#123B5D');
      sea.addColorStop(0.4, '#0B1D33');
      sea.addColorStop(1, '#07111F');
      ctx.fillStyle = sea;
      ctx.fillRect(0, horizon, w, h - horizon);
      // Moon glitter
      for (let i = 0; i < 18; i++) {
        const yy = horizon + 6 + i * i * 1.2;
        if (yy > h) break;
        const ww = 6 + i * 3 + Math.sin(t * 2 + i) * 4;
        ctx.fillStyle = rgba(244, 248, 252, 0.18 - i * 0.008);
        ctx.fillRect(mx - ww / 2 + Math.sin(t * 1.5 + i * 1.7) * 6, yy, ww, 1.5);
      }
      // Victory: the beam lights a path across the sea
      if (victory) {
        const sweep = Math.cos(ang);
        const bx = lx + sweep * w * 0.6;
        const lg = ctx.createRadialGradient(bx, horizon + (h - horizon) * 0.35, 0, bx, horizon + (h - horizon) * 0.35, w * 0.4);
        lg.addColorStop(0, rgba(255, 220, 160, 0.4 * Math.abs(sweep)));
        lg.addColorStop(1, rgba(255, 198, 109, 0));
        ctx.fillStyle = lg;
        ctx.fillRect(0, horizon, w, h - horizon);
      }
      for (let i = 0; i < 5; i++) {
        const y0 = horizon + 8 + i * i * 14;
        const amp = 2 + i * 2.5;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w + 24; x += 24) {
          ctx.lineTo(x, y0 + Math.sin(x * 0.01 * (1 + i * 0.3) + t * (0.6 + i * 0.35)) * amp + Math.sin(x * 0.027 - t * 0.9) * amp * 0.35);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fillStyle = rgba(7, 17, 31, 0.28 + i * 0.1);
        ctx.fill();
        ctx.strokeStyle = rgba(53, 224, 242, 0.05 + i * 0.02);
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Cliff
      ctx.fillStyle = '#06101c';
      ctx.beginPath();
      ctx.moveTo(lx - towerH * 0.7, h);
      ctx.lineTo(lx - towerH * 0.5, baseY + 18);
      ctx.quadraticCurveTo(lx - towerH * 0.2, baseY - 6, lx, baseY - 4);
      ctx.quadraticCurveTo(lx + towerH * 0.35, baseY - 2, lx + towerH * 0.55, baseY + 30);
      ctx.lineTo(lx + towerH * 0.9, h);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(53,224,242,0.12)';
      ctx.stroke();

      // Tower
      const tb = towerH * 0.16;
      const tt = towerH * 0.1;
      const tg = ctx.createLinearGradient(lx - tb, 0, lx + tb, 0);
      tg.addColorStop(0, '#0d223a');
      tg.addColorStop(0.45, '#1b3d5e');
      tg.addColorStop(1, '#08162a');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(lx - tb, baseY);
      ctx.lineTo(lx - tt, baseY - towerH);
      ctx.lineTo(lx + tt, baseY - towerH);
      ctx.lineTo(lx + tb, baseY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(53,224,242,0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
      for (const k of [0.25, 0.55]) {
        const y = baseY - towerH * k;
        const half = tb - (tb - tt) * k;
        ctx.fillStyle = 'rgba(255,198,109,0.55)';
        ctx.fillRect(lx - half, y, half * 2, 3);
        ctx.fillStyle = 'rgba(255,198,109,0.7)';
        ctx.fillRect(lx - 3, y - towerH * 0.1, 6, 10);
      }
      // Gallery and lantern room
      ctx.fillStyle = '#0a1a2c';
      ctx.fillRect(lx - tt * 1.5, baseY - towerH - 4, tt * 3, 5);
      const lw = tt * 1.25;
      const lh = towerH * 0.085 + 12;
      const glowPower = victory ? 1 : 0.75 + 0.25 * Math.abs(Math.cos(ang));
      const lamp = ctx.createRadialGradient(lx, lampY, 0, lx, lampY, 90 + (victory ? 60 : 0));
      lamp.addColorStop(0, rgba(255, 230, 180, 0.95 * glowPower));
      lamp.addColorStop(0.25, rgba(255, 198, 109, 0.45 * glowPower));
      lamp.addColorStop(1, rgba(255, 198, 109, 0));
      ctx.fillStyle = lamp;
      ctx.fillRect(lx - 150, lampY - 150, 300, 300);
      ctx.fillStyle = rgba(255, 214, 150, 0.85);
      ctx.fillRect(lx - lw, lampY - lh / 2, lw * 2, lh);
      // Fresnel lens rings
      ctx.strokeStyle = 'rgba(7,17,31,0.55)';
      ctx.lineWidth = 1;
      for (let r = 3; r < lh / 2; r += 3) {
        ctx.beginPath();
        ctx.ellipse(lx, lampY, r * 0.8, r, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(53,224,242,0.6)';
      ctx.strokeRect(lx - lw, lampY - lh / 2, lw * 2, lh);
      ctx.fillStyle = '#0a1a2c';
      ctx.beginPath();
      ctx.moveTo(lx - lw - 4, lampY - lh / 2);
      ctx.lineTo(lx, lampY - lh / 2 - towerH * 0.07 - 6);
      ctx.lineTo(lx + lw + 4, lampY - lh / 2);
      ctx.closePath();
      ctx.fill();

      // Fog drifting at the waterline
      for (const f of fogs) {
        const fx = ((f.x + t * f.v) % 1.4) - 0.2;
        const g = ctx.createRadialGradient(fx * w, f.y * h, 0, fx * w, f.y * h, f.r * w);
        g.addColorStop(0, rgba(145, 168, 190, 0.08));
        g.addColorStop(1, rgba(145, 168, 190, 0));
        ctx.fillStyle = g;
        ctx.fillRect(fx * w - f.r * w, f.y * h - f.r * w, f.r * w * 2, f.r * w * 2);
      }
      // Floating particles
      for (const m of motes) {
        const y = ((m.y - t * m.v) % 1 + 1) % 1;
        const x = m.x + Math.sin(t * 0.4 + m.p) * 0.01;
        ctx.fillStyle = victory ? rgba(255, 198, 109, 0.5) : rgba(53, 224, 242, 0.25 + 0.25 * Math.sin(t + m.p));
        ctx.beginPath();
        ctx.arc(x * w, y * h, m.s, 0, TAU);
        ctx.fill();
      }
      // Victory: opening light burst
      if (victory && t < 2.5) {
        ctx.fillStyle = rgba(255, 240, 210, Math.max(0, 0.75 - t * 0.32));
        ctx.fillRect(0, 0, w, h);
      }
      // Readability scrim on the copy side
      const scrim = ctx.createLinearGradient(0, 0, w * 0.7, 0);
      scrim.addColorStop(0, 'rgba(7,17,31,0.75)');
      scrim.addColorStop(1, 'rgba(7,17,31,0)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, w, h);
      const bottom = ctx.createLinearGradient(0, h * 0.82, 0, h);
      bottom.addColorStop(0, 'rgba(7,17,31,0)');
      bottom.addColorStop(1, 'rgba(7,17,31,1)');
      ctx.fillStyle = bottom;
      ctx.fillRect(0, h * 0.82, w, h * 0.18);
    };

    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible) return;
      t += dt * (reduced ? 0.2 : 1);
      draw();
    };

    resize();
    draw();
    const ro = new ResizeObserver(() => {
      resize();
      draw();
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    io.observe(canvas);
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [mode, reduced]);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
