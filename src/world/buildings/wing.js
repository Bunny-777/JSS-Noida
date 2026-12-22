import { P, archPts } from '../kit.js';
import { noticeArt } from './ab1.js';

export const PT = '#e9bba6'; // porch and arcade plaster reads a touch warmer than the grit panels

/**
 * One arm of the campus' signature "V" front (AB-I and AB-III): open arcade with a corridor
 * behind it, floors of maroon-framed windows above. Positions `s` run from the centre outwards.
 */
export function wing(k, A, B, flip, o) {
  const b = k.b, L = b.wall(A, B), at = (s) => (flip ? L - s : s), span = (a, c) => (flip ? [L - c, L - a] : [a, c]);
  const { FL, F1, FH, floors, PAR, narrow, wide, arches, blocks } = o, wins = [], low = o.low || 0;
  for (let f = 0; f < floors; f++) {
    const y = F1 + f * FH + 0.95, top = o.crown && f === floors - 1;
    for (const s of narrow) wins.push({ t: 'ab', x: at(s), y: y + (top ? 0.1 : 0), w: top ? 1.3 : o.nw || 1.25, h: top ? 1.75 : 1.95, n: top ? 2 : 1, slim: top, crown: top, mw: 0.16, ac: o.crown ? 0 : 0.15 });
    for (const s of wide) wins.push({ t: 'ab', x: at(s), y: y + (top ? 0.1 : 0), w: top ? 3.7 : o.ww || 4.0, h: top ? 1.75 : 1.95, n: top ? 4 : 2, slim: top, crown: top, mw: top ? 0.24 : 0.34, ac: top ? 0.05 : 0.4, acOut: f === 0 });
  }
  k.facade(0, F1, L, PAR, wins, { color: P.peach, reveal: P.maroon, depth: 0.3 });
  const ar = arches.map(([a, c]) => { const [x0, x1] = span(a, c); return { x0, x1 }; }).sort((p, q) => p.x0 - q.x0);
  k.arches(0, L, FL, F1, ar, FL + 2.17, { color: PT });
  if (low) for (const [a, c] of arches.slice(1)) { const [x0, x1] = span(a, c); b.box('plaster', x0, FL, -0.4, x1, FL + low, -0.06, PT, 'ZzY'); b.box('plaster', x0, FL + low, -0.46, x1, FL + low + 0.07, 0, P.maroonP, 'ZzYy'); b.cbox(x0, FL, -0.4, x1, FL + low, 0); b.sphere('plaster', (x0 + x1) / 2, FL + low * 0.45, 0.0, 0.07, 8, P.maroonP); }
  if (FL > 0.8) { b.box('plaster', 0, 0.5, -0.45, L, FL, 0.05, P.maroonP, 'ZY'); b.box('plaster', 0, 0, -0.45, L, 0.5, 0.35, '#e9e6df', 'ZYxX'); } else b.box('plaster', 0, 0, -0.45, L, FL, 0.04, P.maroonD, 'ZY');
  b.cbox(0, 0, -0.45, L, FL, 0.05);
  k.band(...span(o.join, L), F1 - 0.18, F1 - 0.04, 0.16, P.maroon); k.band(...span(o.join, L), F1 - 0.04, F1 + 0.06, 0.26, P.maroonD); k.band(...span(o.join, L), F1 - 0.3, F1 - 0.24, 0.08, P.maroonP);
  const D = 3.4, C = F1 - 0.28;
  b.flat('floor', [[0, 0], [L, 0], [L, D], [0, D]], FL, '#c9bba6'); b.cquad([0, FL, 0], [L, FL, 0], [L, FL, -D], [0, FL, -D]);
  b.quad('plaster', [0, C, -D], [L, C, -D], [L, C, -0.45], [0, C, -0.45], '#efe2d6');
  const inner = arches.slice(1).map(([a, c], i) => { const x = at((a + c) / 2); return i % 3 === 2 ? { t: 'plain', cell: 'doorWood', x, y: FL, w: 1.5, h: 2.4, sill: 0, d: 0.12, lit: false } : { t: 'plain', cell: 'grille', x, y: FL + 0.9, w: 1.35, h: 1.7, d: 0.14, sillC: P.maroonP }; });
  b.move(0, 0, -D); k.facade(0, FL, L, C, inner, { mat: 'plaster', color: '#e2b3a0', depth: 0.14 }); b.box('plaster', 0, FL, 0, L, FL + 0.35, 0.03, P.maroonD, 'ZY'); b.cbox(0, FL - 0.5, -0.3, L, C, 0.02);
  for (let i = 0; i < Math.floor(L / 5.4); i++) k.tubeLight(at(4 + i * 5.4), C - 0.45, 0.1);
  arches.slice(1).forEach(([, c], i) => { if (i % 3 === 0) k.board('nb' + (i % 2), at(c + 0.32) - 0.55, FL + 1.1, at(c + 0.32) + 0.55, FL + 1.95, 0.05, 256, noticeArt(i), { frame: 0.05, frameC: '#6b4a34', back: '#6b4a34' }); });
  b.pop();
  for (const [s0, s1, h] of blocks) { const [x0, x1] = span(s0, Math.min(s1, L)); b.box('panel', x0, PAR, -0.55, x1, PAR + h, 0, P.peach); b.cbox(x0, PAR - 0.5, -0.6, x1, PAR + h, 0); b.box('plaster', x0 - 0.06, PAR + h - 0.16, -0.6, x1 + 0.06, PAR + h + 0.06, 0.08, P.maroon); }
  for (const s of o.pipes) k.pipe(at(s), F1 + 0.1, PAR - 0.5, 0.08, '#dfa88c');
  for (const s of wide) k.stain(...span(s - 3.4, s + 3.4), PAR - 0.2, 1.0);
  if (o.text) o.text(k, at, L);
  b.pop();
  return L;
}
/** Semi-octagonal entrance porch. face(): one side with a single arch, in its own wall frame. */
export function porchFace(k, A, B, ax0, ax1, spring, rise, FL, PH) {
  const b = k.b, L = b.wall(A, B); k.arches(0, L, FL, PH, [{ x0: ax0, x1: ax1 }], spring, { color: PT, t: 0.5, rise, base: 0.34 });
  b.box('plaster', -0.05, 0, -0.5, L + 0.05, FL, 0.05, P.maroonD, 'ZY'); b.cbox(0, 0, -0.5, L, FL, 0.05);
  k.band(-0.08, L + 0.08, PH - 0.08, PH + 0.1, 0.2, P.maroonD); k.band(-0.05, L + 0.05, PH - 0.26, PH - 0.08, 0.12, P.maroon); k.stain(0.1, L - 0.1, PH - 0.3, 0.7);
  return L;
}
/** Closes the wedge where a wing's veranda meets the central lobby at an angle. C: the shared outer corner; A, B: the two inner corners, wall facing C. */
export function wedge(k, C, A, B, FL, top) {
  const b = k.b; b.flat('floor', [C, A, B], FL, '#c9bba6'); b.cflat([C, A, B], FL); const d = Math.hypot(B[0] - A[0], B[1] - A[1]) / 0.4, x = (B[0] - A[0]) / d, y = (B[1] - A[1]) / d; b.flat('plaster', [C, [A[0] - x, A[1] - y], [B[0] + x, B[1] + y]], top + 0.012, '#efe2d6', [], false); // tucked just above the neighbouring ceilings
  const l = b.wall(A, B); b.quad('plaster', [-0.12, 0, 0], [l + 0.12, 0, 0], [l + 0.12, top + 0.1, 0], [-0.12, top + 0.1, 0], '#e2b3a0'); b.box('plaster', 0, FL, 0, l, FL + 0.35, 0.03, P.maroonD, 'ZY'); b.cbox(-0.15, 0, -0.3, l + 0.15, 5, 0.02); b.pop();
}
export { archPts };
