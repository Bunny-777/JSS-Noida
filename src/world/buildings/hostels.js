import { Kit, P, cols } from '../kit.js';
import { ccw } from '../../engine/util.js';
import { FOOT } from '../../data/layout.js';

const G = '#b4bab6', GD = '#8f9795', GL = '#d3d8d3', TRIM = '#5b9c80';

/** One recessed hostel balcony: opening is cut by the caller. */
function balcony(k, w) {
  const b = k.b, x0 = w.x - w.w / 2, x1 = w.x + w.w / 2, d = w.d || 1.25, y0 = w.y, y1 = y0 + w.h;
  k.pane('balc', x0, y0, x1, y1, -d, { color: w.tone || '#fff' });
  b.box('plaster', x0, y0 - 0.02, -0.12, x1, y0 + 0.95, 0.1, w.par || GL, 'ZzYyxX'); b.box('plaster', x0, y0 + 0.95, -0.16, x1, y0 + 1.03, 0.14, w.cap || GD, 'ZYyzxX');
  if (w.slats) for (let i = 1; i < 9; i++) b.box('plaster', x0 + (x1 - x0) * i / 9 - 0.03, y0 + 0.08, 0.1, x0 + (x1 - x0) * i / 9 + 0.03, y0 + 0.9, 0.13, w.cap || GD, 'ZxX');
}
Kit.prototype.balc = function (w) { balcony(this, w); };

