import * as THREE from 'three';
import { Kit, shade } from '../kit.js';

// Shree Vinayaka temple: a small Dravidian shrine with a stepped vimana over the sanctum.
const ST = '#dfb199', ST2 = '#c79881', ST3 = '#e9c4ad', GR = '#4b4d4b', GOLD = '#e8b13a';

/** Moulding of arbitrary profile run round a rectangle. prof = [[outward offset, y], ...] bottom to top; gaps[side] = [from, to] leaves a doorway open. */
function ring(b, mat, x0, z0, x1, z1, prof, c, gaps) {
  const len = [x1 - x0, z1 - z0, x1 - x0, z1 - z0], pt = (i, u, o) => (i === 0 ? [x0 + u, z1 + o] : i === 1 ? [x1 + o, z1 - u] : i === 2 ? [x1 - u, z0 - o] : [x0 - o, z0 + u]);
  for (let j = 0; j < prof.length - 1; j++) { const [o0, y0, k] = prof[j], [o1, y1] = prof[j + 1]; for (let i = 0; i < 4; i++) { const g = gaps?.[i]; for (const [f, t] of g ? [[null, g[0]], [g[1], null]] : [[null, null]]) { const A = pt(i, f ?? -o0, o0), B = pt(i, t ?? len[i] + o0, o0), C = pt(i, t ?? len[i] + o1, o1), D = pt(i, f ?? -o1, o1); b.quad(mat, [A[0], y0, A[1]], [B[0], y0, B[1]], [C[0], y1, C[1]], [D[0], y1, D[1]], k ? shade(c, k) : c); } } }
}
/** Horseshoe "kudu" medallion standing on a cornice, facing local +z. */
function kudu(b, x, y, z, s, c = ST) {
  const o = [], n = s > 0.3 ? 16 : 10; for (let i = 0; i <= n; i++) { const a = -0.55 + (Math.PI + 1.1) * i / n; o.push([Math.cos(a) * s, Math.sin(a) * s * 1.08]); } b.move(x, y + s * 0.5, z); b.extrude('stucco', o, -0.04, 0.05, c, { noBack: true });
  const q = o.map((p) => [p[0] * 0.62, p[1] * 0.62]); b.extrude('stucco', q, 0.05, 0.09, ST2, { noBack: true, side: ST3 }); b.box('stucco', -s * 0.16, s * 1.0, -0.03, s * 0.16, s * 1.28, 0.05, c, 'ZxXY'); b.pop();
}
/** Miniature corner shrine. */
function kuta(b, x, y, z, s, up = 0) { // up: extra body height
  b.move(x, y, z); const w = s * 0.5, U = up * s; b.box('stucco', -w * 1.08, 0, -w * 1.08, w * 1.08, s * 0.1, w * 1.08, ST3, 'xXzZY'); b.box('stucco', -w * 0.78, s * 0.1, -w * 0.78, w * 0.78, s * 0.62 + U, w * 0.78, ST2, 'xXzZ');
  for (const p of [-1, 1]) for (const q of [-1, 1]) b.box('stucco', p * w * 0.8 - w * 0.13, s * 0.1, q * w * 0.8 - w * 0.13, p * w * 0.8 + w * 0.13, s * 0.62 + U, q * w * 0.8 + w * 0.13, ST3, 'xXzZ'); for (const r of [0, 90, 180, 270]) { b.move(0, 0, 0, r); b.box('stucco', -w * 0.24, s * 0.12, w * 0.76, w * 0.24, s * 0.56 + U, w * 0.84, '#a67b66', 'Z'); b.pop(); }
  ring(b, 'stucco', -w * 0.9, -w * 0.9, w * 0.9, w * 0.9, [[0, U + s * 0.6], [w * 0.28, U + s * 0.66], [w * 0.26, U + s * 0.72], [0, U + s * 0.8], [-w * 0.9, U + s * 0.82]], ST);
  { b.lathe('stucco', 0, 0, [[w * 0.62, U + s * 0.8], [w * 0.66, U + s * 0.9], [w * 0.98, U + s * 0.96], [w * 1.0, U + s * 1.1], [w * 0.72, U + s * 1.3], [w * 0.22, U + s * 1.4], [w * 0.16, U + s * 1.46], [w * 0.2, U + s * 1.52], [0.001, U + s * 1.68]], 10, ST); for (const r of [0, 90, 180, 270]) { b.move(0, 0, 0, r); kudu(b, 0, U + s * 0.94, w * 0.86, s * 0.17, ST3); b.pop(); } }
  b.pop();
}
/** Barrel-roofed oblong shrine used between the corner ones. */
function shala(b, x, y, z, s, len, up = 0) {
  b.move(x, y, z); const w = s * 0.5, l = len / 2, U = up * s; b.box('stucco', -l, 0, -w, l, s * 0.1, w, ST3, 'xXzZY'); b.box('stucco', -l * 0.88, s * 0.1, -w * 0.78, l * 0.88, s * 0.62 + U, w * 0.78, ST2, 'xXzZ'); const n = Math.max(2, Math.round(len / (s * 0.45))); for (let i = 0; i <= n; i++) { const u = -l * 0.88 + l * 1.76 * i / n; b.box('stucco', u - 0.045, s * 0.1, -w * 0.88, u + 0.045, s * 0.62 + U, w * 0.88, ST3, 'xXzZ'); }
  ring(b, 'stucco', -l * 0.92, -w * 0.9, l * 0.92, w * 0.9, [[0, U + s * 0.6], [w * 0.26, U + s * 0.66], [w * 0.24, U + s * 0.72], [0, U + s * 0.8]], ST); const o = []; for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; o.push([Math.cos(a) * w * 0.95, U + s * 0.8 + Math.sin(a) * s * 0.58]); }
  b.move(0, 0, 0, 90); b.extrude('stucco', o, -l * 0.92, l * 0.92, ST); b.pop(); for (const u of [-l * 0.5, 0, l * 0.5]) b.lathe('stucco', u, 0, [[0.07, U + s * 1.36], [0.09, U + s * 1.42], [0.03, U + s * 1.48], [0.001, U + s * 1.62]], 7, ST3); kudu(b, 0, U + s * 0.8, w * 0.92, s * 0.26, ST3); b.move(0, 0, 0, 180); kudu(b, 0, U + s * 0.8, w * 0.92, s * 0.26, ST3); b.pop(); b.pop();
}
/** Engaged column: base block, shaft, pot capital, abacus and bracket (wall frame). */
function pilaster(b, x, y, h, w = 0.3, d = 0.2, c = ST) {
  const B = (s, y0, y1, e, k = c) => b.box('stucco', x - w * s / 2, y + y0, 0, x + w * s / 2, y + y1, d * e, k, 'ZxXYy');
  B(1.35, 0, h * 0.1, 1.25, ST3); B(1, h * 0.1, h * 0.62, 1); B(1.2, h * 0.62, h * 0.65, 1.2, ST3); B(0.86, h * 0.65, h * 0.7, 0.9); B(1.25, h * 0.7, h * 0.77, 1.35, ST3); B(0.9, h * 0.77, h * 0.8, 1); B(1.7, h * 0.8, h * 0.845, 1.6, ST3); B(1.0, h * 0.845, h * 0.88, 1.1); B(2.0, h * 0.88, h * 0.94, 1.3); B(1.4, h * 0.94, h, 1.5, ST3);
}

