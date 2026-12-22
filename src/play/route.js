import { clamp, inPoly, polyDist } from '../engine/util.js';
import { BOUNDARY } from '../data/layout.js';
import { STEP } from './player.js';
import { Vector3 } from 'three';

const C = 1.5, E0 = -108, N0 = -396, NX = 156, NY = 530, _o = {}, _p = { x: 0, y: 0, z: 0 };
const mid = (i, j) => [E0 + (i + 0.5) * C, N0 + (j + 0.5) * C], cellOf = (p) => [clamp(Math.floor((p[0] - E0) / C), 0, NX - 1), clamp(Math.floor((p[1] - N0) / C), 0, NY - 1)];
/** Walking directions: A* over a 1.5 m grid. Cells, and the steps between them, are tested against the collision world only when reached. */
export class Router {
  constructor(col, grass) { this.col = col; this.grass = grass; this.cell = new Float32Array(NX * NY); this.link = new Uint8Array(NX * NY * 4); }
  ground(e, n) { return this.col.height(e, -n, 1.5); }
  /** No room for a walker here? Edges up to STEP are stepped onto, so only what stands higher than that counts. */
  blocked(e, n, r, f = this.ground(e, n)) { if (f > 0.8) return true; _p.x = e; _p.y = f + STEP; _p.z = -n; this.col.capsule(_p, r, 1.6 - STEP, _o); return _o.wall > 0.03 || _o.dy > 0.03; }
  cost(i, j) { const k = j * NX + i; if (this.cell[k]) return this.cell[k]; const [e, n] = mid(i, j), g = this.grass(e, n); return (this.cell[k] = this.blocked(e, n, 0.42) ? 1e6 : !inPoly(e, n, BOUNDARY) ? 14 : g > 0.35 ? 2.6 : g > 0.12 ? 1.6 : 1); }
  /** Is there room to walk straight from A to B? Bollards, hedges and fences can hide between two free cells. */
  clear(A, B) { const m = Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / 0.32); let was = this.ground(A[0], A[1]); for (let k = 1; k <= m; k++) { const e = A[0] + (B[0] - A[0]) * k / m, n = A[1] + (B[1] - A[1]) * k / m, f = this.ground(e, n); if (Math.abs(f - was) > STEP || (k < m && this.blocked(e, n, 0.34, f))) return false; was = f; } return true; }
  step(i, j, x, y) { if (y < j || (y === j && x < i)) return this.step(x, y, i, j); const k = (j * NX + i) * 4 + (y === j ? 0 : x - i + 2); if (!this.link[k]) this.link[k] = this.clear(mid(i, j), mid(x, y)) ? 1 : 2; return this.link[k] === 1; }
  /** Mark every cell one can walk to from the main gate (2 inside the campus, 1 just outside), a few milliseconds at a time. */
  survey(ms = Infinity) {
    if (this.done) return true; if (!this.seen) { const s = this.free([96, -101]); this.seen = new Uint8Array(NX * NY); this.todo = [s]; this.at = 0; this.seen[s[1] * NX + s[0]] = 2; }
    const t = performance.now(), Q = this.todo; while (this.at < Q.length) {
      if (!(this.at & 7) && performance.now() - t > ms) return false; const [i, j] = Q[this.at++];
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b, k = y * NX + x; if (x < 0 || y < 0 || x >= NX || y >= NY || this.seen[k]) continue; const [e, n] = mid(x, y), v = inPoly(e, n, BOUNDARY) ? 2 : polyDist(e, n, BOUNDARY) < 30 ? 1 : 0; if (!v || this.cost(x, y) > 1e5 || !this.step(i, j, x, y)) continue; this.seen[k] = v; Q.push([x, y]); }
    }
    this.todo = null; return (this.done = true);
  }
  /** Centre of the nearest cell the paths lead to. */
  nearest(e, n, min = 1) { const [i, j] = cellOf([e, n]); let q = null, bd = 1e9; for (let r = 0; r < NY && (r - 1) * C < bd; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b += Math.abs(a) === r || !r ? 1 : 2 * r) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= NX || y >= NY || this.seen[y * NX + x] < min) continue; const p = mid(x, y), d = Math.hypot(p[0] - e, p[1] - n); if (d < bd) { bd = d; q = p; } } return q; }
  /** Where to put somebody down who is above (e, n): right there if one can walk on from it, else at the nearest such place. Returns [e, n, height]. */
  spot(e, n, min) {
    this.survey(); const q = this.nearest(e, n, min); if (!q) return null; const f = this.ground(...q), h = this.ground(e, n);
    if (Math.hypot(q[0] - e, q[1] - n) < 3.2 && h < 1.3 && h > -0.5 && (min < 2 || inPoly(e, n, BOUNDARY))) {
      _p.x = e; _p.y = h + 0.02; _p.z = -n; this.col.capsule(_p, 0.32, 1.74, _o); let ok = Math.hypot(_o.dx, _o.dz) < 0.02 && _o.dy < 0.05;
      if (h > 0.3) for (let k = 0; k < 8 && ok; k++) ok = Math.abs(this.ground(e + Math.cos(k * 0.785) * 0.6, n + Math.sin(k * 0.785) * 0.6) - h) < 0.1; // not on hedges, bollards or bonnets
      if (ok && !this.clear([e, n], q)) { const d = new Vector3(q[0] - e, f - h, n - q[1]), l = d.length() || 1; ok = this.col.ray(new Vector3(e, h + 1.1, -n), d.divideScalar(l), l) === Infinity; }
      if (ok) return [e, n, h];
    }
    return [q[0], q[1], f];
  }
  /** The nearest free cell, preferably one with a clear line to the point itself. */
  free(p) { const [i, j] = cellOf(p); let any = null; for (let r = 0; r < 8; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r && i + a >= 0 && j + b >= 0 && i + a < NX && j + b < NY && (this.done ? this.seen[(j + b) * NX + i + a] : this.cost(i + a, j + b) < 1e5)) { any ||= [i + a, j + b]; if (r < 4 && this.clear(p, mid(i + a, j + b))) return [i + a, j + b]; } return any; }
  find(from, to) {
    const S = this.free(from), T = this.free(to); if (!S || !T) return null; const G = new Float32Array(NX * NY).fill(1e9), P = new Int32Array(NX * NY).fill(-1), done = new Uint8Array(NX * NY), H = [], F = [], s = S[1] * NX + S[0], t = T[1] * NX + T[0];
    const push = (k, f) => { let i = H.length; H.push(k); F.push(f); while (i) { const p = (i - 1) >> 1; if (F[p] <= F[i]) break; [F[p], F[i]] = [F[i], F[p]]; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, pop = () => { const r = H[0], h = H.pop(), f = F.pop(); if (H.length) { H[0] = h; F[0] = f; let i = 0; for (;;) { let a = i * 2 + 1; if (a >= H.length) break; if (a + 1 < H.length && F[a + 1] < F[a]) a++; if (F[i] <= F[a]) break; [F[a], F[i]] = [F[i], F[a]]; [H[a], H[i]] = [H[i], H[a]]; i = a; } } return r; };
    const wall = (x, y) => x > 0 && y > 0 && x < NX - 1 && y < NY - 1 && (this.cost(x + 1, y) > 1e5 || this.cost(x - 1, y) > 1e5 || this.cost(x, y + 1) > 1e5 || this.cost(x, y - 1) > 1e5) ? 0.9 : 0;
    G[s] = 0; push(s, 0); let n = 0; while (H.length && n++ < 90000) {
      const k = pop(); if (done[k]) continue; done[k] = 1; if (k === t) break; const i = k % NX, j = (k - i) / NX;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= NX || y >= NY) continue; const q = y * NX + x; if (done[q]) continue; const c = this.cost(x, y); if (c > 1e5 || (a && b && (this.cost(x, j) > 1e5 || this.cost(i, y) > 1e5))) continue; const g = G[k] + (c + wall(x, y)) * (a && b ? 1.414 : 1); if (g < G[q] && this.step(i, j, x, y)) { G[q] = g; P[q] = k; const dx = Math.abs(x - T[0]), dy = Math.abs(y - T[1]); push(q, g + Math.max(dx, dy) + 0.414 * Math.min(dx, dy)); } }
    }
    if (P[t] < 0 && t !== s) return null; const L = []; for (let k = t; k >= 0; k = P[k]) { const i = k % NX; L.push(mid(i, (k - i) / NX)); if (k === s) break; } L.reverse(); if (L.length > 1 && this.clear(from, L[1])) L.shift(); L.unshift([...from]); if (L.length > 2 && this.clear(L[L.length - 2], to)) L.pop(); L.push([...to]);
    // relax the staircase into gentle curves; wherever a curve would touch something solid, go back to the tested steps
    const Q = L.map((p) => [...p]); for (let r = 0; r < 14; r++) for (let i = 1; i < L.length - 1; i++) { const x = (L[i - 1][0] + L[i + 1][0]) / 2, y = (L[i - 1][1] + L[i + 1][1]) / 2, [a, b] = cellOf([x, y]); if (this.cost(a, b) < 1e5) L[i] = [x, y]; }
    for (let r = 0; r < 40; r++) { let bad = 0; for (let i = 1; i < L.length; i++) if (!this.clear(L[i - 1], L[i])) { for (let k = Math.max(0, i - 1 - r); k <= Math.min(L.length - 1, i + r); k++) if (L[k] !== Q[k]) { L[k] = Q[k]; bad++; } } if (!bad) break; }
    const R = [L[0]]; let acc = 0, turn = []; const add = (p) => { if (turn.length && !this.clear(R[R.length - 1], p)) R.push(...turn); turn = []; R.push(p); };
    for (let i = 1; i < L.length; i++) { const A = L[i - 1], B = L[i], d = Math.hypot(B[0] - A[0], B[1] - A[1]); let u = C - acc; while (u <= d) { add([A[0] + (B[0] - A[0]) * u / d, A[1] + (B[1] - A[1]) * u / d]); u += C; } acc = d - (u - C); turn.push([...B]); } turn.pop(); add([...to]);
    for (const p of R) p[2] = Math.max(0.03, Math.min(1.4, this.col.height(p[0], -p[1], 1.5))); return R;
  }
}
