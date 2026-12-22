import { Kit, P, shade, inset } from '../kit.js';
import { ccw, rng } from '../../engine/util.js';
import { medallion, noticeArt } from './ab1.js';
import { BOUNDARY } from '../../data/layout.js';
import { drawPlan, LEGEND } from '../../data/plan.js';

const PK = '#efd0be', PK2 = '#e0b9a5', PK3 = '#f8e2d4', IRON = '#5e2f31', TAN = '#c79b7d', LET = '#8d5f50';

/** Hipped roof over any convex plan. */
export function hip(b, ring, y0, y1, over, mat, color, fascia = 0.16) {
  const R = inset(ring, -over), n = R.length, c = [R.reduce((s, p) => s + p[0], 0) / n, R.reduce((s, p) => s + p[1], 0) / n];
  for (let i = 0; i < n; i++) { const A = R[i], B = R[(i + 1) % n]; b.tri(mat, [A[0], y0 + fascia, -A[1]], [B[0], y0 + fascia, -B[1]], [c[0], y1, -c[1]], color); b.quad('paint', [A[0], y0, -A[1]], [B[0], y0, -B[1]], [B[0], y0 + fascia, -B[1]], [A[0], y0 + fascia, -A[1]], shade(color, 0.8)); }
  b.flat('plaster', R, y0, '#d9c8b8', [], false);
}
/** Guard room with chamfered corners, cream sliding windows and a maroon base. */
function guard(k, ring, H, o = {}) {
  const b = k.b, R = ccw(ring); for (let i = 0; i < R.length; i++) { const L = b.wall(R[i], R[(i + 1) % R.length]), c = L / 2, door = i === o.door, win = !door && L > 1.6 && !(o.blind || []).includes(i); k.facade(0, 0, L, H, win ? [{ x: c, y: 1.15, w: Math.min(1.5, L - 0.7), h: 1.25, t: 'plain', cell: 'cream', d: 0.14, sillC: '#8d5a50' }] : door ? [{ x: c, y: 0.12, w: Math.min(1, L - 0.3), h: 2.15, t: 'plain', cell: 'doorSteel', d: 0.12, sill: 0, lit: false }] : [], { mat: 'panel', color: o.c || TAN }); b.cbox(0, 0, -0.3, L, H, 0); k.band(0, L, 0, 0.32, 0.05, '#7f4a42'); k.stain(0, L, H - 0.1, 0.9); if (o.sign && i === o.sign[0]) k.board('g' + o.sign[1], c + (o.sx ?? 1.1), 1.5, c + (o.sx ?? 1.1) + 0.62, 2.12, 0.04, 128, (g, w, h) => { g.fillStyle = '#6d3029'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e9d6c2'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#f7ece0'; g.textAlign = 'center'; g.font = '700 34px Arial'; g.fillText('GATE', w / 2, 54); g.fillText(o.sign[1], w / 2, 98); }, { back: '#552520' }); b.pop(); }
  hip(b, R, H - 0.04, H + 1.0, 0.7, 'rib', '#a8655a');
}
/** Wrought-iron leaf: hinge at x = 0, opening along +x. */
export function ironLeaf(b, w, h, c = IRON) {
  const B = (x0, y0, x1, y1, d = 0.025) => b.box('paint', x0, y0, -d, x1, y1, d, c); B(0, 0.06, 0.07, h, 0.035); B(w - 0.07, 0.06, w, h, 0.035); for (const y of [0.08, 0.72, 0.98, h - 0.62, h - 0.36]) B(0.07, y, w - 0.07, y + 0.055);
  const n = Math.round((w - 0.14) / 0.115); for (let i = 1; i < n; i++) { const x = 0.07 + (w - 0.14) * i / n, top = h - 0.12 + Math.sin(Math.PI * i / n) * 0.12; b.box('paint', x - 0.011, 0.1, -0.011, x + 0.011, top, 0.011, c, 'xXzZ'); b.box('paint', x - 0.028, top - 0.02, -0.012, x + 0.028, top + 0.03, 0.012, c, 'xXzZY'); b.tri('paint', [x - 0.028, top + 0.03, 0], [x + 0.028, top + 0.03, 0], [x, top + 0.15, 0], c); b.tri('paint', [x + 0.028, top + 0.03, 0], [x - 0.028, top + 0.03, 0], [x, top + 0.15, 0], c); }
  const circ = (x, y, r) => { const p = []; for (let i = 0; i <= 12; i++) p.push([x + Math.cos(i * Math.PI / 6) * r, y + Math.sin(i * Math.PI / 6) * r, 0]); b.tube('paint', p, 0.012, 4, c); }; const m = Math.round(w / 0.3); for (let i = 0; i < m; i++) { circ((i + 0.5) * w / m, 0.865, 0.1); circ((i + 0.5) * w / m, h - 0.475, 0.085); }
}