/** Low relief: a ridge along a path on the plane z, w wide (may vary along the path) and h deep. */
function carve(b, pts, w, h, z, c = ST) {
  const n = pts.length - 1, W = typeof w === 'function' ? w : () => w, m = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], q = pts[Math.min(n, i + 1)], dx = q[0] - a[0], dy = q[1] - a[1], l = Math.hypot(dx, dy) || 1, u = Math.max(0.002, W(i / n) / 2), nx = -dy / l * u, ny = dx / l * u; return [[p[0] + nx, p[1] + ny, z], [p[0], p[1], z + h * Math.min(1, u / 0.014)], [p[0] - nx, p[1] - ny, z]]; });
  for (let i = 0; i < n; i++) { const [L, T, R] = m[i], [L2, T2, R2] = m[i + 1]; b.quad('stucco', L, T, T2, L2, c); b.quad('stucco', T, R, R2, T2, c); }
}
const leaf = (b, x, y, a, l, w, z, c) => carve(b, [0, 0.2, 0.45, 0.72, 1].map((t) => [x + Math.cos(a) * l * t, y + Math.sin(a) * l * t]), (t) => w * Math.sin(Math.PI * (0.12 + 0.86 * t)), 0.022, z, c);
/** Panel of leafy scrollwork, like the carved ones on the real porch pillars. */
function scrolls(b, y0, y1, z, c, kx = 1, x0 = 0) {
  b.push(new THREE.Matrix4().makeTranslation(x0, 0, 0).scale(new THREE.Vector3(kx, 1, 1)));
  const H = y1 - y0, n = Math.max(1, Math.round(H / 0.3)), Y = (t) => y0 + H * (0.05 + 0.9 * t), P = (t) => [Math.sin(t * Math.PI * n) * 0.085, Y(t)];
  carve(b, Array.from({ length: n * 9 + 1 }, (_, i) => P(i / (n * 9))), 0.034, 0.02, z, c);
  for (let k = 0; k < n; k++) { // a curl in the hollow of every bend
    const s = k % 2 ? -1 : 1, cx = -s * 0.07, cy = Y((k + 0.5) / n), a0 = Math.atan2(Y(k / n) - cy, -cx), at = (t) => { const a = a0 - s * t * 8.6, r = 0.108 - 0.09 * Math.pow(t, 0.8); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, a]; };
    carve(b, Array.from({ length: 17 }, (_, i) => at(i / 16)), (t) => 0.03 - 0.012 * t, 0.018, z, c); b.sphere('stucco', cx, cy, z, 0.024, 6, c, 1, 1, 0.7);
    for (const t of [0.16, 0.27, 0.38, 0.49]) { const [x, y, a] = at(t); leaf(b, x, y, a - s * 0.55, 0.062, 0.036, z, c); } const e = P((k + 0.5) / n); leaf(b, e[0], e[1], s > 0 ? 0.5 : Math.PI - 0.5, 0.09, 0.045, z, c); leaf(b, e[0], e[1], s > 0 ? -0.7 : Math.PI + 0.7, 0.075, 0.04, z, c);
  }
  b.pop();
}
const frame = (b, x, y0, y1, z, c) => { for (const [a, p, d, q] of [[-x, y0, -x + 0.026, y1], [x - 0.026, y0, x, y1], [-x + 0.026, y0, x - 0.026, y0 + 0.026], [-x + 0.026, y1 - 0.026, x - 0.026, y1]]) b.box('stucco', a, p, z, d, q, z + 0.018, c, 'ZxXYy'); };

