// Small maths helpers shared by every module.
// Map coordinates are metres: E (east) / N (north) from 28.6143 N, 77.3595 E.
// Three.js coordinates are x = E, y = height, z = -N.

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const TAU = Math.PI * 2;
export const rad = (d) => d * Math.PI / 180;

export function rng(seed = 1) {
  let a = seed >>> 0;
  const f = () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.sign = () => (f() < 0.5 ? -1 : 1);
  return f;
}

export function area(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
    s += x1 * y2 - x2 * y1;
  }
  return s / 2;
}

/** Open ring (no repeated last point), counter-clockwise seen with north up. */
export function ccw(pts) {
  let p = pts.map((q) => [q[0], q[1]]);
  const a = p[0], z = p[p.length - 1];
  if (Math.hypot(a[0] - z[0], a[1] - z[1]) < 0.05) p.pop();
  if (area(p) < 0) p.reverse();
  return p;
}

export function inPoly(x, y, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

export function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const l = dx * dx + dy * dy;
  const t = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0;
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
}

export function polyDist(x, y, poly) {
  let d = 1e9;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    d = Math.min(d, segDist(x, y, a[0], a[1], b[0], b[1]));
  }
  return d;
}

export const lerp2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

/** Walk a polyline and return evenly spaced samples {x, y, ang, s}. */
export function samplePath(pts, step, start = 0) {
  const out = [];
  let need = start, acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const L = Math.hypot(bx - ax, by - ay);
    if (L < 1e-6) continue;
    const ang = Math.atan2(by - ay, bx - ax);
    while (need <= acc + L) {
      const t = (need - acc) / L;
      out.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t, ang, s: need });
      need += step;
    }
    acc += L;
  }
  return out;
}

export const pathLen = (p) => p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);

export const nextFrame = () => new Promise((r) => {
  let done = false;
  const f = () => { if (!done) { done = true; r(); } };
  requestAnimationFrame(f); setTimeout(f, 60); // hidden tabs never fire rAF
});
