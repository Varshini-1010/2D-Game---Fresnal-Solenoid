/**
 * Lightweight particle and ring system. Rings carry gameplay feedback
 * (pulses, hits), so they still render when particles are turned off.
 */
export class ParticleSystem {
  constructor() {
    this.items = [];
    this.rings = [];
    this.enabled = true;
    this.multiplier = 1;
  }

  configure({ enabled, multiplier }) {
    this.enabled = enabled;
    this.multiplier = multiplier;
    if (!enabled) this.items.length = 0;
  }

  emit(x, y, opts = {}) {
    if (!this.enabled) return;
    const count = Math.max(1, Math.round((opts.count ?? 10) * this.multiplier));
    const speed = opts.speed ?? 160;
    const spread = opts.spread ?? Math.PI * 2;
    const angle = opts.angle ?? 0;
    for (let i = 0; i < count; i++) {
      if (this.items.length > 900) this.items.shift();
      const a = angle + (Math.random() - 0.5) * spread;
      const s = speed * (0.35 + Math.random() * 0.65);
      const life = (opts.life ?? 0.8) * (0.6 + Math.random() * 0.6);
      this.items.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life,
        maxLife: life,
        size: (opts.size ?? 3) * (0.6 + Math.random() * 0.8),
        color: opts.color ?? '#35E0F2',
        gravity: opts.gravity ?? 0,
        drag: opts.drag ?? 1.5,
      });
    }
  }

  ring(x, y, opts = {}) {
    this.rings.push({
      x,
      y,
      life: opts.life ?? 0.7,
      maxLife: opts.life ?? 0.7,
      radius: opts.radius ?? 120,
      width: opts.width ?? 3,
      color: opts.color ?? '#35E0F2',
    });
  }

  update(dt) {
    for (const p of this.items) {
      p.life -= dt;
      p.vy += p.gravity * dt;
      const d = Math.exp(-p.drag * dt);
      p.vx *= d;
      p.vy *= d;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.items = this.items.filter((p) => p.life > 0);
    for (const r of this.rings) r.life -= dt;
    this.rings = this.rings.filter((r) => r.life > 0);
  }

  render(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.items) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + a * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    for (const r of this.rings) {
      const k = 1 - r.life / r.maxLife;
      ctx.globalAlpha = (1 - k) * 0.9;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.width * (1 - k * 0.6);
      ctx.beginPath();
      ctx.arc(r.x, r.y, 8 + r.radius * (1 - Math.pow(1 - k, 3)), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}
