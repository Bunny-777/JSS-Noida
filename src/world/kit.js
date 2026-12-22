import { Builder, shade, mix, holedWall, archPts, arcade, stairs, railing } from '../engine/geo.js';
import { ccw, rng } from '../engine/util.js';

// Campus palette, matched by eye to daylight photographs. Wall textures average
// about 88 % reflectance, so these are slightly brighter than the photographed tone.
export const P = {
  peach: '#e5b4a1', peachL: '#eec8b4', maroon: '#a06c65', maroonD: '#7a4a46', maroonP: '#bd877b', arch: '#ead9c8', cream: '#e9dcc4', white: '#efece4', grey: '#a9aaa8', greyD: '#6d6e6e',
  steel: '#b9bdbd', black: '#23211f', rail: '#7d3a3c', red: '#c26a55', sand: '#d8b38a', slab: '#c4bcb0', green: '#2f6e4f', wood: '#8a5a3c',
};

/** Shrink a CCW polygon by d (mitred corners). */
export function inset(poly, d) {
  const p = ccw(poly), n = p.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n];
    const u = norm(b[0] - a[0], b[1] - a[1]), v = norm(c[0] - b[0], c[1] - b[1]);
    const n1 = [-u[1], u[0]], n2 = [-v[1], v[0]], k = 1 + n1[0] * n2[0] + n1[1] * n2[1];
    const s = Math.abs(k) < 0.15 ? 1 : 1 / k; out.push([b[0] + (n1[0] + n2[0]) * d * s, b[1] + (n1[1] + n2[1]) * d * s]);
  }
  return out;
}
const norm = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
export const cols = (L, pitch, m0 = 1.6, m1 = m0) => { const n = Math.max(1, Math.round((L - m0 - m1) / pitch) + 1), g = n > 1 ? (L - m0 - m1) / (n - 1) : 0; return Array.from({ length: n }, (_, i) => (n > 1 ? m0 + g * i : L / 2)); };

export class Kit {
  constructor(name, X, seed = 1) { this.b = new Builder(name); this.X = X; this.r = rng(seed * 7919 + 13); this.name = name; }

  // -- glazing --------------------------------------------------------------------
  pane(cell, x0, y0, x1, y1, z, o = {}) {
    const r = this.r, lit = o.lit ?? r() < 0.42, i = o.v ?? Math.floor(r() * 97);
    this.b.quad(lit ? 'winLit' : 'win', [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], o.color || '#fff', this.X.W.uv(cell, i, o.flip ?? r() < 0.5));
    return this;
  }
  /** Projecting plaster band around an opening. */
  surround(x0, y0, x1, y1, t, pr, color = P.maroon, o = {}) {
    const b = this.b, m = o.mat || 'plaster', z0 = o.z || 0, z = z0 + pr;
    b.box(m, x0 - t, y0 - t, z0, x1 + t, y0, z, color, 'ZYyxX'); b.box(m, x0 - t, y1, z0, x1 + t, y1 + t, z, color, 'ZYyxX');
    b.box(m, x0 - t, y0, z0, x0, y1, z, color, 'ZxX'); b.box(m, x1, y0, z0, x1 + t, y1, z, color, 'ZxX');
    if (o.crown) { const c = (x0 + x1) / 2, w = (x1 - x0) / 2 + t; b.box(m, c - w * 0.82, y1 + t, z0, c + w * 0.82, y1 + t + 0.16, z, color, 'ZYxX'); b.box(m, c - w * 0.55, y1 + t + 0.16, z0, c + w * 0.55, y1 + t + 0.32, z, color, 'ZYxX'); }
    return this;
  }
  /** Wall rectangle with a list of windows: [{x (centre), y (sill), w, h, t (type), ...}]. */
  facade(x0, y0, x1, y1, wins, o = {}) {
    const holes = wins.map((w) => ({ x0: w.x - w.w / 2, x1: w.x + w.w / 2, y0: w.y, y1: w.y + w.h }));
    holedWall(this.b, o.mat || 'panel', o.color || P.peach, x0, y0, x1, y1, holes, { depth: o.depth ?? 0.3, reveal: o.reveal || o.color || P.peach, z: o.z || 0 });
    if (o.z) this.b.move(0, 0, o.z); for (const w of wins) (this[w.t] || this.plain).call(this, w); if (o.z) this.b.pop();
    return this;
  }
  stain(x0, x1, y, h, z = 0.012, k = 1) { const v = Math.floor(this.r() * 4) / 4; this.b.quad('stain', [x0, y - h, z], [x1, y - h, z], [x1, y, z], [x0, y, z], shade('#fff', k), [v + 0.004, 0, v + 0.246, 0, v + 0.246, 1, v + 0.004, 1]); return this; }

