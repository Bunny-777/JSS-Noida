import { Kit, P, cols, inset } from '../kit.js';
import { wing, wedge, porchFace, PT } from './wing.js';

const F1 = 4.3, FH = 3.6, TOP = 15.1, PAR = 16.1, FL = 0.45;

export function ab1(X) {
  const k = new Kit('ab1', X, 11), b = k.b, ring = [[-20.5, -109.2], [-33.8, -122], [-15, -141.3], [-15.3, -156.4], [-8.9, -156.7], [-8.9, -161.2], [7.5, -161.7], [7.3, -156.7], [13.1, -156.5], [13.1, -142.2], [33.1, -122.5], [19.7, -109.4], [3.1, -125.9], [-4.1, -125.9]];

  // ---- the two façade wings of the "V" ---------------------------------------------
  const W = { FL, F1, FH, floors: 3, PAR, crown: true, join: 3.7, narrow: [2.3, 21.45], wide: [8.3, 15.6], arches: [[0.55, 3.1], ...Array.from({ length: 7 }, (_, i) => [4.35 + i * 2.72, 6.45 + i * 2.72])], blocks: [[5.4, 11.4, 0.42], [12.4, 18.9, 0.42], [19.7, 99, 0.72]], pipes: [4.4, 12, 19] };
  wing(k, [19.7, -109.4], [3.1, -125.9], true, { ...W, text: (q, at) => q.letters('जेएसएस अकेडमी ऑफ टेक्नीकल एजुकेशन', at(12.1), 15.28, 0.56, { font: 'Mukta', color: '#e9e4d6', depth: 0.12, z: 0.05 }) });
  wing(k, [-4.1, -125.9], [-20.5, -109.2], false, { ...W, text: (q, at) => q.letters('JSS ACADEMY OF TECHNICAL EDUCATION', at(11.2), 15.28, 0.5, { color: '#efe6cc', depth: 0.12, z: 0.05, track: 9 }) });

  wedge(k, [3.1, -125.9], [5.5, -128.31], [3.3, -129.3], FL, F1 - 0.28); wedge(k, [-4.1, -125.9], [-4.3, -129.3], [-6.53, -128.28], FL, F1 - 0.28);

  // ---- centre bay ----------------------------------------------------------------------
  {
    const L = b.wall([3.1, -125.9], [-4.1, -125.9]), c = L / 2;
    const w = [8.35, 11.95].map((y) => ({ t: 'plain', cell: 'bay', x: c, y, w: 3.5, h: 2.25, d: 0.22, sill: 0 }));
    k.facade(0, F1, L, PAR, w, { color: '#e4b5a2', depth: 0.22, reveal: P.maroon });
    for (const v of w) { k.band(c - 1.95, c + 1.95, v.y - 0.12, v.y, 0.1, P.maroonP); k.band(c - 1.95, c + 1.95, v.y + v.h, v.y + v.h + 0.12, 0.1, P.maroonP); for (const s of [-1.95, 1.83]) k.band(c + s, c + s + 0.12, v.y, v.y + v.h, 0.07, P.maroonP); for (let i = 0; i < 4; i++) k.band(c - 1.32 + i * 0.72, c - 0.86 + i * 0.72, v.y - 0.72, v.y - 0.28, 0.03, '#9a4238'); for (const s of [0.3, L - 1.35]) for (const y of [0.35, 1.0, 1.65]) k.band(s, s + 1.05, v.y + y, v.y + y + 0.07, 0.04, P.maroonP); k.band(c - 1.6, c + 1.6, v.y - 0.86, v.y - 0.8, 0.05, P.maroonP); }
    k.band(0.04, 0.16, F1, 15.7, 0.06, P.maroon); k.band(L - 0.16, L - 0.04, F1, 15.7, 0.06, P.maroon); k.band(0, L, 15.55, 15.8, 0.1, P.maroonD);
    medallion(k, c, 14.86, 0.46);
    // arched lobby behind the porch
    k.arches(0, L, FL, F1, [{ x0: c - 1.9, x1: c + 1.9 }], 2.35, { color: PT, rise: 0.92 });
    b.quad('plaster', [0, 4.02, -3.4], [L, 4.02, -3.4], [L, 4.02, -0.45], [0, 4.02, -0.45], '#efe2d6'); b.flat('floor', [[-0.2, 0], [L + 0.2, 0], [L + 0.2, 3.4], [-0.2, 3.4]], FL, '#c9bba6'); b.cquad([0, FL, 0], [L, FL, 0], [L, FL, -3.4], [0, FL, -3.4]);
    b.move(0, 0, -3.4); k.facade(-0.2, FL, L + 0.2, 4.02, [{ t: 'plain', cell: 'doorSteel', x: c, y: FL, w: 2.1, h: 2.5, sill: 0, d: 0.1, lit: true }, { t: 'plain', cell: 'grille', x: c - 2.2, y: 1.2, w: 1.3, h: 1.75, d: 0.1 }, { t: 'plain', cell: 'grille', x: c + 2.2, y: 1.2, w: 1.3, h: 1.75, d: 0.1 }], { mat: 'plaster', color: '#e2b3a0', depth: 0.1 }); b.cbox(-0.2, 0, -0.3, L + 0.2, 4, 0.02);
    k.letters('RECEPTION', c, 3.12, 0.2, { color: '#f0e6cf', depth: 0.03 }); k.tubeLight(c, 3.8, 1.2); k.potted(c - 1.45, FL, 0.45, 0); k.potted(c + 1.45, FL, 0.45, 0); b.pop();
    b.pop();
  }

  // ---- semi-octagonal porch ------------------------------------------------------------------
  const po = [[5.7, -123.3], [2.7, -120.3], [-3.7, -120.3], [-6.7, -123.3], [-4.1, -125.9], [3.1, -125.9]], PH = 6.35;
  const face = (A, B, ax0, ax1, sp, rise) => porchFace(k, A, B, ax0, ax1, sp, rise, FL, PH);
  let L = face([5.7, -123.3], [2.7, -120.3], 0.5, 3.7, 2.5, 0.96); k.band(0.35, L - 0.55, 5.02, 5.1, 0.05, P.maroonP); b.pop();
  L = face([-3.7, -120.3], [-6.7, -123.3], L - 3.7, L - 0.5, 2.5, 0.96); k.band(0.55, L - 0.35, 5.02, 5.1, 0.05, P.maroonP); b.pop();
  L = face([2.7, -120.3], [-3.7, -120.3], 1.35, 5.05, 2.55, 1); k.band(1.2, L - 1.2, 5.02, 5.1, 0.05, P.maroonP);
  for (const x of [-0.02, L - 1.06]) { b.box('plaster', x, FL, 0, x + 1.08, PH - 0.26, 0.09, PT, 'ZxXY'); b.box('plaster', x - 0.02, 2.2, 0, x + 1.1, 2.28, 0.14, P.maroonP); b.box('plaster', x - 0.03, 2.4, 0, x + 1.11, 2.5, 0.16, P.maroonP); b.box('plaster', x - 0.02, FL, 0, x + 1.1, FL + 0.34, 0.12, P.maroonD); }
  k.letters('ACADEMIC BLOCK-I', L / 2, 5.38, 0.34, { color: '#d9dcdc', depth: 0.07, track: 3, side: '#6e6e6e' });
  k.stairs('marble', 1.2, L - 1.2, 1.05, 0, FL, 0.35, 3, '#b8aa9c'); for (const x of [1.0, L - 1.0]) k.potted(x, 0, 0.55, 1, 1.25);
  b.pop();
  b.flat('floor', po, FL + 0.004, '#c4b49e'); b.cflat(po, FL); b.flat('roof', inset(po, 0.2), PH - 0.2, '#d8b9a4'); b.flat('plaster', po, 5.15, '#e8dccf', [], false);
  k.parapet(po, PH - 0.3, PH + 0.06, { band: null, t: 0.35, skip: (i, A) => A[1] < -125, color: P.maroon });
  k.mass(po, 5.15, PH - 0.2).deck(po, PH - 0.2, 0.68);
  b.at(-0.5, -122.8, 5.1); k.tubeLight(-1.2, 0, 0); k.tubeLight(1.2, 0, 0); b.pop(); X.lamps.push([-0.5, 4.6, 122.6, 1]);

  // ---- end walls, rear blocks -------------------------------------------------------------------
  const end = (A, B, open) => { // blind gable with a single dark-red strip; corridor arch at the front corner
    const L = b.wall(A, B), ax = open === 0 ? [0.55, 2.65] : [L - 2.65, L - 0.55], mid = open === 0 ? [3.4, L] : [0, L - 3.4];
    b.quad('panel', [0, F1, 0], [L, F1, 0], [L, PAR, 0], [0, PAR, 0], P.peach); b.quad('panel', [mid[0], 0, 0], [mid[1], 0, 0], [mid[1], F1, 0], [mid[0], F1, 0], P.peach); b.cbox(mid[0], 0, -0.4, mid[1], F1, 0);
    const [x0, x1] = open === 0 ? [0, 3.4] : [L - 3.4, L]; k.arches(x0, x1, FL, F1, [{ x0: ax[0], x1: ax[1] }], 2.62, { color: PT }); k.stairs('marble', ax[0], ax[1], 0.75, 0, FL, 0.35, 2, '#b8aa9c'); b.box('plaster', x0, 0, -0.45, x1, FL, 0.04, P.maroonD, 'ZY');
    k.band(0, L, 4.12, 4.26, 0.16, P.maroon); k.band(0, L, 4.26, 4.36, 0.26, P.maroonD);
    const c = L / 2 + (open === 0 ? 0.8 : -0.8); b.box('plaster', c - 0.95, 5.2, 0, c + 0.95, PAR - 0.4, 0.05, P.maroonP, 'ZxXY'); b.box('plaster', c - 0.62, 5.4, 0.05, c + 0.62, PAR - 0.6, 0.09, '#7d423c', 'ZxXY'); for (let f = 0; f < 3; f++) k.pane('vent', c - 0.42, F1 + f * FH + 1.3, c + 0.42, F1 + f * FH + 2.5, 0.1, { lit: false });
    k.stain(0, L, PAR - 0.2, 1.4); k.pipe(open === 0 ? L - 0.8 : 0.8, 0.1, 15.6); b.pop();
  };
  end([33.1, -122.5], [19.7, -109.4], 1); end([-20.5, -109.2], [-33.8, -122], 0);
  const back = (A, B, o = {}) => {
    const L = b.wall(A, B), h = o.h ?? PAR, wins = [], C = cols(L, o.pitch || 4.1, o.m || 2.2);
    if (!o.blind) for (let f = 0; f < (o.floors || 4); f++) C.forEach((x, i) => { const y = f ? F1 + (f - 1) * FH + 1.0 : 1.15; if (o.door === i && !f) wins.push({ t: 'plain', cell: 'doorGrille', x, y: FL, w: 1.8, h: 2.5, sill: 0, d: 0.15, lit: false }); else wins.push({ t: 'ab', x, y, w: Math.min(2.5, L - 1.4), h: 1.85, n: 1, ac: 0.2, acOut: true, mw: 0.2 }); });
    k.facade(0, 0, L, h, wins, { reveal: P.maroon }); b.cbox(0, 0, -0.4, L, 4, 0); k.band(0, L, 0, 0.42, 0.04, P.maroonD); k.band(0, L, 4.14, 4.32, 0.1, P.maroon); if (o.pipe !== false) { k.pipe(0.7, 0.1, h - 0.4); k.pipe(L - 0.7, 0.1, h - 0.4); } b.pop();
  };
  back([-33.8, -122], [-15, -141.3], { door: 3 }); back([-15, -141.3], [-15.3, -156.4], { door: 0 }); back([-15.3, -156.4], [-8.9, -156.7]);
  back([-8.9, -156.7], [-8.9, -161.2], { blind: 1, h: 13.4 }); back([-8.9, -161.2], [7.5, -161.7], { h: 13.4, floors: 3, door: 2 }); back([7.5, -161.7], [7.3, -156.7], { blind: 1, h: 13.4 });
  back([7.3, -156.7], [13.1, -156.5]); back([13.1, -156.5], [13.1, -142.2], { door: 1 }); back([13.1, -142.2], [33.1, -122.5], { door: 3 });

  // ---- roofscape --------------------------------------------------------------------------------
  const main = ring.filter((p) => p[1] > -161); const mainR = [...main]; k.roof(mainR, TOP, { edge: 0.95 }); k.parapet(mainR, TOP, PAR, { color: '#ddb39c' });
  const lift = [[-8.9, -161.2], [7.5, -161.7], [7.3, -156.7], [-8.9, -156.7]]; k.roof(lift, 12.6); k.parapet(lift, 12.6, 13.4, { color: '#ddb39c' });
  { const L = b.wall([-8.9, -156.7], [7.3, -156.7]); k.facade(0, 12.6, L, PAR, cols(L, 4.1, 2.2).map((x) => ({ t: 'ab', x, y: 13.65, w: 2.3, h: 1.15, n: 1, ac: 0.2, mw: 0.2 })), { reveal: P.maroon }); k.stain(0, L, PAR - 0.2, 1.2); b.pop(); } // top-floor wall above the lower block
  k.headroom([[4.6, -129.6], [4.6, -135.4], [12.2, -135.4], [12.2, -131]], TOP, 3.4, { win: 3 }); k.headroom([[-13.2, -135.4], [-5.6, -135.4], [-5.6, -129.6], [-13.2, -131]], TOP, 3.4, { win: 2 });
  k.solar(-9, -141.5, TOP, 14, 3); k.solar(16, -121, TOP, 8, 2, -45); k.solar(-26.5, -122.5, TOP, 8, 2, 45);
  for (const [e, n] of [[7, -132], [9.4, -133], [-8, -133], [-10.4, -132.6]]) k.tank(e, n, TOP + 3.4); k.dish(0, -131, TOP); k.dish(2.2, -130, TOP, 160); k.b.at(-1, -128, TOP); k.b.cyl('metal', 0, 0, 0.04, 0, 6.5, 6, '#999'); k.b.pop();
  return k.done();
}