export function temple(X) {
  const k = new Kit('temple', X, 108), b = k.b; b.at(43, 71.4, 0, 3.1);
  const x0 = -9.1, x1 = 8.2, z0 = -4.3, z1 = 4.3, P = 0.75, W0 = 2.05, WH = 2.75, WT = W0 + WH;
  // ---- granite platform with railed steps on three sides ----------------------------------------
  b.box('marble', -10.7, 0, -6.4, 12.2, P, 6.4, GR); b.cbox(-10.7, 0, -6.4, 12.2, P, 6.4); b.box('marble', -10.8, P - 0.1, -6.5, 12.3, P + 0.02, 6.5, '#5d605d'); b.box('marble', -10.5, P, -6.2, 12, P + 0.025, 6.2, '#6b6e6b', 'Y');
  const st = (x, z, deg, w, c = '#6a6d6a') => { b.move(x, 0, z, deg); k.stairs('marble', -w / 2, w / 2, 0.35 * 4, 0, P, 0.35, 4, c); for (const s of [-w / 2 + 0.05, w / 2 - 0.05]) k.railing('metal', [[s, 0, 1.4], [s, P, 0], [s, P, -0.9]], { color: '#9ba0a3', h: 0.85, gap: 0, rails: [0.45] }); b.pop(); }; st(12.2, 0, 90, 4.0, '#bb946b'); b.box('paint', 13.75, 0.1, -1.0, 14.95, 0.125, 1.0, '#4d4642', 'YxXzZ'); for (const [x, z, s] of [[12.8, 4.2, 1], [12.75, 5.5, 0.85], [12.8, -4.3, 0.9], [12.75, -5.6, 1]]) k.potted(x, 0, z, 1, s); // sandstone front steps, door mat, potted plants
  st(0.6, 6.4, 0, 1.8); st(0.6, -6.4, 180, 1.8);
  // ---- moulded base, walls, cornice -----------------------------------------------------------------
  ring(b, 'stucco', x0, z0, x1, z1, [[0.62, P], [0.62, P + 0.24], [0.5, P + 0.25], [0.5, P + 0.42], [0.38, P + 0.43], [0.46, P + 0.52], [0.48, P + 0.6], [0.44, P + 0.7], [0.3, P + 0.75], [0.2, P + 0.76, 0.75], [0.2, P + 0.9, 0.75], [0.34, P + 0.92], [0.34, P + 1.04], [0.22, P + 1.06], [0.22, P + 1.18], [0, P + 1.3]], ST, { 0: [9.45 - 0.62, 9.45 + 0.62], 1: [4.3 - 1.25, 4.3 + 1.25], 2: [17.3 - 9.45 - 0.62, 17.3 - 9.45 + 0.62] }); b.cbox(x0 - 0.5, P, z0 - 0.5, x1 + 0.3, WT + 1.4, z1 + 0.5);
  const wallSide = (len, spec) => { const holes = spec.wins.map((x) => ({ x0: x - 0.42, x1: x + 0.42, y0: 0.35, y1: 2.0 })); if (spec.door !== undefined) holes.push({ x0: spec.door - 0.62, x1: spec.door + 0.62, y0: -1.25, y1: 1.95 }); k.facade(0, -1.3, len, WH + 0.1, spec.wins.map((x) => ({ x, y: 0.35, w: 0.84, h: 1.65, t: 'plain', cell: 'doorGrille', d: 0.3, sill: 0, lit: false, color: '#8a7468' })).concat(spec.door !== undefined ? [{ x: spec.door, y: -1.25, w: 1.24, h: 3.2, t: 'plain', cell: 'doorWood', d: 0.35, sill: 0, lit: false, color: '#3b2a20' }] : []), { mat: 'stucco', color: ST, depth: 0.32, reveal: ST2 }); void holes;
    for (const x of spec.wins) { b.quad('paint', [x - 0.42, 0.35, -0.24], [x + 0.42, 0.35, -0.24], [x + 0.42, 2.0, -0.24], [x - 0.42, 2.0, -0.24], '#c3c8ca'); for (const u of [-0.2, 0.2]) b.box('stucco', x + u - 0.03, 0.35, -0.24, x + u + 0.03, 2.0, -0.17, ST2, 'ZxX'); }
    for (const x of spec.cols) pilaster(b, x, 0, WH, 0.3, 0.2); for (const x of spec.niche || []) { b.box('stucco', x - 0.36, 0.1, 0, x + 0.36, 0.22, 0.22, ST3); b.box('stucco', x - 0.3, 0.22, 0, x + 0.3, 1.5, 0.02, '#a67b66', 'Z'); pilaster(b, x - 0.34, 0.2, 1.4, 0.12, 0.14, ST3); pilaster(b, x + 0.34, 0.2, 1.4, 0.12, 0.14, ST3); kudu(b, x, 1.6, 0.08, 0.3, ST3); }
    if (spec.door !== undefined) { const d = spec.door; for (const [u, v] of [[d - 0.84, d - 0.61], [d + 0.61, d + 0.84]]) { b.box('stucco', u, -1.3, -0.37, v, 0.03, 0.64, ST, 'ZxXY'); b.box('stucco', u, 0.03, -0.37, v, 2.0, 0.16, ST3, 'ZxX'); } b.box('stucco', d - 0.94, 1.94, -0.37, d + 0.94, 2.1, 0.22, ST3); b.box('stucco', d - 1.0, 2.1, 0, d + 1.0, 2.2, 0.3, ST); b.box('marble', d - 0.62, -1.3, -0.37, d + 0.62, -1.18, 0.7, '#7a7d79', 'ZY'); } };
  const LX = x1 - x0, LZ = z1 - z0, south = { cols: [0.35, 1.25, 2.5, 3.6, 4.8, 6.0, 7.1, 8.3, 10.6, 11.7, 12.8, 13.9, 15, 16.1, 17], wins: [1.9, 4.2, 6.55, 12.25, 14.45], door: 9.45, niche: [5.4, 13.35] };
  b.move(x0, W0, z1); wallSide(LX, south); b.pop(); b.move(x1, W0, z0, 180); wallSide(LX, { ...south, cols: south.cols.map((c) => LX - c), wins: south.wins.map((c) => LX - c), door: LX - south.door, niche: south.niche.map((c) => LX - c) }); b.pop(); b.move(x0, W0, z0, -90); wallSide(LZ, { cols: [0.35, 1.3, 2.6, 6.0, 7.3, 8.25], wins: [], niche: [4.3, 1.95, 6.65] }); b.pop(); b.move(x1, W0, z1, 90); wallSide(LZ, { cols: [0.35, 1.3, 2.2, 6.4, 7.3, 8.25], wins: [], niche: [] }); b.pop();
  // kapota cornice with dentils and kudus
  ring(b, 'stucco', x0, z0, x1, z1, [[0, WT], [0.24, WT + 0.02], [0.24, WT + 0.12], [0.1, WT + 0.13, 0.7], [0.1, WT + 0.26, 0.7], [0.5, WT + 0.3], [0.7, WT + 0.34], [0.74, WT + 0.4], [0.72, WT + 0.5], [0.6, WT + 0.78], [0.42, WT + 1.02], [0.2, WT + 1.12], [0.2, WT + 1.18], [0.32, WT + 1.2], [0.32, WT + 1.3], [0.14, WT + 1.33], [0.14, WT + 1.4], [-0.6, WT + 1.42]], ST);
  const edge = (L, fn) => { const n = Math.round(L / 0.36); for (let i = 0; i < n; i++) fn((i + 0.5) * L / n, i); }; const sides = [[x0, z1, 0, LX], [x1, z0, 180, LX], [x0, z0, -90, LZ], [x1, z1, 90, LZ]];
  for (const [x, z, r, L] of sides) { b.move(x, WT, z, r); edge(L, (u) => b.box('stucco', u - 0.08, 0.13, 0.08, u + 0.08, 0.27, 0.34, ST3, 'ZxXy')); const n = Math.round(L / 0.8); for (let i = 0; i < n; i++) { b.tilt((i + 0.5) * L / n, 0.42, i % 3 === 2 ? 0.77 : 0.74, i % 3 === 2 ? -0.42 : -0.24); if (i % 3 === 2) { b.box('stucco', -0.27, 0.06, -0.1, 0.27, 0.52, 0.0, ST2, 'ZxXYy'); frame(b, 0.31, 0.02, 0.56, -0.02, ST3); } else kudu(b, 0, 0, 0, 0.36, i & 1 ? ST : ST3); b.pop(); } b.pop(); }
  k.b.flat('stucco', [[x0, -z1], [x1, -z1], [x1, -z0], [x0, -z0]], WT + 1.4, ST2);
  // hara: garland of little shrines along the roof edge
  const hy = WT + 1.4, row = (from, to, list, fn) => { const W = (u) => (u[0] === 'k' ? u[1] * 1.18 : u[1] * 0.92 + 0.234), gap = (to - from - list.reduce((a, u) => a + W(u), 0)) / (list.length + 1); let x = from + gap; for (const u of list) { fn(u, x + W(u) / 2); x += W(u) + gap; } }, put = (u, x, z) => (u[0] === 'k' ? kuta(b, x, hy, z, u[1], 0.2) : shala(b, x, hy, z, 0.9, u[1], 0.24));
  for (const z of [z0 + 0.4, z1 - 0.4]) { for (const x of [x0 + 0.4, x1 - 0.4]) kuta(b, x, hy, z, 1.12, 0.2); row(x0 + 1.06, x1 - 1.06, [['k', 0.86], ['s', 1.95], ['k', 0.86], ['s', 1.95], ['k', 0.86], ['s', 1.95], ['k', 0.86], ['s', 1.95], ['k', 0.86]], (u, x) => put(u, x, z)); }
  b.move(x0 + 0.4, 0, 0, 90); row(-3.24, 3.24, [['k', 0.86], ['s', 3.4], ['k', 0.86]], (u, x) => put(u, x, 0)); b.pop();
  // ---- vimana: eight diminishing storeys, heights and widths measured from photographs ----------------------
  const cx = -4.7; let y = hy, w = 3.28; const tiers = 8; b.cbox(cx - w, y, -w, cx + w, y + 0.4, w);
  b.box('stucco', cx - w, y, -w, cx + w, y + 0.4, w, ST2); y += 0.4;
  const solid = (a, c, d, y0, y1) => k.mass([[a, -d], [c, -d], [c, d], [a, d]], y0, y1); solid(x0 - 0.3, x1 + 0.3, z1 + 0.3, 4, hy + 1.2); solid(x1, x1 + 3.4, 2.7, 4.3, 9); // nobody flies through the shrine
  for (let t = 0; t < tiers; t++) {
    const h = 1.3 - t * 0.075, in2 = 0.299 * h - 0.045; solid(cx - w, cx + w, w, y, y + h + (t === tiers - 1 ? 2.4 : 0.5)); b.cbox(cx - w, y, -w, cx + w, y + h, w); b.box('stucco', cx - w + 0.16, y, -w + 0.16, cx + w - 0.16, y + h * 0.62, w - 0.16, ST2, 'xXzZ'); const s = Math.max(0.4, 0.88 - t * 0.066), nM = Math.max(1, Math.round((w * 2 - s * 1.6) / (s * 1.25)));
    ring(b, 'stucco', cx - w + 0.16, -w + 0.16, cx + w - 0.16, w - 0.16, [[0.02, y], [0.12, y + 0.04], [0.02, y + 0.12]], ST3); ring(b, 'stucco', cx - w + 0.16, -w + 0.16, cx + w - 0.16, w - 0.16, [[0, y + h * 0.58], [0.2, y + h * 0.62], [0.3, y + h * 0.68], [0.28, y + h * 0.76], [0.1, y + h * 0.9], [-in2, y + h * 0.94]], ST);
    for (let r = 0; r < 4; r++) { b.move(cx, 0, 0, r * 90); const nP = Math.max(4, Math.round(w * 2 / 0.42)); for (let i = 0; i <= nP; i++) { const u = -w + 0.22 + (w * 2 - 0.44) * i / nP; b.box('stucco', u - 0.05, y + 0.1, w - 0.16, u + 0.05, y + h * 0.58, w - 0.07, ST3, 'ZxX'); } b.move(0, 0, w + 0.12); kudu(b, 0, y + h * 0.62, 0, 0.24 - t * 0.012, ST3); for (const u of [-w * 0.55, w * 0.55]) kudu(b, u, y + h * 0.64, -0.02, 0.17, ST); b.pop();
      if (t < tiers - 1) { const zz = w - s * 0.42; kuta(b, w - s * 0.5, y + h * 0.93 - 0.02, zz, s * 0.86); for (let i = 0; i < nM; i++) { const u = (i - (nM - 1) / 2) * s * 1.3; if (Math.abs(u) < w - s * 1.1) (i === (nM - 1) / 2 ? shala(b, u, y + h * 0.93 - 0.02, zz, s * 0.86, s * 1.35) : kuta(b, u, y + h * 0.93 - 0.02, zz, s * 0.76)); } } b.pop(); }
    y += h * 0.94; w -= in2 + 0.045;
  }
  // neck, ribbed dome and gilded finial
  b.box('stucco', cx - w * 0.92, y - 0.1, -w * 0.92, cx + w * 0.92, y + 0.14, w * 0.92, ST3); b.lathe('stucco', cx, 0, [[w * 0.84, y + 0.14], [w * 0.78, y + 0.2], [w * 0.78, y + 0.42], [w * 1.0, y + 0.47], [w * 1.1, y + 0.55], [w * 1.11, y + 0.68], [w * 1.04, y + 0.84], [w * 0.85, y + 1.0], [w * 0.5, y + 1.11], [w * 0.2, y + 1.15]], 36, ST, { flute: 0.05, flutes: 12 }); for (let r = 0; r < 4; r++) { b.move(cx, 0, 0, r * 90); kudu(b, 0, y + 0.44, w * 1.02, 0.24, ST3); b.pop(); }
  b.lathe('gold', cx, 0, [[0.14, y + 1.12], [0.17, y + 1.17], [0.075, y + 1.21], [0.14, y + 1.29], [0.15, y + 1.36], [0.1, y + 1.45], [0.035, y + 1.49], [0.055, y + 1.54], [0.001, y + 1.76]], 14, '#8d7440');

  // ---- eastern porch ----------------------------------------------------------------------------------------
  const px = x1 + 2.3; for (const z of [-1.88, 1.88]) {
    b.box('stucco', px - 0.42, P, z - 0.42, px + 0.42, P + 0.5, z + 0.42, ST3); b.box('stucco', px - 0.33, P + 0.5, z - 0.33, px + 0.33, 4.6, z + 0.33, ST, 'xXzZ'); b.cbox(px - 0.4, P, z - 0.4, px + 0.4, 5, z + 0.4); for (const [a, c] of [[P + 0.62, 2.3], [2.62, 3.25], [3.72, 4.5]]) for (const r of [0, 90, 180, 270]) { b.move(px, 0, z, r); b.box('stucco', -0.25, a, 0.33, 0.25, c, 0.36, ST3, 'ZxXYy'); b.pop(); } for (const yy of [2.4, 3.42]) b.box('stucco', px - 0.38, yy, z - 0.38, px + 0.38, yy + 0.12, z + 0.38, ST3);
    for (const r of [0, 90, 180, 270]) { // carved panels: scrollwork below, a flower in the middle, scrollwork under the capital
      b.move(px, 0, z, r); const F = 0.361; for (const [a, c] of [[P + 0.62, 2.3], [2.62, 3.25], [3.72, 4.5]]) frame(b, 0.25, a, c, F - 0.001, ST3); scrolls(b, P + 0.66, 2.26, F, ST); scrolls(b, 3.76, 4.46, F, ST);
      for (let i = 0; i < 8; i++) leaf(b, Math.cos(i * Math.PI / 4) * 0.045, 2.935 + Math.sin(i * Math.PI / 4) * 0.045, i * Math.PI / 4, 0.155, 0.1, F, ST); b.sphere('stucco', 0, 2.935, F, 0.05, 10, ST3, 1, 1, 0.6); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) leaf(b, u * 0.215, 2.935 + v * 0.27, Math.atan2(-v, -u), 0.1, 0.06, F, ST); b.pop();
    }
    const s = Math.sign(z); b.lathe('stucco', px + 0.12, z - s * 0.42, [[0.11, P + 0.5], [0.11, P + 0.64], [0.075, P + 0.7], [0.066, P + 0.85], [0.062, 2.42], [0.082, 2.46], [0.082, 2.52], [0.06, 2.56], [0.056, 3.12], [0.078, 3.17], [0.105, 3.27], [0.06, 3.35], [0.06, 3.4], [0.13, 3.5], [0.13, 3.58]], 12, ST3); b.box('stucco', px - 0.04, 3.58, z - s * 0.42 - 0.15, px + 0.28, 3.7, z - s * 0.42 + 0.15, ST3); b.cbox(px + 0.03, P, z - s * 0.42 - 0.1, px + 0.21, 3.5, z - s * 0.42 + 0.1); b.tube('stucco', [[px, 4.35, z - s * 0.3], [px, 4.5, z - s * 0.62], [px, 4.42, z - s * 0.86], [px, 4.18, z - s * 0.92], [px, 4.02, z - s * 0.84]], [0.2, 0.19, 0.15, 0.1, 0.05], 8, ST3); b.sphere('stucco', px, 4.42, z - s * 0.45, 0.26, 10, ST);
    b.box('stucco', x1, 4.3, z - 0.2, px, 4.6, z + 0.2, ST);
  }
  // curved canopy with carved swags hanging round it
  ring(b, 'stucco', x1 + 0.4, -2.12, px + 0.45, 2.12, [[0.8, 4.42], [0.88, 4.47], [0.87, 4.56], [0.745, 4.7], [0.436, 5.34], [0.34, 5.5], [0.16, 5.6], [-0.6, 5.63]], ST3); b.quad('stucco', [x1, 4.47, -2.92], [px + 1.25, 4.42, -2.92], [px + 1.25, 4.42, 2.92], [x1, 4.47, 2.92], '#e2bfa8'); b.quad('stucco', [x1 - 0.5, 5.615, 2.3], [px + 0.5, 5.615, 2.3], [px + 0.5, 5.615, -2.3], [x1 - 0.5, 5.615, -2.3], ST2);
  for (const [x, z, r, L, n] of [[px + 0.45, 0, 90, 4.8, 6], [(x1 + px + 0.85) / 2, 2.12, 0, 2.7, 3], [(x1 + px + 0.85) / 2, -2.12, 180, 2.7, 3]]) { b.move(x, 0, z, r); for (let i = 0; i < n; i++) { const c = L / n, h = c * 0.37; b.tilt((i - (n - 1) / 2) * c, 4.7, 0.75, -0.45); carve(b, [[-1, 0.62], [-1, 0.42], [-1, 0.28], [-0.93, 0.19], [-0.74, 0.125], [-0.42, 0.105], [0, 0.1], [0.42, 0.105], [0.74, 0.125], [0.93, 0.19], [1, 0.28], [1, 0.42], [1, 0.62]].map(([u, v]) => [u * h, v]), 0.06, 0.03, 0, ST); if (i < n - 1) leaf(b, c / 2, 0.6, -Math.PI / 2, 0.36, 0.09, 0, ST); b.pop(); } b.pop(); }
  // doorway, bell, garlands
  b.move(x1 + 0.02, P, 0, 90); b.cbox(-1.3, 0, -0.35, 1.3, 3.6, 0.08); k.pane('doorWood', -0.95, 0.16, 0.95, 3.4, 0.02, { lit: false, color: '#17100c' }); for (const [w, h, c] of [[0.7, 1.05, '#1c0d05'], [0.42, 0.8, '#4a2309'], [0.16, 0.42, '#b5661c']]) b.quad('tube', [-w, 1.75 - h * 0.7, 0.03 + (0.8 - w) * 0.05], [w, 1.75 - h * 0.7, 0.03 + (0.8 - w) * 0.05], [w, 1.75 + h * 0.6, 0.03 + (0.8 - w) * 0.05], [-w, 1.75 + h * 0.6, 0.03 + (0.8 - w) * 0.05], c); for (const s of [-1.1, 0.95]) b.box('wood', s, 0.16, 0, s + 0.15, 3.45, 0.34, '#8a6248'); b.box('wood', -1.1, 3.4, 0, 1.1, 3.55, 0.36, '#8a6248');
  for (const s of [-1.42, 1.1]) { b.box('stucco', s, 0, 0, s + 0.32, 3.72, 0.66, ST3, 'ZxXY'); b.cbox(s, 0, 0, s + 0.32, 3.7, 0.66); scrolls(b, 0.3, 3.5, 0.661, ST, 0.62, s + 0.16); } b.box('stucco', -1.52, 3.55, 0, 1.52, 3.86, 0.72, ST3); b.box('stucco', -1.6, 3.82, 0, 1.6, 3.94, 0.8, ST); b.solid('marble', -1.1, 0.02, 0, 1.1, 0.16, 0.8, '#7a7d79'); b.box('paint', -0.7, 0.03, 0.92, 0.7, 0.05, 1.5, '#2f7d4f'); for (const g of [-1, 1]) for (let i = 0; i < 3; i++) { const u = g * (0.13 + i * 0.27), w = g * (0.42 + i * 0.27), A = Math.min(u, w), B = Math.max(u, w), z = 0.22 + (i % 2) * 0.025; b.quad('dark', [A, 0.2, z], [B, 0.2, z], [B, 3.38, z], [A, 3.38, z], ['#1d2123', '#272c2e', '#212527'][i]); for (let j = 0; j < 2; j++) { const x = A + 0.05 + j * 0.13, L = 0.3 + ((i * 3 + j * 5 + (g > 0 ? 2 : 0)) % 5) * 0.2; b.quad('dark', [x + 0.012, 3.37 - L, z + 0.012], [x + 0.02, 3.37 - L, z + 0.012], [x + 0.034, 3.37, z + 0.012], [x, 3.37, z + 0.012], '#98a2a5'); } } for (let i = 0; i <= 22; i++) { const u = i / 22, x = -1.25 + u * 2.5, yy = 3.5 - Math.abs(Math.sin(u * Math.PI * 3)) * 0.34; b.sphere('paint', x, yy, 0.76, 0.075, 7, i & 1 ? '#f0a020' : '#e8651d'); } b.pop();
  b.move(px - 0.55, 0, 0); b.cyl('gold', 0, 0, 0.012, 4.0, 4.55, 5, GOLD, false); b.lathe('gold', 0, 0, [[0.19, 3.62], [0.17, 3.66], [0.12, 3.78], [0.1, 3.92], [0.04, 4.0], [0.001, 4.02]], 14, GOLD); b.sphere('gold', 0, 3.6, 0, 0.04, 8, GOLD); b.pop();
  // niche above the porch with the gilded Ganesha
  const ny = 5.72, nx = x1 + 2.55, tier = (y, h, xa, xb, hz) => {
    b.box('stucco', xa, y, -hz, xb, y + h, hz, ST2, 'xXzZ'); ring(b, 'stucco', xa, -hz, xb, hz, [[0.02, y], [0.1, y + 0.05], [0.02, y + 0.13]], ST3); ring(b, 'stucco', xa, -hz, xb, hz, [[0, y + h - 0.1], [0.16, y + h - 0.05], [0.24, y + h + 0.02], [0.2, y + h + 0.14], [0.02, y + h + 0.25], [-0.4, y + h + 0.28]], ST);
    for (const [x, z, r, L] of [[xa, hz, 0, xb - xa], [xb, -hz, 180, xb - xa], [xb, hz, 90, hz * 2], [xa, -hz, -90, hz * 2]]) { b.move(x, 0, z, r); const n = Math.round(L / 0.36); for (let i = 0; i <= n; i++) b.box('stucco', 0.06 + (L - 0.12) * i / n - 0.055, y + 0.12, 0, 0.06 + (L - 0.12) * i / n + 0.055, y + h - 0.08, 0.09, ST3, 'ZxX'); for (let i = 0; i < Math.round(L / 0.9); i++) kudu(b, (i + 0.5) * L / Math.round(L / 0.9), y + h - 0.06, 0.2, 0.17, ST3); b.pop(); }
  };
  tier(5.6, 1.05, x1 - 0.5, nx - 0.86, 2.0); tier(6.9, 0.9, x1 - 0.2, nx - 0.95, 1.45); b.move((x1 - 0.2 + nx - 0.95) / 2, 0, 0, 90); shala(b, 0, 8.06, 0, 1.05, 2.3); b.pop();
  for (const z of [-1.72, 1.72]) for (const [x, y, q] of [[nx - 1.15, 6.88, 0.74], [x1 + 0.05, 6.88, 0.7], [nx - 0.42, 5.6, 0.84]]) kuta(b, x, y, z * (y < 6 ? 1.06 : 1), q, y < 6 ? 0.2 : 0.06); for (const z of [-2.72, 2.72]) kuta(b, x1 - 0.4, hy, z, 0.8, 0.24);
  b.box('stucco', nx - 0.88, ny, -1.25, nx - 0.6, ny + 2.3, 1.25, '#e0b8a2'); for (const z of [-1.18, 1.18]) { b.box('stucco', nx - 0.86, ny, z - 0.15, nx - 0.25, ny + 2.28, z + 0.15, ST3, 'XzZ'); b.box('stucco', nx - 0.9, ny + 1.86, z - 0.2, nx - 0.19, ny + 2.02, z + 0.2, ST); } b.box('stucco', nx - 0.95, ny + 2.25, -1.48, nx - 0.1, ny + 2.45, 1.48, ST3); b.box('stucco', nx - 0.95, ny + 2.45, -1.36, nx - 0.2, ny + 2.6, 1.36, ST); for (const a of [90, -90]) { b.move(nx - 0.5, ny + 2.55, 0, a); kudu(b, 0, 0, 0, 0.62, ST3); b.pop(); }
  b.box('stucco', nx - 0.7, ny - 0.12, -1.42, nx + 0.3, ny + 0.16, 1.42, ST3); ganesha(b, nx - 0.24, ny + 0.16, 0);
  // lights wrapped round the porch, shoe rack, tap block and tank stand in the forecourt
  b.pop(); X.lamps.push([54.6, 3.9, -72, 0.42]); X.lamps.push([56.4, 7.0, -72.1, 0.34]);
  b.at(54.6, 82.2, 0, -87); shoe(b); b.pop(); b.at(42.4, 81.6, 0, 180); b.solid('tile', -1.6, 0, -0.5, 1.6, 1.15, 0.5, '#f0f1ee'); b.box('metal', -1.4, 0.9, 0.5, 1.4, 0.94, 0.95, '#c4c8c8'); for (let i = 0; i < 4; i++) b.box('metal', -1.1 + i * 0.7, 1.15, 0.2, -1.05 + i * 0.7, 1.4, 0.5, '#d5d9d9'); b.pop(); k.tank(42.4, 82.2, 1.15, 0.72, 1.35);
  b.at(33.0, 74, P); b.cbox(-0.21, 0, -2, 0.35, 1.5, 0); for (const z of [0, 1.1]) { b.box('paint', -0.2, 0, -z - 0.9, 0.35, 1.5, -z, '#d9dad4'); b.box('paint', -0.21, 0.4, -z - 0.8, -0.2, 1.3, -z - 0.1, '#7d807b', 'x'); } b.pop();
  return k.done();
}