  // -- window types (wall frame, opening already cut) ---------------------------------
  plain(w) { const x0 = w.x - w.w / 2, x1 = w.x + w.w / 2; this.pane(w.cell || 'slide', x0, w.y, x1, w.y + w.h, -(w.d ?? 0.2), w); if (w.sill !== 0) this.b.box('plaster', x0 - 0.08, w.y - 0.08, 0, x1 + 0.08, w.y, 0.09, w.sillC || P.maroon, 'ZYyxX'); if (w.hood) this.b.box('plaster', x0 - 0.2, w.y + w.h + 0.05, 0, x1 + 0.2, w.y + w.h + 0.15, 0.5, w.hoodC || P.peach); }
  /** AB-I / AB-II unit: maroon surround, heavy mullions, dark transom above white casements. */
  ab(w) {
    const b = this.b, x0 = w.x - w.w / 2, x1 = w.x + w.w / 2, y0 = w.y, y1 = y0 + w.h, n = w.n || 1, r = this.r, mw = w.mw || 0.28, yt = y0 + w.h * (w.tr || 0.62), z = -0.24;
    this.surround(x0, y0, x1, y1, 0.24, 0.07, w.c || P.maroon, { crown: w.crown });
    const step = (w.w + mw) / n;
    for (let i = 0; i < n; i++) {
      const a = x0 + i * step, c = a + step - mw;
      if (i) b.box('plaster', a - mw, y0, -0.3, a, y1, 0.02, P.maroon, 'ZxX');
      b.box('plaster', a, yt, -0.26, c, yt + 0.12, -0.06, P.maroon, 'ZYy');
      this.pane(w.slim ? 'slim' : 'case', a, y0, c, yt, z, { v: w.v }); this.pane('trans', a, yt + 0.12, c, y1, z - 0.02, { lit: false });
      if (w.ac && r() < w.ac) this.acUnit((a + c) / 2, y0 + 0.02, w.acOut ? 0.12 : -0.2, w.acOut);
    }
    this.stain(x0 - 0.2, x1 + 0.2, y0 - 0.24, 1.1, 0.012, 1);
  }
  /** Split-AC outdoor unit; `out` hangs it on steel brackets in front of the wall. */
  acUnit(x, y, z = 0.05, out = true, s = 1) {
    const b = this.b, w = 0.44 * s, h = 0.62 * s, d = 0.32, uv = this.X.sign('acfan', 256, 180, acArt); const q = [uv.u0, uv.v0, uv.u1, uv.v0, uv.u1, uv.v1, uv.u0, uv.v1];
    b.box('paint', x - w, y, z, x + w, y + h, z + d, '#dcdcd6', 'xXYy'); b.quad('sign', [x - w, y, z + d], [x + w, y, z + d], [x + w, y + h, z + d], [x - w, y + h, z + d], '#fff', q); if (y < 2.2) b.cbox(x - w, y - 0.1, 0, x + w, y + h + 0.1, z + d);
    if (out) { for (const s2 of [-0.3, 0.3]) { b.box('metal', x + s2 - 0.02, y - 0.05, -0.02, x + s2 + 0.02, y, z + d + 0.1, '#9a9a96'); b.beam('metal', [x + s2, y - 0.45, 0], [x + s2, y - 0.04, z + d], 0.03, 0.03, '#9a9a96'); } this.b.tube('matte', [[x + w, y + 0.2, z + 0.1], [x + w + 0.12, y + 0.35, 0.05], [x + w + 0.12, y + 1.4, 0.04]], 0.022, 5, '#d9d6cc'); }
    return this;
  }

