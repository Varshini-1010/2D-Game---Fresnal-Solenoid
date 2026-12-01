/**
 * Axis-aligned collision helpers.
 * Bodies and solids are plain {x, y, w, h} rectangles in world pixels.
 */
export function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function inset(rect, amount) {
  return { x: rect.x + amount, y: rect.y + amount, w: rect.w - amount * 2, h: rect.h - amount * 2 };
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/**
 * Moves a body by (dx, dy), resolving collisions one axis at a time.
 * Solids the body already overlaps at the start of the step are ignored,
 * so a platform that materialises around the player never traps them.
 */
export function moveAndCollide(body, dx, dy, solids) {
  const ignored = new Set();
  for (const s of solids) if (overlaps(body, s)) ignored.add(s);

  const result = { onGround: false, ground: null, hitCeiling: false, hitWall: false };

  if (dx !== 0) {
    body.x += dx;
    for (const s of solids) {
      if (ignored.has(s) || !overlaps(body, s)) continue;
      body.x = dx > 0 ? s.x - body.w : s.x + s.w;
      result.hitWall = true;
    }
  }

  if (dy !== 0) {
    body.y += dy;
    for (const s of solids) {
      if (ignored.has(s) || !overlaps(body, s)) continue;
      if (dy > 0) {
        body.y = s.y - body.h;
        result.onGround = true;
        result.ground = s;
      } else {
        body.y = s.y + s.h;
        result.hitCeiling = true;
      }
    }
  }
  return result;
}
