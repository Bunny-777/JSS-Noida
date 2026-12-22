import { Kit, P, cols } from '../kit.js';
import { FOOT } from '../../data/layout.js';
import { ccw } from '../../engine/util.js';

const F1 = 4.3, FH = 3.6, TOP = 15.1, PAR = 16, ROSE = '#d08d80';

export function ab2(X) {
  const k = new Kit('ab2', X, 22), b = k.b, ring = ccw(FOOT.ab2);
  // ---- plain elevations; the ones towards the road only carry small vertical windows ----------
  for (let i = 0; i < ring.length; i++) {
    const A = ring[i], B = ring[(i + 1) % ring.length], court = (A[0] + B[0]) / 2 > -62 && (A[1] + B[1]) / 2 < -127 && A[1] > -161 && B[1] > -161;
    const main = Math.abs(Math.hypot(A[0] - B[0], A[1] - B[1]) - 17.04) < 0.3 && A[1] < -126 && A[0] > -62; if (main) { entrance(k, X, A, B); continue; }
    const L = b.wall(A, B), wins = [], C = cols(L, court ? 5.2 : 4.4, 2.5), north = A[1] > -108 && B[1] > -108;
    for (let f = 0; f < 4; f++) for (const x of C) { const y = f ? F1 + (f - 1) * FH : 0; if (north || (A[0] > -38 && B[0] > -38)) wins.push({ t: 'ab', x, y: y + 1.1, w: 1.3, h: 1.8, n: 1 }); else wins.push({ t: 'ab', x, y: y + 1.0, w: Math.min(2.7, L - 1.5), h: 1.9, n: court ? 2 : 1, ac: 0.25, acOut: true }); }
    k.facade(0, 0, L, PAR, wins, { reveal: P.maroon }); b.cbox(0, 0, -0.4, L, 5, 0); k.band(0, L, 0, 0.45, 0.05, P.maroonD); k.band(0, L, F1 - 0.16, F1, 0.1, P.maroon); if (L > 7) { k.pipe(0.6, 0.1, 15.5); k.pipe(L - 0.6, 0.1, 15.5); } b.pop();
  }
  k.roof(ring, TOP); k.parapet(ring, TOP, PAR, { color: '#ddb39c' });
  k.headroom([[-75, -147], [-70, -147], [-70, -140.6], [-75, -140.6]], TOP, 3.2, { win: 1 }); k.headroom([[-81.2, -115.8], [-76.8, -120.4], [-69.8, -113.4], [-73.4, -108]], TOP, 2.6, { win: 2 }); k.headroom([[-62.2, -118.4], [-58.4, -122.2], [-55.4, -119.2], [-59.2, -115.4]], TOP, 2.8);
  k.solar(-54, -122.6, TOP, 13, 5); k.solar(-81, -151.5, TOP, 17, 3); k.solar(-81.4, -133, TOP, 9, 4); k.solar(-70.5, -126, TOP, 6, 2, 45); for (const [e, n] of [[-73.4, -144.6], [-71.6, -142.4], [-59.4, -119], [-75.6, -114.6]]) k.tank(e, n, TOP + (e < -75 ? 2.6 : e < -65 ? 3.2 : 2.8));
  return k.done();
}