  // -- lettering ----------------------------------------------------------------------
  /** Raised letters: a few alpha-cut layers read as solid 3D lettering. */
  letters(text, x, y, h, o = {}) {
    const px = o.px || 110, font = `${o.weight || 700} ${px}px ${o.font || 'Arial, Helvetica, sans-serif'}`, m = this.X.measure(text, font, o.track || 0), W = Math.ceil(m + px * 0.3), H = Math.ceil(px * 1.55);
    const s = this.X.sign('L:' + text + font + (o.track || 0), W, H, (g) => { g.font = font; g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; if ('letterSpacing' in g) g.letterSpacing = (o.track || 0) + 'px'; g.fillText(text, px * 0.15, px * 1.12); });
    const k = h / (px * 0.72), w = W * k, hh = H * k, xs = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2, yb = y - (H - px * 1.12) * k, n = o.layers ?? 4, dz = (o.depth ?? 0.08) / n, z = o.z ?? 0.02;
    const uv = [s.u0, s.v0, s.u1, s.v0, s.u1, s.v1, s.u0, s.v1];
    for (let i = 0; i <= n; i++) this.b.quad('letters', [xs, yb, z + i * dz], [xs + w, yb, z + i * dz], [xs + w, yb + hh, z + i * dz], [xs, yb + hh, z + i * dz], i === n ? (o.color || P.white) : (o.side || shade(o.color || P.white, 0.45)), uv);
    return w;
  }
  board(key, x0, y0, x1, y1, z, pxw, draw, o = {}) {
    const r = (y1 - y0) / (x1 - x0), s = this.X.sign(key, pxw, Math.round(pxw * r), draw);
    this.b.quad(o.mat || 'sign', [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], '#fff', [s.u0, s.v0, s.u1, s.v0, s.u1, s.v1, s.u0, s.v1]);
    if (o.frame) { const f = o.frame, c = o.frameC || '#4a4a48', d = o.d || 0.05; this.b.box('paint', x0 - f, y0 - f, z - d, x1 + f, y0, z + 0.015, c); this.b.box('paint', x0 - f, y1, z - d, x1 + f, y1 + f, z + 0.015, c); this.b.box('paint', x0 - f, y0, z - d, x0, y1, z + 0.015, c); this.b.box('paint', x1, y0, z - d, x1 + f, y1, z + 0.015, c); }
    if (o.back) this.b.box('paint', x0, y0, z - (o.d || 0.05), x1, y1, z - 0.004, o.back, 'xXyYz');
    return this;
  }

  // -- arcades, columns ------------------------------------------------------------------
  arches(x0, x1, y0, y1, list, spring, o = {}) {
    const t = o.t || 0.45, c = o.color || P.peach, b = this.b;
    arcade(b, o.mat || 'plaster', c, x0, x1, y0, y1, list, spring, -t, 0, { side: o.side || P.arch, rise: o.rise, collide: o.collide, seg: o.seg });
    const edges = [x0, ...list.flatMap((a) => [a.x0, a.x1]), x1];
    if (o.caps !== false) for (let i = 0; i < edges.length; i += 2) { // capital bands and maroon skirting on each pier
      const a = edges[i], e = edges[i + 1]; if (e - a < 0.12) continue; const s = o.capY ?? (list[0]?.spring ?? spring), l = i ? 0.05 : 0.005, r = i < edges.length - 2 ? 0.05 : 0.005;
      b.box('plaster', a - l, s - 0.3, -t - 0.04, e + r, s - 0.23, 0.05, P.maroonP); b.box('plaster', a - l * 1.5, s - 0.12, -t - 0.06, e + r * 1.5, s - 0.02, 0.07, P.maroonP);
      if (o.base !== 0) b.box('plaster', a - l, y0, -t - 0.03, e + r, y0 + (o.base || 0.3), 0.04, P.maroonD, 'xXzZY');
    }
    return this;
  }
  /** Parapet for a whole ring: inner faces, coping and a maroon top band. */
  parapet(ring, y0, y1, o = {}) {
    const R = ccw(ring), t = o.t || 0.24, I = inset(R, t), b = this.b, c = o.color || P.peach, band = o.band === undefined ? P.maroon : o.band, yt = o.cap ?? (band ? y1 + 0.05 : y1);
    for (let i = 0; i < R.length; i++) {
      const A = R[i], B = R[(i + 1) % R.length], iA = I[i], iB = I[(i + 1) % R.length]; if (o.skip && o.skip(i, A, B)) continue;
      const L = b.wall(A, B); if (band) b.box('plaster', -0.05, y1 - 0.2, 0, L + 0.05, y1 + 0.05, 0.08, band, 'ZYyxX'); if (o.outer) b.quad(o.mat || 'panel', [0, y0, 0], [L, y0, 0], [L, y1, 0], [0, y1, 0], c); b.cquad([0, y0, 0], [L, y0, 0], [L, yt, 0], [0, yt, 0]); b.pop();
      const l2 = b.wall(iB, iA); b.quad(o.mat || 'plaster', [0, y0, 0], [l2, y0, 0], [l2, yt, 0], [0, yt, 0], c); b.cquad([0, y0, 0], [l2, y0, 0], [l2, yt, 0], [0, yt, 0]); b.pop(); b.flat('plaster', [A, B, iB, iA], yt, band || c); b.cflat([A, B, iB, iA], yt);
    }
    return this;
  }
  /** Flat roof: one can land on it, and the storeys below it (down to `from`) are solid for anybody flying. */
  roof(ring, y, o = {}) { this.b.flat('roof', ring, y, '#fff'); if (o.mass !== false) this.mass(ring, o.from ?? Math.min(3.3, y - 0.5), y); return this.deck(ring, y, o.edge); }
  deck(ring, y, edge = 0.56) { this.X.decks.push({ ring: this.plan(ring), y, edge }); return this; }
  /** A floor above the ground that stairs lead up to: no parapet to stay behind. */
  terrace(ring, y) { return this.deck(ring, y, -Infinity); }
  mass(ring, y0, y1) { this.X.masses.push({ ring: this.plan(ring), y0, y1 }); return this; }
  plan(ring) { return ring.map(([e, n]) => { const w = this.b.world(e, 0, -n); return [w.x, -w.z]; }); }