export function gate1(X) {
  const k = new Kit('gate1', X, 501), b = k.b, L = b.wall([99.2, -105.5], [99.2, -96.1]), H = 6.3, W = 1.9;
  const pilaster = (x, z, s) => { // fluted, with a leafy capital
    b.box('plaster', x - 0.36, 1.45, Math.min(z, z + s * 0.1), x + 0.36, 5.5, Math.max(z, z + s * 0.1), PK); for (let i = 0; i < 6; i++) { const u = x - 0.3 + i * 0.12; const z1 = z + s * 0.1; b.box('plaster', u - 0.034, 1.62, Math.min(z1, z1 + s * 0.055), u + 0.034, 5.36, Math.max(z1, z1 + s * 0.055), PK3, s > 0 ? 'ZxXYy' : 'zxXYy'); }
    const q = (w, y0, y1, d, c = PK) => b.box('plaster', x - w, y0, Math.min(z, z + s * d), x + w, y1, Math.max(z, z + s * d), c); q(0.42, 1.4, 1.5, 0.2, PK3); q(0.4, 5.44, 5.52, 0.18, PK3); q(0.37, 5.52, 5.86, 0.17, PK2); q(0.46, 5.98, 6.06, 0.28, PK3); q(0.5, 6.06, 6.3, 0.24, PK);
    for (const u of [-0.24, 0, 0.24]) b.sphere('plaster', x + u, 5.7, z + s * 0.17, 0.11, 8, PK3, 1.4, 1, 0.6); for (const u of [-0.34, 0.34]) b.sphere('plaster', x + u, 5.94, z + s * 0.2, 0.1, 8, PK3);
  };
  for (const x0 of [0, L - W]) {
    const x1 = x0 + W, c = (x0 + x1) / 2; b.box('plaster', x0 - 0.16, 0, -0.86, x1 + 0.16, 0.34, 0.86, PK2, 'xXzZY'); b.box('plaster', x0 - 0.04, 0.34, -0.74, x1 + 0.04, 1.28, 0.74, PK, 'xXzZ'); b.box('plaster', x0 - 0.12, 1.28, -0.82, x1 + 0.12, 1.42, 0.82, PK3); b.box('plaster', x0 + 0.06, 1.42, -0.56, x1 - 0.06, H, 0.56, PK, 'xXzZ'); b.cbox(x0 - 0.1, 0, -0.8, x1 + 0.1, H, 0.8);
    for (const u of [c - 0.44, c + 0.44]) { pilaster(u, 0.56, 1); pilaster(u, -0.56, -1); for (const s of [1, -1]) { b.box('plaster', u - 0.3, 0.46, s > 0 ? 0.74 : -0.78, u + 0.3, 1.16, s > 0 ? 0.78 : -0.74, PK3, 'zZxXYy'); } } k.stain(x0 + 0.1, x1 - 0.1, 1.28, 0.6, 0.745);
  }
  k.board('ingate', 1.05, 3.05, 1.45, 3.5, 0.75, 96, (g, w, h) => { g.fillStyle = '#e8e4dc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a3a3a'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#26282c'; g.font = '700 58px Arial'; g.textAlign = 'center'; g.fillText('IN', w / 2, h * 0.68); }, { back: '#999' });
  // beam, dentils, sloping cornice
  b.box('plaster', -0.12, H, -0.66, L + 0.12, 7.45, 0.66, PK); b.box('plaster', -0.18, H - 0.02, -0.72, L + 0.18, H + 0.12, 0.72, PK3); b.box('plaster', -0.18, 7.3, -0.74, L + 0.18, 7.42, 0.74, PK3); for (let i = 0; i < 52; i++) for (const s of [1, -1]) b.box('plaster', -0.12 + i * (L + 0.24) / 52, 7.44, s > 0 ? 0.66 : -0.86, -0.02 + i * (L + 0.24) / 52, 7.58, s > 0 ? 0.86 : -0.66, PK3, 'zZxXy'); b.box('plaster', -0.16, 7.42, -0.68, L + 0.16, 7.6, 0.68, PK2);
  const slab = (o0, y0, o1, y1, c) => { const f = (o, y) => [[-0.12 - o, y, 0.66 + o], [L + 0.12 + o, y, 0.66 + o], [L + 0.12 + o, y, -0.66 - o], [-0.12 - o, y, -0.66 - o]], A = f(o0, y0), B = f(o1, y1); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.quad('plaster', A[i], A[j], B[j], B[i], c); } }; slab(0.1, 7.58, 0.42, 7.66, PK3); slab(0.42, 7.66, 0.42, 7.78, PK); slab(0.42, 7.78, 0.1, 8.22, PK3); slab(0.1, 8.22, 0.1, 8.32, PK2); slab(0.1, 8.32, -0.5, 8.34, PK3); b.quad('plaster', [-0.22, 7.58, -0.76], [L + 0.22, 7.58, -0.76], [L + 0.22, 7.58, 0.76], [-0.22, 7.58, 0.76], PK2); b.quad('plaster', [W - 0.1, H - 0.028, -0.7], [L - W + 0.1, H - 0.028, -0.7], [L - W + 0.1, H - 0.028, 0.7], [W - 0.1, H - 0.028, 0.7], PK2);
  k.letters('JSS UNIVERSITY', L / 2, 6.6, 0.46, { z: 0.68, color: LET, depth: 0.1, side: '#5c3b31', weight: 700, track: 7 }); b.move(L, 0, 0, 180); k.letters('JSS UNIVERSITY', L / 2, 6.6, 0.46, { z: 0.68, color: LET, depth: 0.1, side: '#5c3b31', weight: 700, track: 7 }); b.pop(); k.stain(0, L * 0.5, 7.3, 0.9, 0.67); k.stain(L * 0.5, L, 7.3, 0.9, 0.67);
  // attic: pedestals with pinnacles, balustrade and the round medallion
  const Y = 8.32; for (const x of [0.42, 1.42, L - 1.42, L - 0.42]) { b.box('plaster', x - 0.33, Y, -0.36, x + 0.33, Y + 0.72, 0.36, PK, 'xXzZ'); b.box('plaster', x - 0.41, Y + 0.72, -0.44, x + 0.41, Y + 0.84, 0.44, PK3); b.box('plaster', x - 0.3, Y + 0.84, -0.32, x + 0.3, Y + 0.93, 0.32, PK2); b.lathe('plaster', x, 0, [[0.16, Y + 0.93], [0.2, Y + 1.0], [0.09, Y + 1.1], [0.05, Y + 1.18], [0.001, Y + 1.34]], 10, PK3); }
  for (const [a, c] of [[1.75, L / 2 - 1.15], [L / 2 + 1.15, L - 1.75]]) { b.box('plaster', a, Y, -0.2, c, Y + 0.12, 0.2, PK2); b.box('plaster', a, Y + 0.62, -0.22, c, Y + 0.76, 0.22, PK3); const n = Math.round((c - a) / 0.26); for (let i = 0; i < n; i++) { const x = a + (i + 0.5) * (c - a) / n; b.lathe('plaster', x, 0, [[0.07, Y + 0.12], [0.1, Y + 0.24], [0.045, Y + 0.4], [0.05, Y + 0.52], [0.08, Y + 0.62]], 8, PK3); } }
  const R = 1.0, my = Y + 0.95, disc = []; for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; disc.push([L / 2 + Math.cos(a) * R * 1.12, my + Math.sin(a) * R * 1.12]); } b.box('plaster', L / 2 - 1.25, Y, -0.3, L / 2 + 1.25, Y + 0.42, 0.3, PK); b.extrude('plaster', disc, -0.18, 0.18, PK3, { side: PK2 }); for (let i = 1; i < 12; i++) { const a = Math.PI * (i / 12); b.beam('plaster', [L / 2 + Math.cos(a) * 1.1, my + Math.sin(a) * 1.1, 0], [L / 2 + Math.cos(a) * 1.36, my + Math.sin(a) * 1.36, 0], 0.07, 0.08, PK3); }
  const ringText = (g, w) => { g.fillStyle = '#efd9cb'; g.fillRect(0, 0, w, w); g.translate(w / 2, w / 2); g.strokeStyle = '#a97f6d'; g.lineWidth = 7; for (const r of [0.485, 0.34]) { g.beginPath(); g.arc(0, 0, w * r, 0, 7); g.stroke(); } g.fillStyle = '#8d5f50'; g.font = `700 ${w * 0.082}px Arial`; g.textAlign = 'center'; const t = 'JSS ACADEMY OF TECHNICAL EDUCATION', n = t.length; for (let i = 0; i < n; i++) { g.save(); g.rotate(-Math.PI * 0.78 + i / (n - 1) * Math.PI * 1.56); g.fillText(t[i], 0, -w * 0.385); g.restore(); } g.fillText('NOIDA', 0, w * 0.445); g.lineWidth = 9; for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); g.beginPath(); g.moveTo(0, -w * 0.13); g.quadraticCurveTo(w * 0.06, -w * 0.22, 0, -w * 0.31); g.quadraticCurveTo(-w * 0.06, -w * 0.22, 0, -w * 0.13); g.stroke(); g.restore(); } g.beginPath(); g.arc(0, 0, w * 0.09, 0, 7); g.fill(); };
  const mz = X.sign('gmed', 420, 420, ringText), fan = (z, s) => { b.move(L / 2, my, z, s > 0 ? 0 : 180); const n = 32, r = R, B = b.buf('sign'), c = [1, 1, 1], u = (x, y) => [mz.u0 + (mz.u1 - mz.u0) * (x / r * 0.5 + 0.5), mz.v0 + (mz.v1 - mz.v0) * (y / r * 0.5 + 0.5)], q = B.count; b.vert(B, 0, 0, 0, 0, 0, 1, ...u(0, 0), c); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r; b.vert(B, x, y, 0, 0, 0, 1, ...u(x, y), c); if (i) B.i.push(q, q + i, q + i + 1); } b.pop(); }; fan(0.19, 1); fan(-0.19, -1);
  // wicket beside the guard room, low wall with railing on the other side
  b.move(-2.3, 0, 0.05); ironLeaf(b, 2.25, 2.4); b.pop(); b.cbox(-2.3, 0, 0, 0, 2.4, 0.1);
  b.solid('panel', L, 0, -0.16, L + 3.0, 1.55, 0.16, TAN); b.box('plaster', L, 1.55, -0.2, L + 3.0, 1.66, 0.2, '#a98068'); b.quad('rails', [L, 1.66, 0], [L + 3.0, 1.66, 0], [L + 3.0, 2.95, 0], [L, 2.95, 0], IRON, [0, 0, 3, 0, 3, 1, 0, 1]); b.solid('panel', L + 2.75, 0, -0.5, L + 3.05, 2.7, 1.5, '#b98c70'); b.pop();
  // guard room on the south side
  b.at(99.2, -105.5, 0, 90); guard(k, [[-7.6, -1.7], [-3.4, -1.7], [-2.4, -0.7], [-2.4, 2.2], [-3.2, 3.0], [-7.6, 3.0]], 3.05, { door: 2, sign: [0, '1'], sx: 1.0 }); b.pop();
  X.lamps.push([99.2, 5.6, 100.8, 0.9]);
  // the two big leaves swing, so they are separate objects
  for (const s of [0, 1]) { const g = new Kit('gate1leaf' + s, X, 510 + s); ironLeaf(g.b, 2.78, 2.9); g.pivot = { p: [99.2, 0, s ? 98.0 + 0.02 : 103.6 - 0.02], shut: s ? -Math.PI / 2 : Math.PI / 2, open: s ? -Math.PI / 2 - 1.5 : Math.PI / 2 + 1.5, name: 'gate1' }; g.done(); }
  return k.done();
}