/** Seated Ganesha in relief, simplified but kept in proportion and treated with respect. */
function ganesha(b, x, y, z) {
  b.move(x, y, z, 90); const G = GOLD, m = 'gold'; b.box(m, -0.62, 0, -0.3, 0.62, 0.16, 0.34, G); b.box(m, -0.54, 0.16, -0.26, 0.54, 0.26, 0.28, G);
  b.sphere(m, 0, 0.72, 0, 0.36, 16, G, 1.05, 1, 0.8); b.sphere(m, 0, 1.0, -0.02, 0.27, 14, G, 0.9); b.sphere(m, 0, 1.36, 0.06, 0.24, 16, G, 1.02); for (const s of [-1, 1]) { b.sphere(m, s * 0.29, 1.36, 0.0, 0.18, 12, G, 1.15, 1, 0.28); b.tube(m, [[s * 0.2, 0.42, 0.1], [s * 0.52, 0.38, 0.24], [s * 0.2, 0.33, 0.36]], [0.17, 0.14, 0.08], 9, G); b.sphere(m, s * 0.52, 0.38, 0.24, 0.14, 9, G); b.tube(m, [[s * 0.26, 1.08, 0], [s * 0.52, 0.96, 0.08], [s * 0.6, 1.22, 0.16]], [0.09, 0.08, 0.05], 8, G); b.sphere(m, s * 0.52, 0.96, 0.08, 0.08, 8, G); b.tube(m, [[s * 0.24, 1.0, 0.06], [s * 0.42, 0.78, 0.22], [s * 0.34, 0.7, 0.4]], [0.09, 0.075, 0.05], 8, G); b.sphere(m, s * 0.6, 1.27, 0.16, 0.07, 8, G); b.sphere(m, s * 0.09, 1.42, 0.275, 0.025, 6, '#3a2208'); b.tube(m, [[s * 0.12, 1.24, 0.24], [s * 0.16, 1.18, 0.34]], [0.035, 0.012], 6, '#f3ead2'); }
  b.tube(m, [[0, 1.32, 0.26], [0, 1.16, 0.35], [0.02, 0.98, 0.38], [0.1, 0.84, 0.39], [0.2, 0.8, 0.4], [0.24, 0.88, 0.4]], [0.12, 0.1, 0.085, 0.07, 0.055, 0.04], 10, G); b.lathe(m, 0, 0.03, [[0.25, 1.5], [0.26, 1.56], [0.2, 1.6], [0.21, 1.68], [0.14, 1.74], [0.14, 1.82], [0.06, 1.9], [0.07, 1.96], [0.001, 2.06]], 14, G); b.tube(m, Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 12; return [Math.cos(a) * 0.3, 0.98 - Math.sin(a) * 0.26, 0.26]; }), 0.03, 6, '#e8651d');
  for (let i = 0; i <= 20; i++) { const a = -0.35 + (Math.PI + 0.7) * i / 20; b.sphere(m, Math.cos(a) * 0.82, 1.05 + Math.sin(a) * 0.92, -0.2, 0.075, 7, G); } b.pop();
}
function shoe(b) { b.solid('wood', -1, 0, -0.2, -0.95, 1.3, 0.2, '#6b4630'); b.solid('wood', 0.95, 0, -0.2, 1, 1.3, 0.2, '#6b4630'); const c = ['#3a3a40', '#8a4b2f', '#c9c4b8', '#2f4f7a', '#a03a3a']; for (let j = 0; j < 4; j++) { b.box('wood', -0.95, 0.1 + j * 0.38, -0.2, 0.95, 0.14 + j * 0.38, 0.2, '#7a5238'); if (j < 3) for (let i = 0; i < 6; i++) if ((i * 7 + j * 3) % 5) for (const s of [0, 0.12]) b.box('paint', -0.85 + i * 0.3 + s, 0.14 + j * 0.38, -0.12, -0.75 + i * 0.3 + s, 0.22 + j * 0.38, 0.14, c[(i + j * 2) % 5]); } }