  // -- roofscape ---------------------------------------------------------------------------
  tank(e, n, y, r = 0.75, h = 1.5, color = '#23262a') { const b = this.b; b.at(e, n, y); b.cbox(-r * 0.8, 0, -r * 0.8, r * 0.8, h + 0.1, r * 0.8); b.lathe('paint', 0, 0, [[r * 1.02, 0], [r, 0.1], [r * 1.03, h * 0.3], [r, h * 0.33], [r * 1.03, h * 0.62], [r, h * 0.66], [r, h * 0.86], [r * 0.45, h], [r * 0.42, h + 0.1], [0.001, h + 0.12]], 14, color); b.pop(); return this; }
  solar(e, n, y, nx, ny, deg = 0) {
    const b = this.b; b.at(e, n, y, deg); const w = 1.05, l = 1.9, s = Math.sin(0.42), c = Math.cos(0.42);
    for (let j = 0; j < ny; j++) { const z = -j * 2.9; for (let i = 0; i < nx; i++) { const x = i * (w + 0.04), A = [x, 0.35, z], B = [x + w, 0.35, z], C = [x + w, 0.35 + l * s, z - l * c], D = [x, 0.35 + l * s, z - l * c]; b.quad('solar', A, B, C, D, '#152238'); b.quad('metal', B, A, D, C, '#8d9091'); for (let q = 1; q < 6; q++) { const f = q / 6; b.quad('metal', [x, 0.36 + l * s * f, z - l * c * f], [x + w, 0.36 + l * s * f, z - l * c * f], [x + w, 0.36 + l * s * (f + 0.012), z - l * c * (f + 0.012)], [x, 0.36 + l * s * (f + 0.012), z - l * c * (f + 0.012)], '#8fa0b4'); } }
      const X1 = nx * (w + 0.04); b.cbox(0, 0, z - l * c, X1, 0.35 + l * s, z); for (const x of [0.1, X1 / 2, X1 - 0.1]) { b.box('metal', x, 0, z - 0.06, x + 0.05, 0.36, z, '#9a9d9d'); b.box('metal', x, 0, z - l * c - 0.02, x + 0.05, 0.35 + l * s, z - l * c + 0.04, '#9a9d9d'); } }
    b.pop(); return this;
  }
  headroom(ring, y, h, o = {}) { const b = this.b; b.cprism(ring, y, y + h); b.prism(o.mat || 'panel', ring, y, y + h, o.color || P.peach, { topMat: 'roof', topColor: '#fff' }); const R = ccw(ring); for (let i = 0; i < R.length; i++) { const L = b.wall(R[i], R[(i + 1) % R.length], y); b.box('plaster', -0.08, h - 0.22, 0, L + 0.08, h + 0.08, 0.1, o.band || P.maroon); if (i === (o.win ?? 0) && L > 1.6) this.b.move(0, 0, 0.0), this.pane('slide', L / 2 - 0.6, h * 0.35, L / 2 + 0.6, h * 0.72, 0.02), this.surround(L / 2 - 0.6, h * 0.35, L / 2 + 0.6, h * 0.72, 0.1, 0.06, o.band || P.maroon), b.pop(); b.pop(); } return this; }
  dish(e, n, y, deg = 200) { const b = this.b; b.at(e, n, y, deg); b.cbox(-0.25, 0, -0.25, 0.25, 1.4, 0.25); b.cyl('metal', 0, 0, 0.04, 0, 1.1, 6, '#888'); b.tilt(0, 1.2, 0, 1.0, 0, 0); b.lathe('paint', 0, 0, [[0.02, 0], [0.4, 0.06], [0.75, 0.24]], 14, '#d8d8d4'); b.lathe('paint', 0, 0, [[0.75, 0.24], [0.4, 0.065], [0.02, 0.005]], 14, '#c2c2be'); b.pop(); b.pop(); return this; }
  pipe(x, y0, y1, z = 0.07, color = P.peachL, r = 0.05) { this.b.tube('matte', [[x, y0, z], [x, y1, z]], r, 6, color); for (let y = y0 + 1.2; y < y1; y += 2.6) this.b.box('metal', x - 0.09, y, 0, x + 0.09, y + 0.05, z + 0.05, '#8d8a84', 'ZxXYy'); return this; }
  band(x0, x1, y0, y1, d = 0.08, color = P.maroon, mat = 'plaster') { this.b.box(mat, x0, y0, 0, x1, y1, d, color, 'ZYyxX'); return this; }
  tubeLight(x, y, z, deg = 0) { const b = this.b; b.move(x, y, z, deg); b.box('paint', -0.6, -0.05, -0.05, 0.6, 0, 0.05, '#ddd'); b.box('lamp', -0.58, -0.09, -0.025, 0.58, -0.05, 0.025, '#fff8ea', 'yzZxX'); b.pop(); return this; }
  fan(x, y, z) { const b = this.b; b.move(x, y, z); b.cyl('paint', 0, 0, 0.012, -0.32, 0, 5, '#ddd', false); b.cyl('paint', 0, 0, 0.1, -0.42, -0.32, 10, '#d8d2c2'); for (let i = 0; i < 3; i++) { b.move(0, -0.37, 0, i * 120 + 17); b.box('paint', 0.1, -0.012, -0.07, 0.68, 0.0, 0.07, '#e4ddcc'); b.pop(); } b.pop(); return this; }
  potted(x, y, z, kind = 0, s = 1) { const b = this.b; b.move(x, y, z); b.lathe('matte', 0, 0, [[0.16 * s, 0], [0.24 * s, 0.32 * s], [0.27 * s, 0.33 * s], [0.27 * s, 0.4 * s], [0.22 * s, 0.4 * s], [0.02, 0.38 * s]], 12, kind & 1 ? '#a4583f' : '#8d8a83'); b.pop(); const w = b.world(x, y + 0.38 * s, z); this.X.plants.push({ x: w.x, y: w.y, z: w.z, s, k: kind }); return this; }
  dustbin(x, z, color) { const b = this.b; b.move(x, 0, z); b.cbox(-0.25, 0, -0.25, 0.25, 0.9, 0.25); b.lathe('paint', 0, 0, [[0.2, 0.1], [0.26, 0.8], [0.27, 0.82], [0.22, 0.95], [0.02, 0.98]], 12, color); b.pop(); return this; }
  stairs(...a) { stairs(this.b, ...a); return this; }
  railing(mat, pts, o) { railing(this.b, mat, pts, o); return this; }
  done() { this.X.kits.push(this); return this; }
}
export { archPts, arcade, stairs, railing, holedWall, shade, mix };

function acArt(g, w, h) {
  g.fillStyle = '#dedcd4'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9c7bf'; g.fillRect(0, h - 10, w, 10); const cx = w * 0.41, cy = h * 0.5, R = h * 0.42;
  g.fillStyle = '#26282a'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.fillStyle = '#3c4043'; for (let i = 0; i < 4; i++) { g.save(); g.translate(cx, cy); g.rotate(i * Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(R * 0.3, -R * 0.9, R * 0.75, -R * 0.55); g.quadraticCurveTo(R * 0.7, -R * 0.1, 0, 0); g.fill(); g.restore(); }
  g.strokeStyle = 'rgba(225,225,220,.75)'; g.lineWidth = 1.6; for (let r = 8; r <= R; r += 8) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); } g.lineWidth = 2; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke(); }
  g.fillStyle = '#b9b7af'; for (let y = 18; y < h - 20; y += 9) g.fillRect(w * 0.79, y, w * 0.16, 3); g.fillStyle = '#3568a8'; g.fillRect(w * 0.8, h - 26, 26, 8); g.strokeStyle = '#a9a79f'; g.strokeRect(1, 1, w - 2, h - 2);
}
