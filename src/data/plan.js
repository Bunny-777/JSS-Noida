import { BOUNDARY, FOOT, ROADS, PAVES, ZONES, BAYS } from './layout.js';

// Two-dimensional campus plan, shared by the painted signboard, the minimap and the full map.
export const LEGEND = ['Academic Block - I', 'Academic Block - II', 'Academic Block - III, Library', 'RO plant', 'AC plant', 'Guest house', 'Staff quarters - I', 'Girls hostel', 'Staff quarters - II', 'Amenities block, Bank, ATM', 'Cafeteria, Multipurpose hall', 'Central workshop', 'Academic Block - IV (Civil)', 'Boys hostel', 'Temple', 'Academic Block - V', 'International hostel', 'Guard rooms', 'Parking', 'Sports grounds', 'DG room', 'Electrical room'];
export const NUM = [[-2, -134, 1], [-64, -134, 2], [-42, -204, 3], [12.5, -198, 4], [-46, -226, 5], [-44, -262, 6], [-69, -256, 7], [-70, -300, 8], [80, -290, 9], [72, -263, 10], [-65, -58, 11], [-72, -17, 12], [-68, 12, 13], [-60, 84, 14], [43, 71, 15], [-72, 200, 16], [-72, 330, 17], [98, -106, 18], [54, -134, 19], [16, -4, 20], [63, -358, 21], [90, -362, 22]];
const E0 = -106, E1 = 102, N0 = -394, N1 = 397;

/** Uniform scale + offset fitting the campus in w x h. rotate = north to the right. */
export function planFit(w, h, rotate = false) {
  const W = rotate ? N1 - N0 : E1 - E0, H = rotate ? E1 - E0 : N1 - N0, k = Math.min(w / W, h / H), ox = (w - W * k) / 2, oy = (h - H * k) / 2;
  return { k, w, h, to: rotate ? (e, n) => [ox + (n - N0) * k, oy + (e - E0) * k] : (e, n) => [ox + (e - E0) * k, oy + (N1 - n) * k], from: rotate ? (x, y) => [E0 + (y - oy) / k, N0 + (x - ox) / k] : (x, y) => [E0 + (x - ox) / k, N1 - (y - oy) / k] };
}
const THEME = { ground: '#d9e3bd', lawn: '#bcd58f', soil: '#dcc9a3', road: '#fffdf6', edge: '#c9b48f', pave: '#edd2bd', wall: '#8a4a42', bldg: '#d08a72', bldgE: '#8a3f36', temple: '#e9a83a', num: '#fff', numBg: '#7a2f2b' };
export function drawPlan(g, w, h, o = {}) {
  const f = planFit(w, h, o.rotate), c = { ...THEME, ...o.theme }, k = f.k;
  const path = (p, close) => { g.beginPath(); p.forEach((q, i) => { const [x, y] = f.to(q[0], q[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); if (close) g.closePath(); };
  g.lineJoin = g.lineCap = 'round'; path(BOUNDARY, 1); g.fillStyle = c.ground; g.fill(); g.save(); g.clip();
  for (const z of ZONES) { path(z.poly, 1); g.fillStyle = z.d > 0.5 ? c.soil : c.lawn; g.fill(); }
  for (const p of PAVES) { path(p.poly || p.path, !!p.poly); if (p.poly) { g.fillStyle = c.pave; g.fill(); } else { g.strokeStyle = c.pave; g.lineWidth = p.w * k; g.stroke(); } }
  g.restore();
  for (const [col, add] of [[c.edge, 1.8], [c.road, 0]]) { for (const r of ROADS) { path(r.pts); g.strokeStyle = col; g.lineWidth = (r.w + add) * k; g.stroke(); } if (!add) for (const b of BAYS) { path([b.a, b.b]); g.strokeStyle = c.road; g.lineWidth = b.d * 1.6 * k; g.stroke(); } }
  path(BOUNDARY, 1); g.strokeStyle = c.wall; g.lineWidth = Math.max(1.4, 1.5 * k); g.stroke();
  if (o.shadow !== false) { g.fillStyle = 'rgba(70,40,20,.28)'; for (const n in FOOT) { if (n === 'ro') continue; path(FOOT[n].map((p) => [p[0] + 2, p[1] - 2]), 1); g.fill(); } }
  for (const n in FOOT) { path(FOOT[n], 1); g.fillStyle = n === 'temple' ? c.temple : n === 'ro' ? c.pave : c.bldg; g.fill(); g.strokeStyle = c.bldgE; g.lineWidth = Math.max(0.8, 0.6 * k); g.stroke(); }
  // pitches
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(0.8, 0.35 * k); path([[-30, 43], [30, 43], [30, -20], [-30, -20]], 1); g.stroke(); path([[72.9, 12.6], [82.4, 15.6], [94.2, -17.2], [84.8, -20.6]], 1); g.fillStyle = '#c9705c'; g.fill(); g.stroke();
  if (o.numbers) { g.textAlign = 'center'; g.textBaseline = 'middle'; const r = Math.max(8, 7 * k); g.font = `700 ${r * 1.15}px Arial`; for (const [e, n, i] of NUM) { const [x, y] = f.to(e, n); g.fillStyle = c.numBg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = c.num; g.fillText(String(i), x, y + 0.5); } g.textBaseline = 'alphabetic'; }
  return f;
}