function entrance(k, X, A, B) {
  const b = k.b, L = b.wall(A, B), c = L / 2, wins = [], bay = 4.3, xs = [c - 5.0, c + 5.0];
  // piers between recessed rose-coloured window bays
  for (const x of [...xs, c]) for (let f = 0; f < 4; f++) { const y = f ? F1 + (f - 1) * FH : 0; if (x === c && f === 0) continue; wins.push({ x, y: y + 1.15, w: x === c ? 3.6 : bay, h: f ? 1.95 : 2.75, t: 'court', c0: f === 0, mid: x === c }); }
  k.court = function (w) {
    const x0 = w.x - w.w / 2, x1 = w.x + w.w / 2, yt = w.y + (w.c0 ? 1.45 : w.h - 0.55); if (w.mid) { b.quad('plaster', [x0, w.y, -0.2], [x1, w.y, -0.2], [x1, w.y + w.h, -0.2], [x0, w.y + w.h, -0.2], ROSE); return; }
    for (const [u, v] of [[x0, w.x], [w.x, x1]]) this.pane('grille', u, w.y, v, yt, -0.16, { v: Math.floor(this.r() * 4) }); this.pane('gridT', x0, yt, x1, w.y + w.h, -0.2, { lit: false }); b.box('plaster', x0, yt - 0.05, -0.2, x1, yt + 0.05, -0.1, P.maroon, 'ZYy');
    if (this.r() < 0.3 && !w.c0) this.acUnit(w.x + 1, w.y + 0.05, 0.05, true);
  };
  const holes = wins; k.facade(0, 0, L, PAR, holes, { reveal: P.maroonP, depth: 0.2 }); b.cbox(0, 0, -0.4, L, 5, 0);
  for (const x of xs) for (let f = 0; f < 4; f++) { const y = f ? F1 + (f - 1) * FH : 0; k.band(x - bay / 2, x + bay / 2, y + (f ? -0.05 : 0.02), y + 1.12, 0.02, ROSE); if (f) k.band(x - bay / 2, x + bay / 2, y - 0.4, y - 0.05, 0.02, ROSE); }
  for (const x of [c - 7.3, c - 2.75, c + 2.75, c + 7.3]) { b.box('panel', x - 0.12, 0, 0, x + 0.12, PAR - 0.2, 0.1, P.peach, 'ZxX'); }
  k.band(0, L, F1 - 0.14, F1, 0.12, P.maroon);
  // doorway, department board
  k.pane('doorGlass', c - 1.75, 0.45, c - 0.95, 3.0, 0.04, { lit: true }); k.pane('doorGlass', c + 0.95, 0.45, c + 1.75, 3.0, 0.04, { lit: true }); k.pane('doorCream', c - 0.95, 0.45, c + 0.95, 2.75, 0.06, { lit: false });
  k.board('ab2dept', c - 1.8, 2.8, c + 1.8, 4.05, 0.12, 640, (g, w, h) => { g.fillStyle = '#262a4a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9d9e2'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h * 0.32); g.strokeRect(5, h * 0.36, w - 10, h * 0.62); g.fillStyle = '#eef0f6'; g.textAlign = 'center'; g.font = '700 29px Arial'; g.fillText('DEPARTMENT OF MECHANICAL ENGINEERING', w / 2, h * 0.155, w - 24); g.fillText('DEPARTMENT OF ELECTRICAL ENGINEERING', w / 2, h * 0.29, w - 24); g.textAlign = 'left'; const F = [['GROUND FLOOR', 'Mechanical Engg'], ['FIRST FLOOR', 'Electrical Engg'], ['SECOND FLOOR', 'Manufacturing Tech'], ['THIRD FLOOR', 'Class Rooms']]; F.forEach((q, i) => { const x = 16 + i * (w - 24) / 4; g.font = '700 14px Arial'; g.fillText(q[0], x, h * 0.45); g.font = '13px Arial'; g.fillText(q[1], x, h * 0.54); g.fillStyle = 'rgba(238,240,246,.55)'; for (let j = 0; j < 7; j++) g.fillRect(x, h * (0.6 + j * 0.052), 60 + ((i * 7 + j * 13) % 5) * 12, 4); g.fillStyle = '#eef0f6'; }); }, { back: '#1b1e36' });
  // grit canopy on two round columns
  b.box('plaster', c - 3.0, 3.35, 0, c + 3.0, 4.35, 2.6, P.sand, 'ZxXY'); b.quad('plaster', [c - 2.8, 3.15, 0.02], [c + 2.8, 3.15, 0.02], [c + 3, 3.35, 2.6], [c - 3, 3.35, 2.6], '#d9d2c8'); b.quad('plaster', [c + 2.8, 3.15, 0.02], [c + 3, 3.35, 0.02], [c + 3, 3.35, 2.6], [c + 3, 3.35, 2.6], P.sand); k.stain(c - 3, c + 3, 4.33, 0.55, 2.615); k.stain(c - 1.4, c + 2.2, 4.33, 0.7, 2.62);
  k.letters('ACADEMIC BLOCK - II', c, 3.68, 0.42, { z: 2.62, color: '#e9e8e2', depth: 0.1, track: 3, side: '#8a8478' }); k.tubeLight(c, 3.25, 1.4); X.lamps.push([(A[0] + B[0]) / 2 + 1.2, 3.0, -((A[1] + B[1]) / 2 - 1.2), 0.8]);
  for (const x of [c - 1.95, c + 1.95]) { b.cyl('plaster', x, 1.9, 0.23, 0.3, 3.4, 18, P.sand, false); b.cbox(x - 0.2, 0, 1.7, x + 0.2, 3, 2.1); b.box('plaster', x - 0.3, 0, 1.6, x + 0.3, 0.42, 2.2, '#c9c0b2'); }
  b.solid('marble', c - 2.6, 0, 0, c + 2.6, 0.42, 1.7, '#b9b4a8'); k.stairs('marble', c - 1.6, c + 1.6, 2.4, 0, 0.42, 0.35, 2, '#b9b4a8'); b.quad('tileRed', [c - 3.6, 0.02, 2.6], [c - 1.9, 0.02, 2.6], [c - 1.9, 0.42, 1.7], [c - 3.6, 0.42, 1.7], '#ffb58a');
  // wash basin with taps, anti-ragging board, notice board
  b.box('plaster', c + 7.4, 0, 0, c + 8.3, 1.5, 0.14, P.peachL); b.box('paint', c + 7.35, 0.72, 0.1, c + 8.35, 0.92, 0.5, '#b5445c'); for (let i = 0; i < 3; i++) b.box('metal', c + 7.55 + i * 0.27, 1.12, 0.14, c + 7.6 + i * 0.27, 1.17, 0.24, '#d8d8d8'); b.tube('matte', [[c + 7.9, 0.72, 0.3], [c + 7.9, 0.1, 0.16]], 0.03, 6, '#ddd');
  k.board('rag', c + 7.45, 1.85, c + 8.35, 2.55, 0.06, 300, (g, w, h) => { g.fillStyle = '#1f7a62'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e8f4ee'; g.lineWidth = 3; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#f2fbf6'; g.textAlign = 'center'; g.font = '700 27px Arial'; ['DO NOT RUIN YOUR', 'CAREER AND LIFE'].forEach((t, i) => g.fillText(t, w / 2, 40 + i * 32, w - 24)); g.font = 'italic 20px Arial'; g.fillText('by', w / 2, 96); g.font = '700 28px Arial'; g.fillText('Indulging in Ragging', w / 2, 130, w - 24); g.fillStyle = 'rgba(240,250,246,.6)'; for (let j = 0; j < 6; j++) g.fillRect(40, 150 + j * 12, w - 80, 4); }, { back: '#17634f' });
  b.move(c - 5.6, 0, 2.7); b.box('paint', -0.95, 0.7, -0.05, 0.95, 1.95, 0.05, '#1f4d3c'); k.board('nbGreen', -0.88, 0.76, 0.88, 1.89, 0.06, 320, (g, w, h) => { g.fillStyle = '#2b6b50'; g.fillRect(0, 0, w, h); let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 10; i++) { const x = 12 + (i % 5) * 60 + r() * 8, y = 14 + Math.floor(i / 5) * 94 + r() * 10; g.fillStyle = ['#f6f3ea', '#eef2f8', '#f7edc9'][i % 3]; g.fillRect(x, y, 48, 66); g.fillStyle = 'rgba(40,40,60,.6)'; for (let q = 0; q < 8; q++) g.fillRect(x + 5, y + 7 + q * 7, 24 + r() * 14, 2.4); } }); for (const x of [-0.9, 0.86]) b.box('paint', x, 0, -0.03, x + 0.05, 0.72, 0.03, '#1f4d3c'); b.cbox(-0.95, 0, -0.1, 0.95, 1.95, 0.1); b.pop();
  b.pop();
}