// ---------------------------------------------------------------------------------------------
export function boysHostel(X) {
  const k = new Kit('boys', X, 66), b = k.b, FH = 3.1;
  // six-storey rear ranges: balcony bays in projecting frames, posts along the parapet
  const range = (ring, open) => {
    const R = ccw(ring), H = 0.5 + FH * 6, PR = H + 0.9;
    for (let i = 0; i < R.length; i++) {
      const L = b.wall(R[i], R[(i + 1) % R.length]), ws = [];
      if (L < 22) { for (let f = 0; f < 6; f++) for (const x of cols(L, 5, 2.6)) ws.push({ x, y: 0.5 + f * FH + 1, w: 1.5, h: 1.5, t: 'plain', cell: 'slide', d: 0.2, sillC: GD, hood: 1, hoodC: GD }); }
      else { const n = Math.round(L / 7.4), p = L / n; for (let j = 0; j < n; j++) { const c = (j + 0.5) * p; for (let f = 0; f < 6; f++) { const y = 0.5 + f * FH; ws.push({ x: c - 1.45, y: y + 0.12, w: 2.5, h: 2.5, t: 'balc' }, { x: c + 1.45, y: y + 0.12, w: 2.5, h: 2.5, t: 'balc' }); if (j < n - 1) ws.push({ x: c + p / 2, y: y + 1.05, w: 0.8, h: 1.3, t: 'plain', cell: 'vent', d: 0.18, sill: 0 }); }
        for (const s of [-2.9, 2.9]) { b.box('plaster', c + s - 0.16, 0.5, 0, c + s + 0.16, H + 0.2, 0.42, GD, 'ZxXY'); b.cbox(c + s - 0.16, 0, 0, c + s + 0.16, 5, 0.42); } b.box('plaster', c - 3.06, H - 0.1, 0, c + 3.06, H + 0.24, 0.5, GD, 'ZYyxX'); for (let f = 1; f < 6; f++) b.box('plaster', c - 2.8, 0.5 + f * FH - 0.24, 0, c + 2.8, 0.5 + f * FH + 0.1, 0.2, GL, 'ZYy'); b.box('plaster', c + p / 2 - 0.2, PR, -0.3, c + p / 2 + 0.2, PR + 0.9, 0.1, GL); } }
      k.facade(0, 0, L, PR, ws, { mat: 'panel', color: G, depth: 1.25, reveal: GD }); b.cbox(0, 0, -0.4, L, 5, 0.1); k.band(0, L, 0, 0.5, 0.06, GD); k.band(0, L, PR - 0.12, PR + 0.06, 0.1, TRIM); for (const x of [0.4, L - 0.4]) k.pipe(x, 0.1, H, 0.08, GL); k.stain(0, L, PR - 0.12, 1.5, 0.012, 0.8); b.pop();
    }
    k.roof(R, H, { from: 2.9 }); k.parapet(R, H, PR, { band: null, color: GL, cap: PR + 0.06 });
    return H;
  };
  const H = range([[-85.5, 38.5], [-69.5, 38.5], [-69.5, 92], [-85.5, 98]]); range([[-85.5, 98], [-69.5, 92], [-7.5, 103.6], [-10.6, 120.6], [-80, 108.2], [-85.5, 101.5]]);
  const tower = (e, n, deg, w = 7) => { b.at(e, n, 0, deg); b.cbox(-w / 2, H, -3, w / 2, H + 6.2, 3); b.cbox(-w / 2 - 0.9, H + 6.2, -3.9, w / 2 + 0.9, H + 6.6, 3.9); b.cbox(-w / 2 + 0.6, H + 6.6, -2.4, w / 2 - 0.6, H + 8.2, 2.4); b.prism('panel', [[-w / 2, -3], [w / 2, -3], [w / 2, 3], [-w / 2, 3]], H, H + 6.2, GL, { topMat: 'roof', topColor: '#fff' }); b.prism('plaster', [[-w / 2 - 0.9, -3.9], [w / 2 + 0.9, -3.9], [w / 2 + 0.9, 3.9], [-w / 2 - 0.9, 3.9]], H + 6.2, H + 6.6, G, { bottom: true }); b.prism('panel', [[-w / 2 + 0.6, -2.4], [w / 2 - 0.6, -2.4], [w / 2 - 0.6, 2.4], [-w / 2 + 0.6, 2.4]], H + 6.6, H + 8.2, GL); b.move(0, H, 3.0); k.pane('bronze', -0.9, 1.2, 0.9, 4.4, 0.03); k.surround(-0.9, 1.2, 0.9, 4.4, 0.14, 0.08, GD); b.pop(); b.pop(); };
  tower(-77.5, 70, 90); tower(-46, 106.4, 10.6); for (const [e, n] of [[-77, 48], [-77, 56], [-77, 84], [-30, 110], [-22, 111.4], [-62, 103]]) k.tank(e, n, H, 0.9, 1.7); k.solar(-84, 60, H, 6, 2); k.solar(-40, 111, H, 9, 1, 10);
  for (let i = 0; i < 6; i++) { b.at(-83 + i * 2.6, 41, H); b.solid('plaster', -0.2, 0, -0.2, 0.2, 3, 0.2, GL); b.pop(); } b.at(-83.4, 41, H + 3); b.box('plaster', 0, 0, -0.25, 13.8, 0.4, 0.25, GL); b.pop(); // roof pergola
  { const l = b.wall([-69.5, 38.5], [-85.5, 38.5]); void l; b.pop(); }

  // three-storey front block with the lettered tower
  const A = [-53, 37], B = [-16, 85], L0 = Math.hypot(37, 48), F = 3.5, base = 0.45;
  {
    const L = b.wall(A, B), c = L / 2 + 0.6, ws = [], T2 = base + F * 2, PR = T2 + 1.0;
    for (const x of cols(L, 5.4, 3.2)) if (Math.abs(x - c) > 6.4) for (let f = 0; f < 2; f++) { const y = base + f * F; if (f === 1 && Math.round(x) % 3 === 0) ws.push({ x, y: y + 0.1, w: 3.2, h: 2.7, t: 'balc', par: GL, cap: TRIM, d: 0.9 }); else ws.push({ x, y: y + 1.0, w: 3.1, h: 1.7, t: 'plain', cell: 'bronze', d: 0.3, sillC: GD }); }
    k.facade(0, 0, L, PR, ws, { mat: 'panel', color: GL, depth: 0.9, reveal: G }); b.cbox(0, 0, -0.5, L, 5, 0); k.band(0, L, 0, base, 0.06, GD); k.band(0, L, base + F - 0.3, base + F - 0.06, 0.45, G); k.band(-0.05, L + 0.05, PR - 0.1, PR + 0.08, 0.16, TRIM); k.stain(0, L * 0.45, PR - 0.1, 1.3); k.stain(L * 0.55, L, PR - 0.1, 1.3);
    for (const x of cols(L, 5.4, 0.5)) if (Math.abs(x - c) > 5.5) { b.box('plaster', x - 0.42, base, 0, x + 0.42, PR, 0.22, GL, 'ZxX'); b.box('plaster', x - 0.62, PR - 1.5, 0.22, x + 0.62, PR - 0.3, 0.34, GL, 'ZxXYy'); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) b.box('plaster', x - 0.36 + i * 0.27, PR - 1.32 + j * 0.3, 0.34, x - 0.2 + i * 0.27, PR - 1.14 + j * 0.3, 0.345, '#6c7472', 'Z'); b.box('plaster', x - 0.2, PR, -0.2, x + 0.2, PR + 0.8, 0.16, GL); }
    // stepped centre: portico, terrace and tower
    for (const [w, h, z] of [[12.8, 10.9, 1.6], [8.2, 14.2, 2.2]]) { b.box('panel', c - w / 2, w < 10 ? 10.9 : 0, -5, c + w / 2, h, z, GL); b.box('plaster', c - w / 2 - 0.25, h, -5.2, c + w / 2 + 0.25, h + 0.4, z + 0.3, G); b.box('plaster', c - w / 2 - 0.27, h + 0.3, -5.23, c + w / 2 + 0.27, h + 0.44, z + 0.33, TRIM); }
    b.cbox(c - 6.4, 0, -5, c + 6.4, 11.34, 1.6); b.cbox(c - 4.1, 11.3, -5, c + 4.1, 14.6, 2.2); b.cbox(c - 2.9, 14.6, -3.6, c + 2.9, 16.7, 1.9); for (const x of [c - 2.4, c - 0.8, c + 0.8, c + 2.4]) { b.box('plaster', x - 0.36, 11.4, 2.2, x + 0.36, 13.9, 2.23, '#39434a', 'Z'); k.pane('bronze', x - 0.36, 11.4, x + 0.36, 13.9, 2.24); b.box('plaster', x - 0.52, 11.2, 2.2, x - 0.36, 14.1, 2.42, GL, 'ZxX'); b.box('plaster', x + 0.36, 11.2, 2.2, x + 0.52, 14.1, 2.42, GL, 'ZxX'); }
    b.box('panel', c - 2.9, 14.6, -3.6, c + 2.9, 16.4, 1.9, GL); b.box('plaster', c - 3.2, 16.4, -3.9, c + 3.2, 16.7, 2.2, G); k.letters('BOYS HOSTEL', c, 15.2, 0.62, { z: 1.93, color: '#4f9b7c', depth: 0.1, side: '#2f6650' });
    for (const s of [-1, 1]) for (const y of [4.6, 7.9]) { const x = c + s * 4.9; k.pane('slide', x - 0.8, y, x + 0.8, y + 1.5, 1.63); k.surround(x - 0.8, y, x + 0.8, y + 1.5, 0.12, 0.1, G, { z: 1.6 }); }
    b.box('plaster', c - 4.4, 4.0, 1.6, c + 4.4, 4.5, 6.4, GL); b.box('plaster', c - 4.5, 4.42, 1.6, c + 4.5, 4.56, 6.5, TRIM, 'ZYxX'); b.box('plaster', c - 4.4, 7.4, 1.6, c + 4.4, 7.9, 5.4, GL); b.box('plaster', c - 4.5, 7.82, 1.6, c + 4.5, 7.96, 5.5, TRIM, 'ZYxX'); k.railing('paint', [[c - 4.3, 7.96, 1.7], [c - 4.3, 7.96, 5.3], [c + 4.3, 7.96, 5.3], [c + 4.3, 7.96, 1.7]], { color: '#4b8f76', h: 0.8, gap: 0.3, collide: false });
    for (const x of [c - 4.0, c - 1.4, c + 1.4, c + 4.0]) for (const [y0, y1, z] of [[0.45, 4.0, 6.1], [4.5, 7.4, 5.1]]) { b.box('plaster', x - 0.24, y0, z - 0.24, x + 0.24, y1, z + 0.24, G, 'xXzZ'); b.cbox(x - 0.24, y0, z - 0.24, x + 0.24, y1, z + 0.24); } b.box('floor', c - 4.6, 0, 1.6, c + 4.6, 0.45, 6.6, '#b9beb8'); b.cbox(c - 4.6, 0, 1.6, c + 4.6, 0.45, 6.6); k.stairs('marble', c - 3.4, c + 3.4, 7.3, 0, 0.45, 0.35, 2, '#b9beb8'); k.pane('doorGlass', c - 1.3, 0.45, c + 1.3, 3.2, 1.64, { lit: true }); for (const s of [-1, 1]) k.pane('bronze', c + s * 3 - 0.9, 1.3, c + s * 3 + 0.9, 2.9, 1.64); k.tubeLight(c, 4.0, 4); k.pane('doorGlass', c - 1.2, 4.56, c + 1.2, 7.1, 1.64);
    b.pop(); X.lamps.push([-32, 3.4, -58.5, 1]);
    const rear = [[-53, 37], [-16, 85], [-25.5, 92.3], [-62.5, 44.3]]; for (const [p, q2] of [[rear[1], rear[2]], [rear[2], rear[3]], [rear[3], rear[0]]]) { const l = b.wall(p, q2), w2 = []; for (let f = 0; f < 2; f++) for (const x of cols(l, 4.6, 2.4)) w2.push({ x, y: base + f * F + 1, w: 2.2, h: 1.6, t: 'plain', cell: 'slide', d: 0.2, sillC: GD, hood: 1, hoodC: G }); k.facade(0, 0, l, PR, w2, { mat: 'panel', color: GL, reveal: G }); b.cbox(0, 0, -0.4, l, 5, 0); k.band(-0.05, l + 0.05, PR - 0.1, PR + 0.08, 0.16, TRIM); b.pop(); }
    k.roof(rear, T2, { from: 2.9 }); k.parapet(rear, T2, PR, { band: null, color: GL, cap: PR + 0.08 }); k.solar(-52, 44, T2, 5, 1, 52);
  }
  // stepped amphitheatre in the court
  b.at(-50, 66, 0, 52.4); for (let i = 0; i < 7; i++) b.solid('concrete', -13, 0, -2 + i * -1.15 - 1.15, 13, 0.42 * (i + 1), -2 + i * -1.15, '#c7cbc3'); b.pop(); b.at(-46, 58, 0, 52.4); b.flat('concrete', [[-9, 0], [9, 0], [6.5, 6], [-6.5, 6]], 0.12, '#c9ccc4'); b.pop();
  // gatehouse: big cantilevered slab, green steel gates between granite posts
  b.at(-19.6, 49.2, 0, 52.4); b.prism('panel', [[-2.2, -1.8], [2.2, -1.8], [2.2, 1.8], [-2.2, 1.8]], 0, 3.0, '#c9c4b2', { top: false }); b.cbox(-2.2, 0, -1.8, 2.2, 3, 1.8); b.box('plaster', -3.9, 3.0, -3.4, 3.9, 3.9, 3.4, G); b.box('plaster', -4, 3.75, -3.5, 4, 3.98, 3.5, TRIM); for (const [m, x0] of [[1.81, -1.4], [-1.81, -1.4]]) { if (m > 0) { k.pane('bronze', x0, 1.0, x0 + 2.8, 2.5, m + 0.01); k.surround(x0, 1.0, x0 + 2.8, 2.5, 0.08, 0.05, '#555', { z: 1.8 }); } } b.pop();
  const gate = (x0, x1, y = 0) => { b.box('paint', x0, y + 0.12, -0.03, x1, y + 0.2, 0.03, '#2f7258'); b.box('paint', x0, y + 1.78, -0.03, x1, y + 1.86, 0.03, '#2f7258'); b.box('paint', x0, y + 1.0, -0.03, x1, y + 1.06, 0.03, '#2f7258'); for (let x = x0; x <= x1; x += 0.13) b.box('paint', x, y + 0.12, -0.014, x + 0.028, y + 2.0, 0.014, '#2f7258', 'zZxX'); b.cbox(x0, 0, -0.1, x1, 2, 0.1); };
  { const L = b.wall([-48, 34.4], [-12.5, 80.6]); for (let x = 0; x < L; x += 3.6) { b.solid('stone', x - 0.24, 0, -0.24, x + 0.24, 2.15, 0.24, '#aab0b2'); b.box('concrete', x - 0.3, 2.15, -0.3, x + 0.3, 2.28, 0.3, '#9aa3a0'); if (x + 3.6 < L && Math.abs(x + 1.8 - L * 0.5) > 5.5) { gate(x + 0.24, x + 3.36, 0.35); b.solid('concrete', x + 0.24, 0, -0.12, x + 3.36, 0.42, 0.12, '#aeb3ac'); } } b.move(L * 0.5 - 5, 0, 0.4, -58); gate(0, 4); b.pop(); b.move(L * 0.5 + 5, 0, 0.4, 238); gate(0, 4); b.pop(); b.pop(); }
  void L0; return k.done();
}