/** Plain campus gate: two square pillars, ball finials, iron leaves set ajar or shut. */
function plainGate(k, A, B, o = {}) {
  const b = k.b, L = b.wall(A, B), c = o.c || TAN, pw = 0.9, h = o.h || 3.3; for (const x of [0, L - pw]) { b.solid('panel', x, 0, -0.45, x + pw, h, 0.45, c); b.box('plaster', x - 0.1, h - 0.5, -0.55, x + pw + 0.1, h - 0.36, 0.55, P.maroonP); b.box('plaster', x - 0.14, h, -0.59, x + pw + 0.14, h + 0.16, 0.59, P.maroon); b.box('plaster', x + 0.16, h + 0.16, -0.29, x + pw - 0.16, h + 0.34, 0.29, c); b.sphere('plaster', x + pw / 2, h + 0.56, 0, 0.24, 12, P.maroonP); b.box('plaster', x - 0.05, 0, -0.5, x + pw + 0.05, 0.4, 0.5, P.maroonD); }
  const w = (L - pw * 2) / 2 - 0.03; b.move(pw + 0.02, 0, 0); ironLeaf(b, w, 2.5, o.iron); b.pop(); b.move(L - pw - 0.02, 0, 0, 180); ironLeaf(b, w, 2.5, o.iron); b.pop(); b.cbox(pw, 0, -0.05, L - pw, 2.5, 0.05); b.pop(); return L;
}

