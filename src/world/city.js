import * as THREE from 'three';
import { Builder, shade } from '../engine/geo.js';
import { canvasTex } from '../engine/textures.js';
import { rng, ccw } from '../engine/util.js';
import { U } from '../engine/materials.js';
import { planSector, paintSector, canopies } from './sector.js';
import ctx from '../data/context.json';

// Sector 62 around the campus: OpenStreetMap outlines nearby, generic plots further out.
const BW = 3.6, FH = 3.4, N = 4; // one texture tile = 4 bays x 4 floors
function facade(kind, seed) {
  const r = rng(seed), S = 512, c = S / N, lit = document.createElement('canvas'); lit.width = lit.height = S; const e = lit.getContext('2d'); e.fillStyle = '#000'; e.fillRect(0, 0, S, S);
  const map = canvasTex(S, S, (g) => {
    const base = { glass: '#6f8794', grey: '#b9bab4', brick: '#b5705c', cream: '#d9cbb0', white: '#dcdcd6' }[kind]; g.fillStyle = base; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.05})`; g.fillRect(r() * S, r() * S, 4 + r() * 40, 2 + r() * 30); }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const X = x * c, Y = y * c, sky = r(), on = r() < 0.34, gl = () => { const q = g.createLinearGradient(0, Y, 0, Y + c), v = 34 + sky * 40; q.addColorStop(0, `rgb(${v + 22},${v + 38},${v + 50})`); q.addColorStop(1, `rgb(${v * 0.6},${v * 0.72},${v * 0.8})`); return q; };
      const win = (a, b, w, h) => { g.fillStyle = gl(); g.fillRect(X + a, Y + b, w, h); if (r() < 0.4 && kind !== 'glass') { g.fillStyle = ['#c9bb9c', '#a5a89f', '#8f9aa0'][Math.floor(r() * 3)]; g.globalAlpha = 0.6; g.fillRect(X + a, Y + b, w * (0.3 + r() * 0.5), h); g.globalAlpha = 1; } if (on) { e.fillStyle = ['#ffd696', '#ffe8c4', '#dfe9ff'][Math.floor(r() * 3)]; e.globalAlpha = 0.55 + r() * 0.45; e.fillRect(X + a, Y + b, w, h); e.globalAlpha = 1; } };
      if (kind === 'glass') { win(3, 3, c - 6, c * 0.68); g.fillStyle = '#4c6370'; g.fillRect(X + 3, Y + c * 0.72, c - 6, c * 0.26); g.fillStyle = '#c3ccd0'; g.fillRect(X, Y, 3, c); g.fillRect(X + c / 2 - 1, Y, 3, c); g.fillRect(X, Y, c, 3); g.fillRect(X, Y + c * 0.7, c, 3); }
      else if (kind === 'brick') { g.fillStyle = '#e4d2b6'; g.fillRect(X, Y, c, 12); if (x % 2) { g.fillStyle = '#6a4038'; g.fillRect(X + 12, Y + 18, c - 24, c - 30); win(24, 26, c - 60, c - 44); g.fillStyle = '#e8dcc6'; g.fillRect(X + 8, Y + c * 0.62, c - 16, c * 0.3); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(X + 8, Y + c * 0.62, c - 16, 4); } else { win(34, 34, c - 68, c * 0.46); g.fillStyle = '#ecdcc2'; g.fillRect(X + 28, Y + 26, c - 56, 8); } }
      else if (kind === 'grey') { win(0, 36, c, c * 0.44); g.fillStyle = '#8c8f8b'; g.fillRect(X, Y + 36 + c * 0.44, c, 6); g.fillRect(X + c / 2 - 2, Y + 36, 4, c * 0.44); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(X, Y + 30, c, 6); }
      else { win(26, 34, c - 52, c * 0.46); g.strokeStyle = kind === 'white' ? '#8f9592' : '#f0e8d6'; g.lineWidth = 5; g.strokeRect(X + 26, Y + 34, c - 52, c * 0.46); g.beginPath(); g.moveTo(X + c / 2, Y + 34); g.lineTo(X + c / 2, Y + 34 + c * 0.46); g.stroke(); g.fillStyle = kind === 'white' ? '#b9bcb6' : '#b7a582'; g.fillRect(X + 18, Y + 22, c - 36, 10); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(X + 26, Y + 32, c - 52, 8); if (r() < 0.3) { g.fillStyle = '#d5d6d2'; g.fillRect(X + c - 46, Y + c * 0.84, 34, 18); g.fillStyle = '#4a4d4d'; g.fillRect(X + c - 40, Y + c * 0.86, 14, 14); } }
    }
  }, { repeat: true });
  const em = new THREE.CanvasTexture(lit); em.colorSpace = THREE.SRGBColorSpace; em.wrapS = em.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map, emissiveMap: em, emissive: '#ffffff', emissiveIntensity: 0, vertexColors: true, roughness: kind === 'glass' ? 0.25 : 0.85, metalness: kind === 'glass' ? 0.35 : 0 });
}

export function buildCity(M, T, q) {
  const kinds = ['glass', 'grey', 'brick', 'cream', 'white']; kinds.forEach((k, i) => { M['city' + i] = facade(k, 900 + i); });
  const r = rng(4242), kits = ['cityN', 'cityE', 'cityS', 'cityW', 'lowN', 'lowE', 'lowS', 'lowW'].map((n) => new Builder(n)), quarter = (x, y, low) => kits[(y > Math.abs(x) * 1.6 ? 0 : -y > Math.abs(x) * 1.6 ? 2 : x > 0 ? 1 : 3) + (low ? 4 : 0)], mapped = [], solid = [];
  const block = (b, poly, H, kind, detail, plain) => {
    const P = ccw(poly), fl = Math.max(1, Math.round(H / FH)), h = fl * FH, tint = shade('#fff', 0.82 + r() * 0.2), top = h + 0.9, near = P.some((p) => Math.abs(p[0]) < 360 && Math.abs(p[1]) < 500), u0 = Math.floor(r() * 4) / 4;
    for (let i = 0; i < P.length; i++) { const L = b.wall(P[i], P[(i + 1) % P.length]), bays = Math.max(1, Math.round(L / BW)); b.quad('city' + kind, [0, 0, 0], [L, 0, 0], [L, h, 0], [0, h, 0], tint, [u0, 0, u0 + bays / N, 0, u0 + bays / N, fl / N, u0, fl / N]); if (!plain) b.quad('plaster', [0, h, 0], [L, h, 0], [L, top, 0], [0, top, 0], ['#a9b3b6', '#b9b9b2', '#c98f79', '#d8c9ac', '#d9d9d2'][kind]); if (detail) b.quad('plaster', [L, h - 0.1, -0.25], [0, h - 0.1, -0.25], [0, top, -0.25], [L, top, -0.25], '#b5b0a4'); b.pop(); }
    if (near) solid.push({ ring: P, y0: 0, y1: top }); b.flat('roof', P, h, '#d9d5cb'); const cx = P.reduce((s, p) => s + p[0], 0) / P.length, cy = P.reduce((s, p) => s + p[1], 0) / P.length;
    if (detail || r() < (plain ? 0.35 : 0.6)) { const w = 2.2 + r() * 2, d = 2 + r() * 1.5; b.prism('plaster', [[cx - w, cy - d], [cx + w, cy - d], [cx + w, cy + d], [cx - w, cy + d]], h, h + 3 + r(), ['#8fa0a8', '#c2c1b8', '#c07a66', '#d9cbb0', '#deded8'][kind]); if (detail) for (let i = 0; i < 3; i++) b.at(cx + w + 1.5 + i * 1.7, cy, h).cyl('paint', 0, 0, 0.7, 0, 1.6, 10, '#25282b').pop(); }
  };
  for (const c of ctx.b) { const P = ccw(c.p), xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), x = (x0 + x1) / 2, y = (y0 + y1) / 2, sz = Math.max(x1 - x0, y1 - y0), lv = +c.l || (sz < 9 ? 2 : 4 + Math.floor(r() * 6)); block(quarter(x, y), P, lv * FH, sz > 45 ? 0 : Math.floor(r() * 5), Math.hypot(x, y) < 330 || sz < 60); mapped.push({ p: P, x, y, x0, x1, y0, y1, r: sz * 0.6, H: lv * FH }); }
  const plan = planSector(mapped); for (const p of plan.blocks) block(quarter(p.x, p.y, p.H < 24), p.p, p.H, p.k, p.o === 1 && Math.hypot(p.x, p.y) < 420, p.o === 2);
  U.city.value = paintSector(plan, mapped, q.low ? 1024 : 2048); const b = kits[3];
  // red-and-white telecom mast that shows above the trees
  b.at(-168, 210, 0); for (let i = 0; i < 14; i++) { const y0 = i * 3, w0 = 1.6 - i * 0.095, w1 = w0 - 0.095, c = i & 1 ? '#e4e0d8' : '#c0392f'; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.beam('paint', [p * w0, y0, q * w0], [p * w1, y0 + 3, q * w1], 0.12, 0.12, c); for (let j = 0; j < 4; j++) { const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], A = C[j], B = C[(j + 1) % 4]; b.beam('paint', [A[0] * w0, y0, A[1] * w0], [B[0] * w1, y0 + 3, B[1] * w1], 0.06, 0.06, c); } } b.pop();
  // low buildings and far trees hide behind the boundary wall and trees until the visitor is up in the air
  const g = new THREE.Group(), low = new THREE.Group(); kits.forEach((k, i) => { const o = k.build(M, { cast: false }); for (const m of o.children) if (m.material === M.plaster || m.material === M.roof) m.receiveShadow = false; (i < 4 ? g : low).add(o); }); low.add(canopies(T, plan.trees)); g.add(low);
  return { group: g, low, solid, placed: plan.placed, clear: plan.clear, count: [plan.blocks.length, plan.trees.length] };
}
