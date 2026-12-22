import { ccw, clamp, inPoly } from '../engine/util.js';

const UP = { x: 0, y: 1, z: 0 };
/** Nearest point on a ring: distance (positive inside) and the outward direction there. */
function rim(R, e, n) {
  let best = 1e18, bx = 0, by = 0, A = R[0], B = R[1];
  for (let i = 0, j = R.length - 1; i < R.length; j = i++) {
    const a = R[j], b = R[i], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((e - a[0]) * dx + (n - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), x = a[0] + dx * t, y = a[1] + dy * t, d = (x - e) ** 2 + (y - n) ** 2;
    if (d < best) { best = d; bx = x; by = y; A = a; B = b; }
  }
  const d = Math.sqrt(best), inside = inPoly(e, n, R), s = inside ? 1 : -1;
  if (d < 1e-4) { const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1; return { d: 0, x: dy / l, y: -dx / l }; }
  return { d: d * s, x: (bx - e) / d * s, y: (by - n) / d * s };
}
const boxed = (m) => { const R = ccw(m.ring), x = R.map((p) => p[0]), y = R.map((p) => p[1]); return { ...m, ring: R, a: Math.min(...x), b: Math.max(...x), c: Math.min(...y), d: Math.max(...y) }; };

/**
 * The storeys above ground level, as plain upright prisms. The walls of the collision mesh only reach as high as a walker
 * needs, so these keep flyers out of the buildings, and the flat roofs on top of them can be landed on.
 */
export class Solids {
  constructor(masses, decks) { this.M = masses.map(boxed); this.D = decks.map(boxed); }
  /** The highest flat roof below feet at height y, if any. */
  deck(e, n, y) { let best = null; for (const d of this.D) if (d.y <= y + 0.6 && (!best || d.y > best.y) && e > d.a && e < d.b && n > d.c && n < d.d && inPoly(e, n, d.ring)) best = d; return best; }
  within(e, n, y0, y1, r) { return this.M.some((m) => e > m.a - r && e < m.b + r && n > m.c - r && n < m.d + r && y1 > m.y0 && y0 < m.y1 && rim(m.ring, e, n).d > -r); }
  /** A clear place to stand on deck k, as near to (e, n) as possible. Returns [e, n, height]. */
  stand(col, k, e, n) {
    const o = {}, q = { x: 0, y: 0, z: 0 }, ok = (x, y) => { if (rim(k.ring, x, y).d < Math.max(0, k.edge) + 0.02 || this.within(x, y, k.y + 0.1, k.y + 1.7, 0.3) || Math.abs(col.height(x, -y, k.y + 1.9) - k.y) > 0.1) return false; q.x = x; q.y = k.y + 0.02; q.z = -y; col.capsule(q, 0.32, 1.74, o); if (Math.hypot(o.dx, o.dz) > 0.02 || o.dy > 0.05) return false; q.y = k.y + 1.8; return col.ray(q, UP, 8) === Infinity; }; // the last test keeps us out of stair heads
    for (let r = 0; r <= 14; r += 0.5) for (let i = 0, m = r ? Math.round(r * 7 + 3) : 1; i < m; i++) { const a = i / m * Math.PI * 2, x = e + Math.cos(a) * r, y = n + Math.sin(a) * r; if (ok(x, y)) return [x, y, k.y]; } return null;
  }
  /** Stay behind the parapet. */
  fence(k, p) { for (let i = 0; i < 2; i++) { const q = rim(k.ring, p.x, -p.z), m = k.edge - q.d; if (m <= 0) return; p.x -= q.x * m; p.z += q.y * m; } }
  /** Push a body (feet at p, radius r, height h) that was at o a moment ago back out of the buildings. Within `soft` metres more it only drifts away, by `ease`, so cornices and balconies stay out of the picture. */
  keepOut(o, p, r, h, soft = 0, ease = 0) {
    const R = r + soft;
    for (const m of this.M) {
      const e = p.x, n = -p.z; if (e < m.a - R || e > m.b + R || n < m.c - R || n > m.d + R || p.y + h <= m.y0 || p.y >= m.y1) continue;
      const q = rim(m.ring, e, n), near = q.d + R; if (near <= 0) continue; const k = Math.max(q.d + r, Math.min(near, ease)), over = q.d > -0.15;
      if (over && o.y + h <= m.y0 + 0.02) p.y = m.y0 - h; else if (over && o.y >= m.y1 - 0.02) p.y = m.y1; else { p.x += q.x * k; p.z -= q.y * k; }
    }
  }
}