/** Generic lotus-and-rays roundel in relief (deliberately not the official emblem). */
export function medallion(k, x, y, r, c = '#d9d6cc', bg = '#8f8a82') {
  const b = k.b; b.push(rotX(x, y, 0.02)); b.turned('plaster', 0, 0, [[r * 1.15, 0], [r * 1.15, 0.07], [r * 0.98, 0.12], [r * 0.9, 0.05], [0.001, 0.05]], 28, c);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; b.beam('plaster', [Math.cos(a) * r * 0.34, 0.07, Math.sin(a) * r * 0.34], [Math.cos(a) * r * 0.82, 0.07, Math.sin(a) * r * 0.82], r * 0.12, 0.05, i & 1 ? c : bg); }
  b.turned('plaster', 0, 0, [[r * 0.36, 0.05], [r * 0.36, 0.12], [0.001, 0.13]], 18, c); b.pop();
}
import { Matrix4 } from 'three';
const rotX = (x, y, z) => new Matrix4().makeRotationX(Math.PI / 2).setPosition(x, y, z);

export const noticeArt = (seed) => (g, w, h) => {
  g.fillStyle = seed & 1 ? '#2f6a4c' : '#7a2b2f'; g.fillRect(0, 0, w, h); let s = seed * 97 + 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9; i++) { const pw = 34 + r() * 30, ph = 44 + r() * 26, x = 8 + r() * (w - pw - 16), y = 8 + r() * (h - ph - 16); g.save(); g.translate(x + pw / 2, y + ph / 2); g.rotate((r() - 0.5) * 0.12); g.fillStyle = ['#f4f1e8', '#f3e6b8', '#dfe9f2', '#f4f1e8'][i % 4]; g.fillRect(-pw / 2, -ph / 2, pw, ph); g.fillStyle = 'rgba(40,40,50,.65)'; for (let q = 0; q < 8; q++) g.fillRect(-pw / 2 + 5, -ph / 2 + 7 + q * 6, (pw - 10) * (0.5 + r() * 0.5), 2); g.fillStyle = '#c8362e'; g.beginPath(); g.arc(0, -ph / 2 + 3, 2, 0, 7); g.fill(); g.restore(); }
};
