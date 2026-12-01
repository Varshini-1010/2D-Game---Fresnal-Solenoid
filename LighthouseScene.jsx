import { useEffect, useRef } from 'react';
import { settingsStore } from '../hooks/useSettings.js';

// Hero illustration: a night coast with a lighthouse whose beam rotates, painted on canvas.
export default function LighthouseScene({ className = '', variant = 'hero' }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, w = 0, h = 0;
    const TAU = Math.PI * 2;
    const rand = (() => { let s = 42; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
    const stars = Array.from({ length: 120 }, () => ({ x: rand(), y: rand() * 0.6, r: rand() * 1.3 + 0.3, p: rand() * TAU }));
    const motes = Array.from({ length: 44 }, () => ({ x: rand(), y: rand(), s: rand() * 0.02 + 0.006, r: rand() * 1.8 + 0.6, p: rand() * TAU, gold: rand() > 0.6 }));
    const fogs = Array.from({ length: 6 }, () => ({ x: rand(), y: 0.6 + rand() * 0.16, w: 0.35 + rand() * 0.4, s: 0.004 + rand() * 0.008 }));

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const draw = (ts) => {
      const t = reduce ? 4 : ts / 1000;
      const particlesOn = settingsStore.get().particles;
      const horizon = h * 0.66;
      const lx = w * (variant === 'hero' ? 0.6 : 0.5);
      const towerH = h * 0.42;
      const baseY = h * 0.74;
      const ly = baseY - towerH - towerH * 0.1;

      const sky = ctx.createLinearGradient(0, 0, 0, horizon);
      sky.addColorStop(0, '#030914'); sky.addColorStop(0.6, '#0B1D33'); sky.addColorStop(1, '#123B5D');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#F4F8FC';
      for (const s of stars) {
        ctx.globalAlpha = 0.25 + 0.75 * Math.abs(Math.sin(t * 0.7 + s.p));
        ctx.fillRect(s.x * w, s.y * h, s.r, s.r);
      }
      ctx.globalAlpha = 1;

      const mg = ctx.createRadialGradient(w * 0.18, h * 0.17, 0, w * 0.18, h * 0.17, h * 0.12);
      mg.addColorStop(0, 'rgba(244,248,252,0.95)'); mg.addColorStop(0.28, 'rgba(244,248,252,0.9)');
      mg.addColorStop(0.32, 'rgba(244,248,252,0.18)'); mg.addColorStop(1, 'rgba(244,248,252,0)');
      ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(w * 0.18, h * 0.17, h * 0.12, 0, TAU); ctx.fill();

      // Sea
      const sea = ctx.createLinearGradient(0, horizon, 0, h);
      sea.addColorStop(0, '#123B5D'); sea.addColorStop(1, '#050d18');
      ctx.fillStyle = sea; ctx.fillRect(0, horizon, w, h - horizon);

      // Beam: rotation is faked in 2D by sweeping direction with cos().
      const a = t * 0.55;
      const dir = Math.cos(a);
      const facing = Math.sin(a);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const len = w * 1.25 * Math.abs(dir) + w * 0.05;
      const spread = h * 0.16 * (0.6 + 0.4 * Math.abs(dir));
      const bg = ctx.createLinearGradient(lx, ly, lx + dir * len, ly);
      bg.addColorStop(0, `rgba(255,214,150,${0.55 * Math.abs(dir) + 0.1})`);
      bg.addColorStop(1, 'rgba(255,198,109,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(lx, ly - 3); ctx.lineTo(lx + dir * len, ly - spread); ctx.lineTo(lx + dir * len, ly + spread); ctx.lineTo(lx, ly + 3);
      ctx.closePath(); ctx.fill();
      const flash = Math.max(0, facing) ** 6;
      const fg = ctx.createRadialGradient(lx, ly, 0, lx, ly, h * (0.12 + 0.3 * flash));
      fg.addColorStop(0, `rgba(255,226,170,${0.6 + 0.4 * flash})`); fg.addColorStop(1, 'rgba(255,198,109,0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(lx, ly, h * (0.12 + 0.3 * flash), 0, TAU); ctx.fill();
      // Reflection on the sea
      ctx.fillStyle = `rgba(255,198,109,${0.08 + 0.12 * flash})`;
      for (let i = 0; i < 14; i++) {
        const yy = horizon + (i / 14) * (h - horizon) * 0.9 + 4;
        const ww = (8 + i * 6) * (1 + Math.sin(t * 2 + i) * 0.2);
        ctx.fillRect(lx - ww / 2 + Math.sin(t * 1.5 + i * 1.7) * 6, yy, ww, 1.5);
      }
      ctx.restore();

      // Waves
      for (let k = 0; k < 4; k++) {
        const y0 = horizon + 10 + k * k * 16;
        ctx.beginPath();
        for (let x = 0; x <= w + 10; x += 10) {
          const y = y0 + Math.sin(x * 0.012 + t * (0.7 + k * 0.25) + k) * (2 + k * 1.5);
          if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.strokeStyle = `rgba(53,224,242,${0.1 + k * 0.05})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Cliff
      ctx.fillStyle = '#050c16';
      ctx.beginPath();
      ctx.moveTo(lx - w * 0.28, h);
      ctx.lineTo(lx - w * 0.22, baseY + h * 0.06);
      ctx.lineTo(lx - w * 0.12, baseY + h * 0.01);
      ctx.lineTo(lx + w * 0.08, baseY - h * 0.005);
      ctx.lineTo(lx + w * 0.2, baseY + h * 0.04);
      ctx.lineTo(lx + w * 0.34, baseY + h * 0.12);
      ctx.lineTo(lx + w * 0.42, h);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(53,224,242,0.18)';
      ctx.stroke();

      // Tower with alternating bands
      const bw = towerH * 0.24, tw = towerH * 0.15;
      const ty = baseY - towerH;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(lx - bw / 2, baseY); ctx.lineTo(lx - tw / 2, ty); ctx.lineTo(lx + tw / 2, ty); ctx.lineTo(lx + bw / 2, baseY);
      ctx.closePath(); ctx.clip();
      const tg = ctx.createLinearGradient(lx - bw / 2, 0, lx + bw / 2, 0);
      tg.addColorStop(0, '#9fb3c6'); tg.addColorStop(0.45, '#F4F8FC'); tg.addColorStop(1, '#5d7389');
      ctx.fillStyle = tg; ctx.fillRect(lx - bw, ty, bw * 2, towerH);
      const band = ctx.createLinearGradient(lx - bw / 2, 0, lx + bw / 2, 0);
      band.addColorStop(0, '#0B1D33'); band.addColorStop(0.45, '#1d4f7a'); band.addColorStop(1, '#07111F');
      ctx.fillStyle = band;
      for (let i = 0; i < 4; i++) ctx.fillRect(lx - bw, ty + towerH * (0.12 + i * 0.24), bw * 2, towerH * 0.11);
      ctx.restore();
      // Gallery + lantern room
      ctx.fillStyle = '#0B1D33';
      ctx.fillRect(lx - tw * 0.8, ty - towerH * 0.025, tw * 1.6, towerH * 0.03);
      const lr = ctx.createLinearGradient(0, ty - towerH * 0.13, 0, ty);
      lr.addColorStop(0, '#ffe2a8'); lr.addColorStop(1, '#FFC66D');
      ctx.fillStyle = lr;
      ctx.fillRect(lx - tw * 0.42, ty - towerH * 0.13, tw * 0.84, towerH * 0.105);
      ctx.strokeStyle = 'rgba(7,17,31,0.6)'; ctx.lineWidth = 1.2;
      for (let i = 1; i < 4; i++) {
        const xx = lx - tw * 0.42 + (tw * 0.84 * i) / 4;
        ctx.beginPath(); ctx.moveTo(xx, ty - towerH * 0.13); ctx.lineTo(xx, ty - towerH * 0.025); ctx.stroke();
      }
      ctx.fillStyle = '#07111F';
      ctx.beginPath(); ctx.moveTo(lx - tw * 0.55, ty - towerH * 0.13); ctx.lineTo(lx, ty - towerH * 0.22); ctx.lineTo(lx + tw * 0.55, ty - towerH * 0.13); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#35E0F2';
      ctx.fillRect(lx - 1, ty - towerH * 0.26, 2, towerH * 0.05);

      // Fog
      for (const f of fogs) {
        const fx = (((f.x + t * f.s) % 1.6) - 0.3) * w;
        const fg2 = ctx.createRadialGradient(fx, f.y * h, 0, fx, f.y * h, f.w * w * 0.5);
        fg2.addColorStop(0, 'rgba(190,215,235,0.08)'); fg2.addColorStop(1, 'rgba(190,215,235,0)');
        ctx.fillStyle = fg2;
        ctx.save(); ctx.translate(fx, f.y * h); ctx.scale(1, 0.25); ctx.beginPath(); ctx.arc(0, 0, f.w * w * 0.5, 0, TAU); ctx.restore(); ctx.fill();
      }

      // Floating motes
      if (particlesOn) {
        for (const m of motes) {
          const y = ((m.y - t * m.s) % 1 + 1) % 1;
          const x = m.x + Math.sin(t * 0.6 + m.p) * 0.01;
          ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t + m.p));
          ctx.fillStyle = m.gold ? '#FFC66D' : '#35E0F2';
          ctx.beginPath(); ctx.arc(x * w, y * h, m.r, 0, TAU); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [variant]);

  return <canvas ref={ref} className={className} role="img" aria-label="A lighthouse on a night coast, its beam sweeping across the sea" />;
}