// Boundary: rubble-stone wall with railing along the public roads, plaster at the back ----------------------
const GAPS = [{ e: 1, y: [-395, -389.5] }, { e: 1, y: [-252.3, -243.1] }, { e: 1, y: [-113.6, -92.9] }, { e: 2, y: [-113.6, -92.9] }, { e: 3, y: [72.5, 75.5] }, { e: 5, y: [213.6, 222.0] }];
export function boundary(X) {
  const k = new Kit('boundary', X, 502), b = k.b, r = rng(77);
  BOUNDARY.forEach((A, e) => {
    const B = BOUNDARY[(e + 1) % BOUNDARY.length], T = Math.hypot(B[0] - A[0], B[1] - A[1]), at = (y) => (y - A[1]) / (B[1] - A[1]) * T, gs = GAPS.filter((g) => g.e === e).map((g) => g.y.map(at).sort((p, q) => p - q)).sort((p, q) => p[0] - q[0]);
    const stone = e >= 1 && e <= 6, rail = stone && e !== 3, H = e === 3 ? 2.7 : stone ? 2.2 : 2.4; b.wall(A, B); let s = 0; const runs = []; for (const g of gs) { if (g[0] > s) runs.push([s, g[0]]); s = Math.max(s, g[1]); } if (s < T) runs.push([s, T]);
    for (const [s0, s1] of runs) {
      const n = Math.max(1, Math.round((s1 - s0) / 3.4)), p = (s1 - s0) / n, m = stone ? 'stone' : 'plaster', c = stone ? '#c9c8c6' : '#cdb39c'; b.quad(m, [s0, 0, 0.18], [s1, 0, 0.18], [s1, H, 0.18], [s0, H, 0.18], c); b.quad(m, [s1, 0, -0.18], [s0, 0, -0.18], [s0, H, -0.18], [s1, H, -0.18], c); b.box('concrete', s0, H, -0.26, s1, H + 0.1, 0.26, stone ? '#a8a196' : '#a98872'); b.cquad([s0, 0, 0.18], [s1, 0, 0.18], [s1, 5, 0.18], [s0, 5, 0.18]); b.cquad([s1, 0, -0.18], [s0, 0, -0.18], [s0, 5, -0.18], [s1, 5, -0.18]);
      for (let i = 0; i <= n; i++) { const x = s0 + i * p; b.box(m, x - 0.24, 0, -0.3, x + 0.24, H + 0.1, 0.3, shade(c, 0.94), 'xXzZ'); b.box('concrete', x - 0.3, H + 0.1, -0.36, x + 0.3, H + 0.2, 0.36, stone ? '#a8a196' : '#a98872'); if (rail) b.box('paint', x - 0.03, H + 0.2, -0.03, x + 0.03, H + 1.05, 0.03, IRON, 'xXzZY'); }
      if (rail) b.quad('rails', [s0, H + 0.1, 0], [s1, H + 0.1, 0], [s1, H + 1.05, 0], [s0, H + 1.05, 0], '#6a4548', [0, 0, s1 - s0, 0, s1 - s0, 1, 0, 1]); else if (!stone) for (const y of [0.25, 0.42, 0.59]) b.quad('paint', [s0, H + 0.1 + y, 0], [s1, H + 0.1 + y, 0], [s1, H + 0.115 + y, 0], [s0, H + 0.115 + y, 0], '#8f9090');
    } b.pop();
  });
  return k.done();
}

