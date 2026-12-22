import { Kit, P, cols, inset } from '../kit.js';
import { wing, porchFace, PT, wedge } from './wing.js';
import { FOOT } from '../../data/layout.js';

const FL = 1.2, F1 = 5.4, FH = 3.6, TOP = 19.8, PAR = 20.7;
/** Stairwell down to the library: kept in sync with the hole cut in the ground. */
export const LIB_STAIR = { x0: -16.25, x1: -9.6, y0: -205.35, y1: -201.65, depth: 2.7 };

export function ab3(X) {
  const k = new Kit('ab3', X, 33), b = k.b, ring = FOOT.ab3;
  const W = { FL, F1, FH, floors: 4, PAR, crown: false, low: 0.75, join: 3.7, nw: 1.9, ww: 4.5, narrow: [2.35], wide: [8.6, 16, 23.6], arches: [[0.55, 3.1], ...Array.from({ length: 9 }, (_, i) => [4.3 + i * 2.62, 6.35 + i * 2.62])], blocks: [[12.2, 19.8, 0.5], [21, 99, 0.8]], pipes: [5.2, 12.3, 19.8] };
  wing(k, [-22, -200], [-2.5, -179.5], false, W); wing(k, [-3, -228.5], [-22, -207], true, W);
  wedge(k, [-22, -200], [-25.4, -199.8], [-24.46, -197.66], FL, F1 - 0.28); wedge(k, [-22, -207], [-24.55, -209.25], [-25.4, -207.2], FL, F1 - 0.28);

  // ---- centre: recessed wall with a three-sided glazed bay rising above the porch -----------
  {
    const L = b.wall([-22, -207], [-22, -200]), c = L / 2; k.facade(0, F1, L, PAR, [], { color: P.peach });
    k.arches(0, L, FL, F1, [{ x0: c - 1.8, x1: c + 1.8 }], 3.4, { color: PT, rise: 0.95 }); b.flat('floor', [[-0.2, 0], [L + 0.2, 0], [L + 0.2, 3.4], [-0.2, 3.4]], FL, '#c9bba6'); b.cquad([0, FL, 0], [L, FL, 0], [L, FL, -3.4], [0, FL, -3.4]); b.quad('plaster', [0, 5.1, -3.4], [L, 5.1, -3.4], [L, 5.1, -0.45], [0, 5.1, -0.45], '#efe2d6');
    b.move(0, 0, -3.4); k.facade(-0.2, FL, L + 0.2, 5.1, [{ t: 'plain', cell: 'doorSteel', x: c, y: FL, w: 2.2, h: 2.5, sill: 0, d: 0.1, lit: true }], { mat: 'plaster', color: '#e6b096', depth: 0.1 }); b.cbox(-0.2, 0, -0.3, L + 0.2, 5, 0.02); k.board('ju', c - 1.5, 3.95, c + 1.5, 4.4, 0.04, 512, (g, w, h) => { g.fillStyle = '#4a2322'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0e2c0'; g.font = `700 ${h * 0.56}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('JSS UNIVERSITY', w / 2, h * 0.54); }, { back: '#4a2322' }); b.pop();
    b.pop();
    const bay = [[-22, -206.2], [-19.4, -204.9], [-19.4, -202.1], [-22, -200.8]], y0 = 7.6, y1 = TOP - 0.2;
    for (let i = 0; i < 3; i++) {
      const l = b.wall(bay[i], bay[i + 1]);
      for (let f = 0; f < 4; f++) { const y = F1 + f * FH; if (f === 0) { b.box('plaster', 0, y, -0.2, l, y + 0.95, 0, P.peach, 'ZYzxX'); b.box('plaster', 0, y + 0.95, -0.24, l, y + 1.05, 0.05, P.maroonP); b.box('plaster', 0, y, -0.18, 0.16, y + FH - 0.6, 0, P.peach); b.box('plaster', l - 0.16, y, -0.18, l, y + FH - 0.6, 0, P.peach); b.box('plaster', 0, y + FH - 0.62, -0.3, l, y + FH, 0, P.peach); continue; }
        k.facade(0, y, l, y + FH, [{ t: 'plain', cell: 'red', x: l / 2, y: y + 0.95, w: l - 0.5, h: 2.05, sill: 0, d: 0.12 }], { color: P.peach, depth: 0.12, reveal: P.maroon }); k.surround(0.25, y + 0.95, l - 0.25, y + 3.0, 0.1, 0.05, P.maroonP); k.surround(0.36, y + 0.18, l - 0.36, y + 0.62, 0.05, 0.03, P.maroonP); }
      k.band(-0.02, l + 0.02, F1 + FH - 0.08, F1 + FH + 0.06, 0.08, P.maroonP); b.pop();
    }
    b.flat('plaster', bay, F1 + 0.02, '#d9c9b8'); b.prism('plaster', [[-22.2, -207.4], [-18.7, -205.6], [-18.7, -201.4], [-22.2, -199.6]], y1, y1 + 0.3, P.peachL, { bottom: true, topMat: 'roof', topColor: '#fff' });
  }
  // ---- porch, raised 1.2 m with marble steps up to each side arch ------------------------------
  const po = [[-19.4, -209.8], [-16.4, -206.7], [-16.4, -200.3], [-19.4, -197.3], [-22, -200], [-22, -207]], PH = 7.35;
  let L = porchFace(k, po[0], po[1], 0.5, 3.7, 3.3, 0.96, FL, PH); k.band(0.35, L - 0.55, 6.0, 6.08, 0.05, P.maroonP); k.stairs('marble', 0.4, 3.85, 2.45, 0, FL, 0.35, 7, '#b9bdb0'); steps(k, 0.4, 3.85, 2.45); b.pop();
  L = porchFace(k, po[2], po[3], 0.6, 3.8, 3.3, 0.96, FL, PH); k.band(0.55, L - 0.35, 6.0, 6.08, 0.05, P.maroonP); k.stairs('marble', 0.45, 3.9, 2.45, 0, FL, 0.35, 7, '#b9bdb0'); steps(k, 0.45, 3.9, 2.45); b.pop();
  L = porchFace(k, po[1], po[2], 0.95, 5.45, 3.35, 0.86, FL, PH); k.band(1.2, L - 1.2, 6.0, 6.08, 0.05, P.maroonP);
  for (const x of [-0.02, L - 0.86]) { b.box('plaster', x, FL, 0, x + 0.88, PH - 0.26, 0.09, PT, 'ZxXY'); b.box('plaster', x - 0.02, 3.0, 0, x + 0.9, 3.08, 0.14, P.maroonP); b.box('plaster', x - 0.03, 3.2, 0, x + 0.91, 3.3, 0.16, P.maroonP); }
  k.letters('JSS UNIVERSITY', L / 2, 6.35, 0.4, { color: '#ecdcb0', depth: 0.08, track: 5, side: '#7a6a4a' });
  b.box('plaster', 0.95, FL, -0.4, 5.45, FL + 0.75, -0.1, PT); b.cbox(0.95, FL, -0.4, 5.45, FL + 0.75, 0); b.pop();
  b.flat('floor', po, FL + 0.004, '#c4b49e'); b.cflat(po, FL); b.flat('roof', inset(po, 0.2), PH - 0.2, '#d8b9a4'); b.flat('plaster', po, 6.0, '#efe2d6', [], false); k.parapet(po, PH - 0.3, PH + 0.06, { band: null, t: 0.35, skip: (i, A) => A[0] < -21.5 && i !== 3, color: P.maroon });
  k.mass(po, 6.0, PH - 0.2).deck(po, PH - 0.2, 0.68); k.mass([[-22.2, -207.4], [-18.7, -205.6], [-18.7, -201.4], [-22.2, -199.6]], 6, TOP + 0.1);
  X.lamps.push([-19, 5.6, 203.5, 1]);

  // ---- covered stair down to the library ---------------------------------------------------------
  {
    const s = LIB_STAIR, w = s.y1 - s.y0, d = s.depth; b.at(s.x1, s.y0, 0, 90); // x: south -> north, z: east
    const len = s.x1 - s.x0, n = 16, tr = (len - 1.4) / n;
    for (let i = 0; i < n; i++) { const z = -i * tr, y = -d * i / n, y2 = -d * (i + 1) / n; b.quad('marble', [0, y, z], [w, y, z], [w, y, z - tr], [0, y, z - tr], '#a9aaa2'); b.quad('marble', [w, y2, z - tr], [0, y2, z - tr], [0, y, z - tr], [w, y, z - tr], '#8d8e88'); }
    b.quad('floor', [0, -d, -n * tr], [w, -d, -n * tr], [w, -d, -len], [0, -d, -len], '#b9b2a4'); b.cquad([0, 0, 0.1], [w, 0, 0.1], [w, -d, -n * tr], [0, -d, -n * tr]); b.cquad([0, -d, -n * tr], [w, -d, -n * tr], [w, -d, -len - 0.5], [0, -d, -len - 0.5]);
    b.quad('paint', [0, -d, 0], [0, -d, -len], [0, 0, -len], [0, 0, 0], '#e6dccb'); b.quad('paint', [w, -d, -len], [w, -d, 0], [w, 0, 0], [w, 0, -len], '#e6dccb'); b.quad('paint', [0, -d, -len], [w, -d, -len], [w, FL, -len], [0, FL, -len], '#e6dccb'); b.cbox(-0.35, -d, -len, 0, 2.0, 0.25); b.cbox(w, -d, -len, w + 0.35, 2.0, 0.25); b.cbox(0, -d, -len - 0.3, w, 2.4, -len);
    k.pane('doorSteel', w / 2 - 1.1, -d, w / 2 + 1.1, -0.25, -len + 0.03, { lit: true, v: 0 }); k.letters('LIBRARY', w / 2, -0.12, 0.16, { z: -len + 0.03, color: '#7a2f2b', depth: 0.02 });
    for (const x of [-0.35, w]) { b.box('plaster', x, 0, -len, x + 0.35, 1.9, 0.25, P.peach); b.box('plaster', x - 0.05, 1.9, -len, x + 0.4, 2.02, 0.3, P.maroonP); }
    b.box('paint', -0.45, 2.02, -len, w + 0.45, 2.2, -1.4, '#e6dccb'); b.box('plaster', -0.6, 1.75, -1.75, w + 0.6, 2.75, -1.35, P.peach); b.box('paint', -0.4, 1.88, -1.36, w + 0.4, 2.62, -1.31, '#b4524a');
    k.letters('LIBRARY AND', w / 2, 2.3, 0.23, { z: -1.3, color: '#f7f1e6', depth: 0.04, weight: 700 }); k.letters('INFORMATION CENTRE', w / 2, 1.96, 0.23, { z: -1.3, color: '#f7f1e6', depth: 0.04, weight: 700 }); k.tubeLight(w / 2, 1.98, -3.5);
    k.railing('metal', [[w / 2, 0, 0], [w / 2, -d, -n * tr]], { h: 0.9, color: '#c9cccc', gap: 0, rails: [0.45], collide: false }); X.lamps.push([-14.4, 1.4, 203.5, 0.7]); b.pop();
  }
  // ---- long access ramp in front of the north wing ---------------------------------------------------
  b.wall([-22, -200], [-2.5, -179.5]); { const z0 = 0.4, z1 = 2.0, x0 = 7.2, x1 = 26.4; b.quad('concrete', [x0, FL, z1], [x1, 0, z1], [x1, 0, z0], [x0, FL, z0], '#cfc8bb'); b.quad('stone', [x0, 0, z1], [x1, 0, z1], [x1, 0.001, z1], [x0, FL, z1], '#cfc6ba'); b.cquad([x0, FL, z1], [x1, 0, z1], [x1, 0, z0], [x0, FL, z0]); b.box('concrete', 4.3, 0, z0, x0, FL, z1, '#cfc8bb'); b.cbox(4.3, 0, z0, x0, FL, z1); k.railing('metal', [[4.35, FL, z1 - 0.06], [x0, FL, z1 - 0.06], [x1, 0, z1 - 0.06]], { h: 0.95, color: '#cfd1cf', gap: 0, rails: [0.5] }); }
  b.pop();

  // ---- the remaining elevations -------------------------------------------------------------------------
  const back = (A, B, o = {}) => {
    const l = b.wall(A, B), wins = [], C = o.cols || cols(l, o.pitch || 4.6, o.m || 2.6);
    if (!o.blind) for (let f = 0; f < 5; f++) C.forEach((x, i) => { const y = f ? F1 + (f - 1) * FH + 1.0 : FL + 1.0; if (o.door === i && !f) wins.push({ t: 'plain', cell: 'doorGrille', x, y: 0.3, w: 1.8, h: 2.6, sill: 0, d: 0.15, lit: false }); else wins.push({ t: 'ab', x, y, w: Math.min(2.6, l - 1.6), h: 1.9, n: 1, ac: 0.25, acOut: true }); });
    k.facade(0, 0, l, PAR, wins, { reveal: P.maroon }); b.cbox(0, 0, -0.4, l, 5, 0); k.band(0, l, 0, 0.5, 0.05, P.maroonD); k.band(0, l, FL - 0.1, FL, 0.06, P.maroonP); k.band(0, l, F1 - 0.18, F1, 0.1, P.maroon); k.pipe(0.7, 0.1, PAR - 0.4); k.pipe(l - 0.7, 0.1, PAR - 0.4);
    if (o.arch) for (let f = 1; f < 5; f += 1) for (const x of C) if (f === 4) k.surround(x - 1.3, F1 + 3 * FH + 1, x + 1.3, F1 + 3 * FH + 2.9, 0.2, 0.08, P.maroon, { crown: true }); b.pop();
  };
  back([-16, -166], [-39.5, -188]); back([-39.5, -188], [-54.5, -188], { door: 1 }); back([-54.5, -188], [-66, -196]); back([-66, -196], [-66, -211.5], { door: 1 }); back([-66, -211.5], [-53.5, -221]); back([-53.5, -221], [-39.5, -219.5]); back([-39.5, -219.5], [-15.5, -242.5]);

  // ---- open escape stairs that close both wing tips: a gallery on every floor, flights side by side ----
  const tip = (A, B, near) => {
    const l = b.wall(A, B); k.facade(0, 0, l, PAR, Array.from({ length: 5 }, (_, f) => ({ t: 'plain', cell: 'doorGrille', x: near ? 4 : l - 4, y: f ? F1 + (f - 1) * FH : FL, w: 1.5, h: 2.3, sill: 0, d: 0.12, lit: false })), { reveal: P.maroon }); b.cbox(0, 0, -0.4, l, PAR, 0); k.band(0, l, 0, 0.5, 0.05, P.maroonD);
    const x0 = near ? 1.2 : l - 9.4, x1 = x0 + 8.2, xa = x0 + 1.3, xb = x1 - 1.3, zo = 3.7, lv = [FL, F1, F1 + FH, F1 + 2 * FH, F1 + 3 * FH], lane = [[1.42, 2.52], [2.6, zo]];
    const rail = (...pts) => k.railing('paint', pts, { h: 1.0, color: P.rail, gap: 0.16 });
    for (let f = 0; f < 5; f++) {
      const y = lv[f], L = !(f & 1), g0 = L ? xa : x0, g1 = L ? x1 : xb, u0 = L ? x0 : xb, u1 = L ? xa : x1, zl = f ? zo : 2.52, side = L ? x0 + 0.03 : x1 - 0.03; // gallery, then the landing (left on even floors, right on odd ones)
      b.solid('plaster', x0, f ? y - 0.16 : 0, 0, x1, y, 1.3, f ? P.peachL : P.peach); b.box('plaster', g0, y - 0.24, 1.3, g1, y, 1.42, P.maroonP); b.cbox(g0, y - 0.24, 1.3, g1, y, 1.42); b.solid('plaster', u0, f ? y - 0.16 : 0, 1.3, u1, y, zl, f ? P.peachL : P.peach);
      if (f) rail([g0, y, 1.36], [g1, y, 1.36]); else { rail([g0, y, 1.36], [x1 - 2.2, y, 1.36]); rail([x1 - 0.55, y, 1.36], [x1, y, 1.36]); }
      rail([side, y, 0], [side, y, zl - 0.04], [L ? xa : xb, y, zl - 0.04]); rail([L ? x1 - 0.03 : x0 + 0.03, y, 0], [L ? x1 - 0.03 : x0 + 0.03, y, 1.36]); if (f === 4) rail([xa, y, 1.36], [xa, y, 2.56]); k.tubeLight(near ? 5.9 : l - 5.9, y + 2.45, 0.08);
      if (f === 4) continue;
      const h = lv[f + 1] - y, m = Math.round(h / 0.2), a = L ? xa : xb, e = L ? xb : xa, dx = (e - a) / m, [z0, z1] = lane[f & 1]; b.cquad([a, y, z0], [e, y + h, z0], [e, y + h, z1], [a, y, z1]); if (!f) b.cbox(xa, 0, z0, xa + 1.9, FL, z1);
      for (let i = 0; i < m; i++) { const q = a + dx * i, t = y + h * (i + 1) / m; b.box('plaster', Math.min(q, q + dx), !f && t < 2.75 ? 0 : t - 0.34, z0, Math.max(q, q + dx), t, z1, P.peachL); }
      b.beam('plaster', [a, y - 0.12, (z0 + z1) / 2], [e, y + h - 0.12, (z0 + z1) / 2], z1 - z0 - 0.02, 0.2, P.peach); for (const z of [z0 + 0.04, z1 - 0.04]) k.railing('paint', [[a, y + 0.06, z], [e, y + h, z]], { h: 0.95, color: P.rail, gap: 0.2 });
    }
    for (const x of [x0 + 0.06, x1 - 0.34]) b.solid('plaster', x, 0, zo - 0.28, x + 0.28, lv[4] + 2.9, zo, P.peach, 'ZzxX');
    k.stairs('marble', x1 - 2.2, x1 - 0.55, 1.42 + 2.1, 0, FL, 0.3, 7, '#b9bdb0'); b.box('plaster', x0 - 0.2, lv[4] + 2.9, 0, x1 + 0.2, lv[4] + 3.05, zo + 0.2, P.peachL); b.pop();
  };
  tip([-2.5, -179.5], [-16, -166], true); tip([-15.5, -242.5], [-3, -228.5], false);

  // ---- roof ------------------------------------------------------------------------------------------------
  k.roof(ring, TOP, { from: 5.1, edge: 0.95 }); k.parapet(ring, TOP, PAR, { color: '#ddb39c' });
  k.headroom([[-38.4, -190.4], [-31.6, -183.6], [-27.4, -187.8], [-34.2, -194.6]], TOP, 3.2); k.headroom([[-36.6, -214], [-32.4, -210], [-27.4, -215.4], [-31.6, -219.4]], TOP, 3.2); k.headroom([[-15, -230], [-9.6, -224.6], [-6.4, -228.2], [-11.8, -233.6]], TOP, 2.8);
  k.solar(-52, -210, TOP, 9, 2); k.solar(-52, -199, TOP, 9, 2); for (const [e, n] of [[-31, -189], [-33.5, -190.6], [-31.6, -215.6], [-10.4, -229]]) k.tank(e, n, TOP + (n < -228 ? 2.8 : 3.2)); for (let i = 0; i < 9; i++) k.b.at(-50 + (i % 3) * 5, -192 - Math.floor(i / 3) * 3.4, TOP), k.b.cbox(-0.5, 0, -0.5, 0.5, 1.2, 0.5), k.b.box('metal', -0.5, 0, -0.5, 0.5, 0.9, 0.5, '#b8bab8'), k.b.cyl('metal', 0, 0, 0.32, 0.9, 1.25, 10, '#8d9090'), k.b.pop(); k.dish(-25, -201, TOP); k.dish(-24, -206, TOP, 150);
  return k.done();
}
function steps(k, x0, x1, z) { for (const x of [x0 + 0.05, x1 - 0.05]) k.railing('metal', [[x, 0, z], [x, FL, 0.12]], { h: 0.9, color: '#cfd1cf', gap: 0, rails: [0.45], collide: false }); }
