// Worker: works out how much sky every cell of the campus can see. See skyvis.js.
import { CELL, E0, N0, NX, NY, NZ, H } from './skygrid.js';
import { inPoly } from './util.js';

// crown radius, underside and top of a tree of size 1
const CROWN = { neem: [4.6, 2.8, 9.4], pilkhan: [5.4, 2.6, 9.6], gulmohar: [5.6, 3, 8.6], young: [2.2, 1.6, 4.8], champa: [2.4, 1.5, 4.2], ashoka: [1.4, 0.4, 9], palm: [2.6, 5, 9], araucaria: [2, 0.6, 8], bamboo: [2.4, 0.5, 7] };

function bake(masses, trees) {
  const data = new Uint8Array(NX * NY * NZ * 4);
  const B = new Float32Array(NX * NY), T = new Float32Array(NX * NY), U = new Float32Array(NX * NY).fill(99), ix = (e) => Math.floor((e - E0) / CELL), iy = (n) => Math.floor((n - N0) / CELL);
  for (const m of masses) { if ((m.y0 || 0) > 2.5) continue; const X = m.ring.map((p) => p[0]), Y = m.ring.map((p) => p[1]); for (let j = Math.max(0, iy(Math.min(...Y))); j <= Math.min(NY - 1, iy(Math.max(...Y))); j++) for (let i = Math.max(0, ix(Math.min(...X))); i <= Math.min(NX - 1, ix(Math.max(...X))); i++) { const k = j * NX + i; if (B[k] < m.y1 && inPoly(E0 + (i + 0.5) * CELL, N0 + (j + 0.5) * CELL, m.ring)) B[k] = m.y1; } }
  for (const t of trees) { const c = CROWN[t.sp]; if (!c) continue; const r = c[0] * t.s * 0.92, i0 = ix(t.e - r), i1 = ix(t.e + r), j0 = iy(t.n - r), j1 = iy(t.n + r); for (let j = Math.max(0, j0); j <= Math.min(NY - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(NX - 1, i1); i++) { const d = Math.hypot(E0 + (i + 0.5) * CELL - t.e, N0 + (j + 0.5) * CELL - t.n) / r; if (d > 1) continue; const k = j * NX + i, q = Math.sqrt(1 - d * d), mid = t.h + (c[1] + c[2]) / 2 * t.s, half = (c[2] - c[1]) / 2 * t.s * q; T[k] = Math.max(T[k], mid + half); U[k] = Math.min(U[k], mid - half); } }
  // twelve directions, ten steps each: flat arrays, because this inner loop runs fifty million times
  const DIR = 12, D = [0.7, 1.6, 2.8, 4.2, 6, 8.5, 12, 16.5, 23, 33], ND = D.length, C = new Float32Array(DIR), S = new Float32Array(DIR), DX = new Int32Array(DIR * ND), DY = new Int32Array(DIR * ND), n2 = new Float32Array(ND), o2 = new Float32Array(ND), t2 = new Float32Array(ND), u2 = new Float32Array(ND);
  for (let a = 0; a < DIR; a++) { C[a] = Math.cos(a / DIR * 6.2832 + 0.13); S[a] = Math.sin(a / DIR * 6.2832 + 0.13); for (let q = 0; q < ND; q++) { DX[a * ND + q] = Math.round(C[a] * D[q] / CELL); DY[a * ND + q] = Math.round(S[a] * D[q] / CELL); } }
  for (let q = 0; q < ND; q++) { n2[q] = D[q] ** 2; o2[q] = (D[q] + 1.5) ** 2; t2[q] = Math.max(0.2, D[q] - 0.75) ** 2; u2[q] = (D[q] + 0.75) ** 2; }
  // squared sine of the angle up to height h at distance d is h*h/(h*h+d*d)
  for (let z = 0; z < NZ; z++) { const y = H(z) + 0.4; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const at = j * NX + i, dd = B[at] > y ? o2 : n2; let s0 = 0, sx = 0, sy = 0, w = 0;
    for (let a = 0; a < DIR; a++) {
      let hb = 0, lo = 1, hi = 0;
      for (let q = 0; q < ND; q++) {
        const p = a * ND + q, x = i + DX[p], v = j + DY[p]; if (x < 0 || v < 0 || x >= NX || v >= NY) break; const k = v * NX + x, b = B[k] - y, c = T[k] - y;
        if (b > 0) { const g = b * b / (b * b + dd[q]); if (g > hb) hb = g; }
        if (c > 0) { const g = c * c / (c * c + t2[q]), u = U[k] - y, l = u > 0 ? u * u / (u * u + u2[q]) : 0; if (g > hi) hi = g; if (l < lo) lo = l; }
      }
      const m = lo > hb ? lo : hb, o = Math.max(0, 1 - hb - (hi > m ? (hi - m) * 0.72 : 0)); s0 += o; sx += o * C[a]; sy += o * S[a]; w += hb;
    }
    const k = (z * NX * NY + at) * 4; data[k] = s0 / DIR * 255; data[k + 1] = 128 + sx / DIR * 254; data[k + 2] = 128 + sy / DIR * 254; data[k + 3] = w / DIR * 255; } }
  // smooth a little, so that the cells never show
  const c = data.slice(); for (let z = 0; z < NZ; z++) for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) { const k = (z * NX * NY + j * NX + i) * 4; for (let q = 0; q < 4; q++) data[k + q] = (c[k + q] * 2 + c[k + q - 4] + c[k + q + 4] + c[k + q - NX * 4] + c[k + q + NX * 4]) / 6; }
  return data;
}

self.onmessage = (e) => { const d = bake(e.data.masses, e.data.trees); self.postMessage(d, [d.buffer]); };