export function smallGates(X) {
  const k = new Kit('gates', X, 503), b = k.b;
  // Gate 2 beside the amenities block
  plainGate(k, [98.6, -252.1], [98.6, -243.3], { h: 3.0 }); b.at(98.4, -256.6, 0, 90); guard(k, [[-3.2, -0.2], [0.6, -0.2], [0.6, 3.2], [-3.2, 3.2]], 2.9, { door: 1, sign: [0, '2'], sx: 0.95 }); b.pop(); X.lamps.push([96, 2.9, 254.5, 0.5]);
  // Gate 3: carved arch on the temple side
  { const A = [63.33, 72.55], B = [61.3, 75.51], L = b.wall(A, B), Q = '#e6bba6', Q3 = '#f0cbb8'; for (const x of [0, L - 0.62]) { b.solid('plaster', x, 0, -0.34, x + 0.62, 2.9, 0.34, Q); b.box('plaster', x - 0.08, 0, -0.42, x + 0.7, 0.35, 0.42, Q3); b.box('plaster', x - 0.08, 2.35, -0.42, x + 0.7, 2.5, 0.42, Q3); b.box('plaster', x - 0.04, 2.55, -0.38, x + 0.66, 2.66, 0.38, Q3); }
    b.box('plaster', -0.15, 2.9, -0.45, L + 0.15, 3.2, 0.45, Q); b.box('plaster', -0.35, 3.2, -0.62, L + 0.35, 3.36, 0.62, Q3); b.box('plaster', -0.1, 3.36, -0.36, L + 0.1, 3.66, 0.36, Q); for (let i = 0; i < 5; i++) { const x = 0.25 + i * (L - 0.5) / 4, big = i === 2 ? 0.52 : 0.3; const o = []; for (let j = 0; j <= 10; j++) { const a = -0.5 + (Math.PI + 1) * j / 10; o.push([x + Math.cos(a) * big, 3.66 + big * 0.5 + Math.sin(a) * big]); } b.extrude('plaster', o, -0.12, 0.12, i & 1 ? Q3 : Q); } b.move(0.64, 0, 0); ironLeaf(b, (L - 1.28) / 2 - 0.02, 2.2, '#2f5a48'); b.pop(); b.move(L - 0.64, 0, 0, 180); ironLeaf(b, (L - 1.28) / 2 - 0.02, 2.2, '#2f5a48'); b.pop(); b.cbox(0.6, 0, -0.05, L - 0.6, 2.4, 0.05); b.pop(); }
  // Gate 4 near the Block V roundabout
  { const f = (y) => 13.6 - (y - 173.4) / 95.7 * 38.8; plainGate(k, [f(213.8), 213.8], [f(221.8), 221.8], { h: 3.2, c: '#cfa98d' }); b.at(f(211) - 2.4, 210.6, 0, 112); guard(k, [[-1.8, -1.6], [1.8, -1.6], [1.8, 1.6], [-1.8, 1.6]], 2.8, { door: 1, c: '#cfa98d' }); b.pop(); X.lamps.push([-8, 3, -212, 0.5]); }
  return k.done();
}