// ---------------------------------------------------------------------------------------------
export function girlsHostel(X) {
  const k = new Kit('girls', X, 77), b = k.b, FH = 3.15, B0 = 0.45, N = 7, H = B0 + FH * N, PR = H + 1.0, W = '#bcc0c0', WD = '#959b9c', WL = '#d6dada';
  const lawn = (A, B, first, pairs) => { // elevations on the lawn: paired balconies in dark frames
    const L = b.wall(A, B), p = (L - first * 2) / pairs, ws = [];
    for (let j = 0; j < pairs; j++) { const c = first + (j + 0.5) * p; for (let f = 0; f < N; f++) for (const s of [-1.42, 1.42]) ws.push({ x: c + s, y: B0 + f * FH + 0.1, w: 2.55, h: 2.45, t: 'balc', par: WL, cap: WD, slats: 1, d: 1.35, tone: '#d9dcdc' });
      b.box('plaster', c - 3.05, B0, 0, c - 2.7, H + 0.3, 0.75, WD, 'ZxXY'); b.box('plaster', c + 2.7, B0, 0, c + 3.05, H + 0.3, 0.75, WD, 'ZxXY'); b.box('plaster', c - 3.05, H - 0.35, 0, c + 3.05, H + 0.35, 0.85, WD, 'ZYyxX'); b.box('plaster', c - 0.14, B0, 0, c + 0.14, H - 0.35, 0.5, W, 'ZxX'); for (const [u, v, d] of [[-3.05, -2.7, 0.75], [2.7, 3.05, 0.75], [-0.14, 0.14, 0.5]]) b.cbox(c + u, 0, 0, c + v, 5, d); for (let f = 1; f < N; f++) b.box('plaster', c - 2.7, B0 + f * FH - 0.28, 0, c + 2.7, B0 + f * FH + 0.08, 0.45, W, 'ZYy'); }
    k.facade(0, 0, L, PR, ws, { mat: 'panel', color: W, depth: 1.35, reveal: WD }); b.cbox(0, 0, -0.4, L, 5, 0.1); k.band(0, L, 0, B0, 0.06, WD); k.stain(0, L * 0.5, PR, 2.2, 0.012, 0.7); k.stain(L * 0.5, L, PR, 2.2, 0.012, 0.7); b.pop();
  };
  lawn([-14, -310], [-52.2, -310], 1.6, 5); lawn([-61, -303], [-61, -262], 1.6, 5);
  { // chamfer: lens-shaped openings, porthole and roof hoops
    const A = [-52.2, -310], B = [-61, -303], L = b.wall(A, B), c = L / 2, lens = (y, w, h) => { const o = [[c - w / 2, y], [c + w / 2, y]]; for (let i = 1; i < 14; i++) { const a = i / 14; o.push([c + w / 2 - w * a, y + h * Math.pow(Math.sin(Math.PI * a), 0.7)]); } return o; }, circ = Array.from({ length: 36 }, (_, i) => [c + Math.cos(i / 18 * Math.PI) * 2.35, 16.6 + Math.sin(i / 18 * Math.PI) * 2.35]);
    const holes = [lens(4.9, 5.2, 1.15), lens(8.05, 5.2, 1.15), lens(11.2, 5.2, 1.15), circ, lens(20.2, 5, 1.0)]; b.extrude('panel', [[0, 0], [L, 0], [L, PR + 0.8], [0, PR + 0.8]], -0.45, 0, W, { holes, side: WD, noBack: true }); b.cbox(0, 0, -0.4, c - 1.8, 5, 0); b.cbox(c + 1.8, 0, -0.4, L, 5, 0);
    b.quad('plaster', [0, 4, -1.5], [L, 4, -1.5], [L, H, -1.5], [0, H, -1.5], '#565b5c'); for (const y of [4.3, 7.45, 10.6, 14.2, 17.0, 19.8]) for (const x of [c - 2, c, c + 2]) k.pane('slide', x - 0.8, y, x + 0.8, y + 1.7, -1.48); for (const y of [4.9, 8.05, 11.2, 20.2]) { b.box('plaster', c - 2.9, y - 0.3, 0, c + 2.9, y, 0.35, WL, 'ZYyxX'); for (const s of [-2.9, 2.62]) b.box('plaster', c + s, y, 0, c + s + 0.28, y + 0.55, 0.35, WL, 'ZYxX'); }
    b.box('plaster', c - 2.3, 16.3, -0.6, c + 2.3, 16.95, -0.4, '#474d4f', 'ZYy'); k.letters('GIRLS HOSTEL', c, 16.42, 0.42, { z: -0.36, color: '#f3f5f5', depth: 0.05 }); for (let i = 0; i < 8; i++) b.box('metal', c - 1.9 + i * 0.54, 14.6, -0.36, c - 1.86 + i * 0.54, 15.4, -0.32, '#cfd3d3');
    const lob = 3.1; b.box('plaster', c - 3.4, lob, 0, c + 3.4, lob + 0.5, 3.6, WL); b.box('plaster', c - 3.5, lob + 0.4, -0.1, c + 3.5, lob + 0.6, 3.7, WD); for (const x of [c - 3, c + 3]) { b.cyl('plaster', x, 3.1, 0.22, 0, lob, 14, WL, false); b.cbox(x - 0.2, 0, 2.9, x + 0.2, 3, 3.3); } k.pane('doorGlass', c - 1.3, B0, c + 1.3, 3.0, 0.03, { lit: true }); b.cbox(c - 1.8, 0, -0.5, c + 1.8, 3, -0.05); b.solid('floor', c - 3.2, 0, 0, c + 3.2, B0, 3.2, '#b9bcb9'); k.stairs('marble', c - 2.4, c + 2.4, 3.9, 0, B0, 0.35, 2, '#b9bcb9'); k.board('gh', c - 1.5, lob + 0.62, c + 1.5, lob + 1.12, 3.5, 360, (g, w, h) => { g.fillStyle = '#1f8a6a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '700 40px Arial'; g.textAlign = 'center'; g.fillText('GIRLS HOSTEL', w / 2, h * 0.7); }, { back: '#176a51' }); k.tubeLight(c, lob, 1.8);
    b.quad('panel', [L, H, -0.45], [0, H, -0.45], [0, PR + 0.8, -0.45], [L, PR + 0.8, -0.45], W); // seen from the roof
    for (const x of [-0.6, L - 1.4]) { b.box('panel', x, 0, -0.3, x + 2.0, PR + 0.81, 0.45, W, 'ZxXY'); b.cbox(x, 0, -0.3, x + 2.0, 5, 0.45); b.quad('panel', [x + 2, H, -0.3], [x, H, -0.3], [x, PR + 0.81, -0.3], [x + 2, PR + 0.81, -0.3], W); for (let f = 1; f < N; f++) { k.pane('slide', x + 0.35, B0 + f * FH + 0.9, x + 1.65, B0 + f * FH + 2.2, 0.46); k.surround(x + 0.35, B0 + f * FH + 0.9, x + 1.65, B0 + f * FH + 2.2, 0.1, 0.1, WD, { z: 0.45 }); } const y = PR + 0.8; b.box('plaster', x, y, -0.3, x + 0.3, y + 1.7, 0.45, WL); b.box('plaster', x + 1.7, y, -0.3, x + 2.0, y + 1.7, 0.45, WL); b.box('plaster', x, y + 1.4, -0.3, x + 2.0, y + 1.8, 0.45, WL); }
    b.pop(); X.lamps.push([-55, 2.8, 304.4, 0.9]);
  }
  const plain = (A, B) => { const L = b.wall(A, B), ws = []; for (let f = 0; f < N; f++) for (const x of cols(L, 4.2, 2.4)) ws.push({ x, y: B0 + f * FH + 0.95, w: 1.7, h: 1.45, t: 'plain', cell: 'slide', d: 0.22, sillC: WD, hood: 1, hoodC: WL }); k.facade(0, 0, L, PR, ws, { mat: 'panel', color: W, reveal: WD }); b.cbox(0, 0, -0.4, L, 5, 0); k.band(0, L, 0, B0, 0.06, WD); for (const x of [0.5, L - 0.5]) k.pipe(x, 0.1, H, 0.08, WL); k.stain(0, L, PR, 2, 0.012, 0.8); b.pop(); };
  const R = [[-79, -262], [-79, -300], [-88.2, -306], [-88.4, -322.2], [-78.5, -332.4], [-14, -332], [-14, -310]]; for (let i = 0; i < R.length - 1; i++) plain(R[i], R[i + 1]); plain([-61, -262], [-79, -262]);
  const ring = [...R, [-52.2, -310], [-61, -303], [-61, -262]]; k.roof(ring, H, { from: 2.9 }); k.parapet(ring, H, PR, { band: WL, color: W });
  k.headroom([[-76, -272], [-66, -272], [-66, -265], [-76, -265]], H, 3.4, { color: W, band: WD }); k.headroom([[-24, -330], [-17, -330], [-17, -320], [-24, -320]], H, 3.6, { color: W, band: WD }); k.headroom([[-66, -330], [-57, -330], [-57, -322], [-66, -322]], H, 3.2, { color: W, band: WD });
  k.solar(-54, -323.5, H, 26, 3); k.solar(-78, -284, H, 14, 4); for (const [e, n, y] of [[-73, -268, 3.4], [-70, -269, 3.4], [-20, -325, 3.6], [-62, -326, 3.2], [-59.6, -326, 3.2]]) k.tank(e, n, H + y, 0.9, 1.7);
  return k.done();
}

// ---------------------------------------------------------------------------------------------
/** Low housing blocks share one builder: banded concrete with deep sunshades. */
function housing(k, ring, o) {
  const b = k.b, R = ccw(ring), F = o.F || 3.15, n = o.n || 4, B0 = o.base ?? 0.4, H = B0 + F * n, PR = H + (o.par || 0.95), C = o.c, CD = o.cd, CL = o.cl;
  for (let i = 0; i < R.length; i++) {
    const A = R[i], B = R[(i + 1) % R.length], L = b.wall(A, B), ws = [], st = o.stilt && o.stilt(A, B), y0 = st ? B0 + F : 0;
    for (let f = st ? 1 : 0; f < n; f++) cols(L, o.pitch || 3.3, 1.7).forEach((x, j) => { if (L < 2.4) return; const y = B0 + f * F, slim = (j + (o.alt || 0)) % 3 === 2; if (o.balc && j % 3 === 1 && L > 8) ws.push({ x, y: y + 0.1, w: 2.5, h: 2.35, t: 'balc', par: CL, cap: CD, d: 1.1 }); else ws.push({ x, y: y + (slim ? 1.15 : 0.85), w: slim ? 0.75 : 1.55, h: slim ? 1.3 : 1.6, t: 'plain', cell: slim ? 'slim' : o.cell || 'bronze', d: 0.24, sillC: CD }); if (!slim && k.r() < (o.ac || 0.25)) { b.box('paint', x - 1.4, y + 1.7, 0, x - 0.75, y + 2.12, 0.42, '#d9d6cb'); b.box('paint', x - 1.36, y + 1.74, 0.42, x - 0.79, y + 2.08, 0.425, '#6d6f6c', 'Z'); } });
    k.facade(0, y0, L, PR, ws, { mat: 'panel', color: C, depth: o.balc ? 1.1 : 0.26, reveal: CD }); if (!st) { b.cbox(0, 0, -0.4, L, 5, 0); k.band(0, L, 0, B0, 0.06, CD); }
    if (o.shade !== 0) for (let f = st ? 1 : 0; f < n; f++) { const y = B0 + f * F + 2.62; b.box('plaster', -0.6, y, 0, L + 0.6, y + 0.36, 0.62, CL, 'ZYyxX'); if (k.r() < 0.6) k.stain(0, L, y + 0.34, 0.4, 0.632, 0.9); }
    if (st) { b.quad('plaster', [0, y0, -6], [L, y0, -6], [L, y0, 0], [0, y0, 0], CL); for (const x of cols(L, 3.9, 0.35)) { b.solid('plaster', x - 0.25, 0, -0.5, x + 0.25, y0, 0, C); b.solid('plaster', x - 0.25, 0, -4.4, x + 0.25, y0, -3.9, C); } b.move(0, 0, -6); b.quad('plaster', [0, 0, 0], [L, 0, 0], [L, y0, 0], [0, y0, 0], CD); b.cbox(0, 0, -0.3, L, 4, 0); b.pop(); for (const [u, v] of [[0, 0.64], [L - 0.64, L]]) { b.box('plaster', u, 0, -6, v, y0, -0.002, CD, u ? 'xZ' : 'XZ'); b.cbox(u, 0, -6.3, v, 5, 0); } /* thick enough to hide the backs of the windows next door */ b.quad('concrete', [0, 0.1, 0.4], [L, 0.1, 0.4], [L, 0.1, -6], [0, 0.1, -6], '#b7b0a2'); }
    if (o.jali && L > 5) for (const x of [1.0]) { b.box('plaster', x - 0.5, B0 + 0.3, 0.02, x + 0.5, H, 0.06, CL, 'Z'); }
    b.pop();
  }
  k.roof(R, H, { from: 2.9 }); k.parapet(R, H, PR, { band: o.band ?? null, color: C }); return { H, PR };
}

export function residential(X) {
  const k = new Kit('homes', X, 88), b = k.b;
  // international students' hostel
  const S = { c: '#d2c7ae', cd: '#b0a48b', cl: '#ddd4be' }, ring = [[-87.4, 306], [-77, 306], [-77, 309.8], [-66, 309.8], [-66, 306], [-57.4, 306], [-57.4, 309.4], [-53.4, 309.4], [-53.4, 327.8], [-57.8, 327.8], [-57.8, 354.6], [-87.4, 354.6]];
  let q = housing(k, ring, { ...S, n: 3, F: 3.35, base: 0.35, stilt: (A, B) => A[0] > -54 && B[0] > -54, jali: 1, ac: 0.5, par: 1.0 });
  k.headroom([[-76, 311], [-67, 311], [-67, 317], [-76, 317]], q.H, 3.0, { color: S.c, band: S.cl }); k.tank(-62, 312, q.H, 0.9, 1.6); k.tank(-60, 312, q.H, 0.9, 1.6); k.solar(-86, 340, q.H, 8, 3);
  b.at(-71.5, 309.8, 0); b.box('plaster', -5.6, q.H - 0.5, -0.2, 5.6, q.H + 0.1, 3.9, S.cl); k.pane('doorGlass', -1.2, 1.25, 1.2, 3.42, 0.05, { lit: true }); k.surround(-1.2, 1.25, 1.2, 3.42, 0.12, 0.08, S.cd); b.solid('floor', -4, 0, 0, 4, 1.2, 2.2, '#c3b9a4'); k.stairs('marble', -2.2, 2.2, 4.6, 0, 1.2, 0.34, 7, '#c3b9a4'); for (const x of [-2.2, 2.2]) k.railing('metal', [[x, 0, 4.6], [x, 1.2, 2.2]], { color: '#4a4a48', h: 0.9, gap: 0, rails: [0.45] }); k.letters('INTERNATIONAL STUDENTS HOSTEL', 0, 4.02, 0.22, { color: '#5a4a34', depth: 0.03 }); b.pop(); X.lamps.push([-71.5, 3.8, -306.6, 0.8]);
  b.at(-53.4, 311, 0, 90); k.board('ishb', 5.4, 1.2, 6.5, 2.4, 1.4, 240, (g, w, h) => { g.fillStyle = '#1f7f5c'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 28px Arial'; ['Keep your', 'surroundings', 'clean'].forEach((t, i) => g.fillText(t, w / 2, 90 + i * 40)); g.beginPath(); g.arc(w / 2, 40, 18, 0, 7); g.fill(); }, { back: '#17614a' }); b.pop();
  // staff quarters type I and II, guest house
  q = housing(k, FOOT.staff1, { c: '#b6b8ae', cd: '#8e9188', cl: '#cdcfc4', n: 4, F: 3.05, balc: 1 }); k.headroom([[-73, -259], [-66, -259], [-66, -254.5], [-73, -254.5]], q.H, 2.8, { color: '#b6b8ae', band: '#8e9188' }); k.tank(-70, -257, q.H + 2.8); k.tank(-76, -256, q.H);
  q = housing(k, FOOT.staff2, { c: '#b3b7ad', cd: '#878d84', cl: '#cfd3c8', n: 4, F: 3.05, balc: 1, alt: 1 }); k.headroom([[79, -292], [84.5, -292], [84.5, -287], [79, -287]], q.H, 2.8, { color: '#b3b7ad', band: '#878d84' }); k.tank(81, -289, q.H + 2.8); k.tank(83, -297, q.H); k.tank(83, -283, q.H);
  q = housing(k, FOOT.guest, { c: '#e3b6a0', cd: '#a5736a', cl: '#eecbb8', n: 3, F: 3.3, cell: 'cream', band: '#a06c65', pitch: 3.6 }); b.at(-44, -259, q.H); for (const [r, y0, y1] of [[3.5, 0, 1.65], [3.25, 1.65, 2], [2.8, 2, 2.35], [2.05, 2.35, 2.7], [1.3, 2.7, 3.05]]) b.cprism(Array.from({ length: 16 }, (_, i) => [Math.cos(i * Math.PI / 8) * r, Math.sin(i * Math.PI / 8) * r]), y0, y1); b.cyl('panel', 0, 0, 3.4, 0, 1.5, 32, '#e3b6a0', false); b.lathe('curtain', 0, 0, [[3.4, 1.5], [2.6, 2.3], [1.3, 2.9], [0.001, 3.05]], 32, '#e4eef2'); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; b.tube('paint', [[Math.cos(a) * 3.42, 1.5, Math.sin(a) * 3.42], [Math.cos(a) * 2.62, 2.32, Math.sin(a) * 2.62], [Math.cos(a) * 1.3, 2.93, Math.sin(a) * 1.3], [0, 3.08, 0]], 0.05, 4, '#e9e4da'); } b.pop();
  { const L = b.wall([-34.4, -253], [-53.2, -253]), c = L / 2; b.box('plaster', c - 2.6, 3.1, 0, c + 2.6, 3.7, 3.4, '#eecbb8'); b.box('plaster', c - 2.7, 3.6, -0.1, c + 2.7, 3.78, 3.5, P.maroon); for (const x of [c - 2.2, c + 2.2]) { b.cyl('plaster', x, 3.0, 0.2, 0, 3.1, 14, '#eecbb8', false); b.cbox(x - 0.2, 0, 2.8, x + 0.2, 3, 3.2); } b.solid('floor', c - 2.6, 0, 0, c + 2.6, 0.4, 3.3, '#cbbfae'); k.stairs('marble', c - 2, c + 2, 4.0, 0, 0.4, 0.35, 2, '#cbbfae'); k.pane('doorWood', c - 0.9, 0.4, c + 0.9, 2.9, 0.04, { lit: false }); k.letters('GUEST HOUSE', c, 3.2, 0.3, { z: 3.41, color: '#7a3f38', depth: 0.05 }); b.pop(); X.lamps.push([-44, 2.9, 251, 0.6]); }
  return k.done();
}