// Signboards --------------------------------------------------------------------------------------------------
export function signs(X) {
  const k = new Kit('signs', X, 504), b = k.b;
  // painted campus-layout board just inside Gate 1
  b.at(75.6, -93.2, 0, 14); b.solid('plaster', -2.7, 0, -0.26, 2.7, 0.42, 0.26, '#d8d3c8'); b.box('plaster', -2.6, 0.42, -0.14, 2.6, 2.95, 0.08, '#e4dfd4'); k.board('plan', -2.45, 0.55, 2.45, 2.82, 0.1, 1360, (g, w, h) => planBoard(g, w, h), { frame: 0.07, frameC: '#b9b3a6' }); b.box('plaster', -2.75, 2.95, -0.3, 2.75, 3.07, 0.3, '#cfc8bb'); b.cbox(-2.6, 0, -0.2, 2.6, 3, 0.2); b.pop();
  const post = (e, n, deg, lines, o = {}) => { // double-sided green direction board on a white pole
    const w = o.w || 1.15, h = lines.length * 0.175 + 0.3, y = o.y || 1.75; b.at(e, n, 0, deg); b.cyl('paint', 0, 0, 0.055, 0, y + h + 0.5, 10, '#e2e4e2'); b.lathe('concrete', 0, 0, [[0.28, 0], [0.25, 0.28], [0.1, 0.32]], 12, '#b9594c'); b.cbox(-0.12, 0, -0.12, 0.12, 2, 0.12); if (y < 1.9) b.cbox(-w / 2, y, -0.1, w / 2, y + h, 0.1);
    const art = (g, W, H) => { g.fillStyle = o.bg || '#1f7355'; g.fillRect(0, 0, W, H); g.strokeStyle = '#e8f3ec'; g.lineWidth = 3; g.strokeRect(6, 6, W - 12, H - 12); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '700 25px Arial'; const st = (H - 44) / lines.length; lines.forEach((t, i) => g.fillText(t, 20, 42 + i * st, W - 40)); };
    for (const s of [0, 180]) { b.move(0, 0, 0, s); k.board('d:' + lines.join(), -w / 2, y, w / 2, y + h, 0.085, 300, art, { back: '#c9cfcb', d: 0.02 }); b.pop(); } b.pop();
  };
  post(63.5, -95.9, 0, ['◄ ACADEMIC BLOCK - V', '1st YEAR BLOCK', 'BOYS HOSTEL (1)', 'BOYS HOSTEL (ISH)', 'TEMPLE ►', 'VISITORS PARKING']);
  post(52, -106.2, 90, ['▲ ACADEMIC BLOCK - I', 'ACADEMIC BLOCK - II', 'ACADEMIC BLOCK - III', 'CAFETERIA', 'MULTIPURPOSE HALL', 'CENTRAL WORKSHOP', 'ACADEMIC BLOCK - IV'], { w: 1.05 });
  post(94.9, -112, 0, ['▼ AMENITIES BLOCK', 'GIRLS HOSTEL', 'GUEST HOUSE', 'STAFF QUARTERS']); post(-34.8, -95.6, 90, ['◄ CAFETERIA', 'MULTIPURPOSE HALL', 'WORKSHOP', 'BLOCK - IV', 'BOYS HOSTEL']); post(84.2, -157.6, 90, ['STUDENT PARKING', 'AT OWNER\u2019S RISK', '──►'], { y: 1.5 }); post(82.6, -242.8, 0, ['◄ GIRLS HOSTEL', 'GUEST HOUSE', 'ACADEMIC BLOCK - III'], { y: 1.7 }); post(24.2, 45, 20, ['TEMPLE ▲', 'ACADEMIC BLOCK - V', 'PHARMACY', 'INTL. HOSTEL']); post(-31.4, 209, 0, ['◄ 1st YEAR BLOCK', 'PHARMACY', 'TRAINING & PLACEMENT', '▲ INTL. HOSTEL']);
  // notice board, Swachh Bharat panels
  b.at(70.4, -94.4, 0, 6); for (const x of [-1.05, 1.05]) b.box('metal', x - 0.03, 0, -0.03, x + 0.03, 2.3, 0.03, '#3a3c3c'); k.board('nbx', -1, 0.95, 1, 2.2, 0.05, 420, noticeArt(5), { frame: 0.05, frameC: '#3c4a44', back: '#2c3a34' }); b.cbox(-1.1, 0, -0.1, 1.1, 2.2, 0.1); b.pop();
  const sw = (e, n, deg, hi, en) => { b.at(e, n, 0, deg); for (const x of [-0.8, 0.8]) b.box('metal', x - 0.025, 0, -0.025, x + 0.025, 1.9, 0.025, '#9aa09c'); for (const s of [0, 180]) { b.move(0, 0, 0, s); k.board('sw:' + en, -0.95, 0.9, 0.95, 1.85, 0.04, 420, (g, w, h) => { g.fillStyle = '#1f7a5a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e9f4ee'; g.fillRect(0, h - 46, w, 46); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 52px Mukta'; g.fillText(hi, w / 2, 78); g.font = '700 27px Arial'; g.fillText(en, w / 2, 124, w - 30); g.fillStyle = '#1f7a5a'; g.font = '700 22px Mukta'; g.fillText('एक कदम स्वच्छता की ओर', w / 2, h - 14); }, { back: '#17614a', d: 0.02 }); b.pop(); } b.cbox(-0.9, 0, -0.06, 0.9, 1.9, 0.06); b.pop(); }; sw(50, -92.4, 0, 'स्वच्छ भारत', 'KEEP YOUR CAMPUS CLEAN'); sw(87.4, -60, 60, 'पेड़ लगाओ', 'SAVE TREES · SAVE LIFE'); sw(-55, -252.2, 0, 'स्वच्छ भारत', 'KEEP YOUR CAMPUS CLEAN'); sw(-34.2, 162, 90, 'जल ही जीवन है', 'SAVE EVERY DROP');
  void LEGEND; return k.done();
}
function planBoard(g, w, h) {
  g.fillStyle = '#f3efe4'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a2f2b'; g.fillRect(0, 0, w, 60); g.fillStyle = '#fff6e6'; g.font = '400 38px "Rozha One",serif'; g.textAlign = 'center'; g.fillText('JSS NOIDA · CAMPUS LAYOUT', w / 2, 43);
  const mh = h * 0.58; g.save(); g.translate(16, 72); drawPlan(g, w - 32, mh, { rotate: true, numbers: true }); g.restore();
  g.textAlign = 'left'; const y0 = 72 + mh + 26, st = (h - y0 - 6) / 6; LEGEND.forEach((t, i) => { const x = 26 + Math.floor(i / 6) * (w - 40) / 4, y = y0 + (i % 6) * st; g.fillStyle = '#7a2f2b'; g.font = '700 19px Arial'; g.fillText(String(i + 1), x, y); g.fillStyle = '#2f2a26'; g.font = '600 18px Arial'; g.fillText(t, x + 32, y, w / 4 - 48); });
}
