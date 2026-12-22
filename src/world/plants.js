import * as THREE from 'three';
import { Builder } from '../engine/geo.js';
import { U, NOISE } from '../engine/materials.js';
import { rng, inPoly, polyDist, segDist, samplePath, lerp, TAU } from '../engine/util.js';
import { BOUNDARY, FOOT, ROADS, PAVES, HEDGES, OUTER } from '../data/layout.js';
import { GROUND_FN } from './ground.js';
import { SPECIES, growSpecies, uvOf, nrm } from './flora.js';

const KEEP = [[-32, -21.5, 32, 47], [40, -84, 58, -64], [-34, -76, -21, -57], [2, -77, 28, -48], [3, -210, 22, -186], [-14, -124, 14, -104], [68, -104, 84, -88], [46, -31, 76, -14]]; // open pitches, stage, forecourts
export function scatter(city) {
  const T = [], r = rng(31337), add = (sp, e, n, o = {}) => { T.push({ sp, e, n, h: o.h || 0, s: (o.s || 1) * (0.88 + r() * 0.26), rot: r() * 360, v: Math.floor(r() * SPECIES[sp].v), c: o.c, out: o.out }); };
  const roadD = (x, y, list = ROADS) => { let d = 1e9; for (const o of list) for (let i = 1; i < o.pts.length; i++) d = Math.min(d, segDist(x, y, ...o.pts[i - 1], ...o.pts[i]) - o.w / 2 - (o.side || 0)); return d; };
  const paveD = (x, y) => { let d = 1e9; for (const p of PAVES) { if (p.poly) d = Math.min(d, inPoly(x, y, p.poly) ? -1 : polyDist(x, y, p.poly)); else for (let i = 1; i < p.path.length; i++) d = Math.min(d, segDist(x, y, ...p.path[i - 1], ...p.path[i]) - p.w / 2); } return d; };
  const footD = (x, y) => { let d = 1e9; for (const k in FOOT) d = Math.min(d, inPoly(x, y, FOOT[k]) ? -1 : polyDist(x, y, FOOT[k])); return d; };
  const near = (x, y, m) => T.some((t) => Math.hypot(t.e - x, t.n - y) < m), keep = (x, y) => KEEP.some((k) => x > k[0] && y > k[1] && x < k[2] && y < k[3]);
  const free = (x, y, rb = 3.4, gap = 6) => !keep(x, y) && !near(x, y, gap) && roadD(x, y) > 0.9 && footD(x, y) > rb && paveD(x, y) > 0.7;
  const row = (path, step, sps, o = {}) => { for (const p of samplePath(path, step, o.start ?? step * 0.4)) { const x = p.x + (r() - 0.5) * (o.j ?? 1.2), y = p.y + (r() - 0.5) * (o.j ?? 1.2); if (o.skip && o.skip(x, y)) continue; if (footD(x, y) < (o.fb ?? 2.6) || near(x, y, o.gap ?? 4.2)) continue; if (o.clear !== 0 && roadD(x, y) < 0.35) continue; add(r.pick(sps), x, y, o); } };
  const fill = (poly, n, sps, gap, o = {}) => { const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]); let c = 0; for (let i = 0; i < n * 40 && c < n; i++) { const x = lerp(Math.min(...xs), Math.max(...xs), r()), y = lerp(Math.min(...ys), Math.max(...ys), r()); if (inPoly(x, y, poly) && free(x, y, o.fb ?? 3.6, gap)) { add(r.pick(sps), x, y, o); c++; } } };
  const front = (x) => x > -13 && x < 13;
  // avenue between Gate 1 and the cafeteria: gulmohars on the field side, big shade trees opposite
  row([[60, -92.4], [-30, -92.2]], 8.8, ['gulmohar', 'gulmohar', 'neem'], { skip: front }); row([[40, -110], [86, -109.6]], 8.6, ['pilkhan', 'pilkhan', 'neem']); for (const [e, n, sp, s] of [[-28.6, -108.6, 'pilkhan', 0.95], [-31.4, -114.4, 'neem', 0.9], [30, -110.6, 'neem', 0.9], [-42.4, -92.8, 'pilkhan', 0.8], [-41.6, -84, 'neem', 0.85]]) add(sp, e, n, { s });
  // field edges, and the row of trees that divides the two grounds
  row([[-31.6, -87], [-31.4, 6]], 8.6, ['pilkhan', 'pilkhan', 'neem']); row([[-28, -32.4], [53, -31.6]], 7.2, ['pilkhan'], { s: 0.88, j: 1.8 }); row([[-23, 32], [-11, 46.6], [8, 49.8], [25, 49.4]], 8.4, ['neem', 'gulmohar', 'pilkhan']); row([[-45, -27], [-45, 28]], 8.2, ['neem', 'pilkhan'], { fb: 3 }); row([[-50.5, -24], [-50.5, 26]], 11, ['neem', 'young']);
  row([[80.6, -49.6], [31.4, 36.4]], 8.6, ['gulmohar', 'pilkhan', 'gulmohar', 'neem'], { gap: 5 }); row([[93, -42], [45.4, 41]], 10.5, ['neem', 'pilkhan'], { gap: 6, skip: (x, y) => Math.hypot(x - 80, y + 4) < 9 }); row([[96.6, -88], [97.2, -52]], 9.5, ['pilkhan', 'neem']);
  // east road, south road
  row([[84.4, -114], [82.4, -236]], 9.6, ['neem', 'pilkhan', 'gulmohar'], { skip: (x, y) => Math.abs(y + 162) < 8 }); row([[97, -118], [95.6, -238]], 9.8, ['neem', 'pilkhan'], { clear: 0 }); row([[77, -239.8], [-40, -239.6]], 9.2, ['neem', 'gulmohar', 'pilkhan'], { skip: (x) => Math.abs(x - 1) < 5 || (x > 60 && x < 74) }); row([[56, -256.4], [-28, -256]], 10.5, ['pilkhan', 'neem'], { skip: (x) => Math.abs(x - 27) < 5 || Math.abs(x + 24) < 4 });
  // parking and the open ground behind it
  fill([[26, -135], [42, -114], [82, -114], [82, -156], [26, -157]], 30, ['neem', 'neem', 'young', 'pilkhan'], 7.6, { s: 0.92 }); fill([[8, -168], [82, -168], [82, -238], [26, -238], [26, -184], [8, -184]], 34, ['neem', 'pilkhan', 'young', 'gulmohar'], 9); for (const [e, n] of [[23.4, -190.6], [23.6, -199.6], [14.6, -184.4], [23, -207]]) add('pilkhan', e, n, { s: 0.9 });
  // courtyard planters
  for (const [e, n, sp] of COURT) add(sp, e, n, { h: 0.42, s: 0.84 });
  // girls hostel lawn: frangipani on either side of the diagonal path
  for (const o of [-3.4, 3.4]) row([[24, -254.6 + o * 0.9], [-14, -276 + o], [-33, -290 + o], [-50, -301 + o]], 5.6, ['champa'], { j: 0.6, gap: 3, fb: 2 }); fill([[-32, -254], [18, -256], [8, -300], [-14, -306], [-48, -305], [-56, -296], [-56, -276], [-33, -274]], 22, ['champa', 'champa', 'young'], 5.4, { fb: 3 }); row([[-57, -266], [-57, -299]], 3.4, ['ashoka'], { j: 0.2, gap: 2, fb: 2 }); fill([[26, -258], [60, -258], [62, -300], [66, -334], [0, -334], [12, -300]], 30, ['neem', 'pilkhan', 'gulmohar', 'champa'], 8.5); for (const [e, n] of [[34, -262], [40, -268], [28, -276]]) add('palm', e, n);
  // Block V lawns, median and hostel surroundings
  for (const [e, n, sp] of [[-20, 168, 'palm'], [-27, 188, 'palm'], [-15, 158, 'champa'], [-28, 146, 'gulmohar'], [-30, 160, 'champa'], [-24, 176, 'champa'], [-31, 197, 'champa'], [-18, 180, 'champa'], [-29, 172, 'araucaria'], [-41.4, 219.6, 'sago'], [-39.6, 222.6, 'sago'], [-43.6, 222.8, 'sago']]) add(sp, e, n); row([[-41, 238], [-41, 292]], 9, ['champa', 'young'], { j: 0.2, clear: 0 }); row([[-22, 226], [-27, 300]], 9, ['neem', 'pilkhan'], { skip: (x, y) => y < 224 }); row([[4, 164], [-14, 210]], 9.5, ['neem', 'pilkhan', 'gulmohar']); row([[-32.6, 306], [-37, 326], [-43.8, 334], [-43.6, 360]], 9, ['neem', 'pilkhan']); row([[-54, 334], [-54, 352]], 6, ['champa', 'young'], { fb: 1.6 }); row([[-93, 366], [-50, 367]], 9.5, ['neem', 'pilkhan', 'gulmohar']); fill([[-92, 366], [-48, 366], [-46, 386], [-94, 388]], 9, ['neem', 'young'], 8); row([[-46.6, 142], [-46.6, 146]], 6, ['ashoka'], { gap: 2, fb: 1 });
  // temple garden
  for (const [e, n, sp, s] of [[34, 89.4, 'pilkhan', 0.9], [41.4, 90.2, 'neem', 0.9], [38.6, 53, 'pilkhan', 0.9], [48.4, 48.6, 'neem', 0.95], [56.6, 52.4, 'pilkhan', 0.9], [66.4, 52, 'neem', 0.9], [70, 41, 'pilkhan', 0.95], [59.4, 40, 'gulmohar', 0.9], [57.4, 78.8, 'banana', 1], [59.6, 76.9, 'banana', 0.9], [31.6, 80.4, 'neem', 0.55], [56.1, 69.1, 'clip', 1], [55.8, 75.1, 'clip', 1], [35, 62.2, 'champa', 0.8], [47, 62.6, 'champa', 0.8]]) add(sp, e, n, { s });
  // boys hostel court, Block IV and hall edges
  for (const [e, n, sp] of [[-38, 88, 'neem'], [-60, 88, 'pilkhan'], [-54, 92, 'young'], [-63, 74, 'neem'], [-44, 30, 'gulmohar'], [-22, 100, 'neem'], [-91.4, -40, 'palm'], [-91.4, -52, 'palm'], [-91.4, -64, 'palm'], [-91.4, -76, 'palm'], [-91.6, 4, 'neem'], [-91.8, 16, 'pilkhan'], [-91.6, -14, 'neem']]) add(sp, e, n);
  // araucarias, cloud topiary and clipped balls before Block I; topiary garden inside the gate
  for (const [e, n, sp, s] of [[25.6, -112, 'araucaria', 1], [-24.6, -112, 'araucaria', 0.9], [-7.4, -115.6, 'cloud', 1], [6.6, -115.6, 'cloud', 1], [-12.6, -114.4, 'cloud', 0.9], [11.8, -114.4, 'cloud', 0.9], [-17.4, -112.4, 'ball', 0.9], [16.6, -112.4, 'ball', 0.9], [-5.6, -111.8, 'ball', 0.6], [4.6, -111.8, 'ball', 0.6], [80, -90, 'ball', 1.1], [84, -86, 'cloud', 1.1], [73, -88.6, 'cloud', 1.1], [67.4, -90, 'ball', 1.05], [78.6, -84.6, 'ball', 1.2], [70, -84, 'bloom', 1.3], [64, -89, 'bloom', 1.2], [82, -82, 'bamboo', 1], [76, -80, 'bamboo', 0.95], [69.6, -79.4, 'bamboo', 1], [88.4, -80, 'bamboo', 0.95]]) add(sp, e, n, { s });
  for (const p of samplePath([[-49, 299], [-49, 306]], 2.4)) add('shrub', p.x, p.y); for (const [e, n] of [[84.8, -160.6], [84.9, -165.4], [81.6, -165.4], [66, -250], [-30.6, -106.9], [-9.2, -126], [8.4, -126]]) add('ball', e, n, { s: 0.55 });
  // shelter belt just inside the boundary, then free fill of the green leftovers
  const ring = []; for (let i = 0; i < BOUNDARY.length; i++) { const a = BOUNDARY[i], b = BOUNDARY[(i + 1) % BOUNDARY.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * 3.4, ny = (b[0] - a[0]) / l * 3.4; for (const p of samplePath([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny]], 8.8, 4)) ring.push(p); }
  for (const p of ring) { const x = p.x + (r() - 0.5) * 2, y = p.y + (r() - 0.5) * 2; if (!free(x, y, 2.4, 5.6) || Math.hypot(x - 99, y + 100.8) < 17 || Math.hypot(x - 98.6, y + 247.7) < 13 || Math.hypot(x - 62, y - 74) < 7 || Math.hypot(x + 4.4, y - 217.8) < 11) continue; add(r() < 0.18 ? 'ashoka' : r() < 0.55 ? 'neem' : r() < 0.8 ? 'pilkhan' : 'gulmohar', x, y); }
  fill(BOUNDARY, 70, ['neem', 'pilkhan', 'young', 'gulmohar', 'champa'], 8.5, { fb: 4 });
  const inside = T.length;
  // street trees and gardens outside, coarser and never seen from close by
  const oroad = (x, y) => roadD(x, y, OUTER); const okOut = (x, y, g) => !inPoly(x, y, BOUNDARY) && ![[104, -100.8, 19], [105, -247.6, 15], [8, 217.5, 13], [-98, 302, 9]].some((q) => Math.hypot(x - q[0], y - q[1]) < q[2]) && !near(x, y, g) && polyDist(x, y, BOUNDARY) > 3.2 && oroad(x, y) > 1.4 && city.clear(x, y) && !(city?.placed || []).some((p) => Math.hypot(p[0] - x, p[1] - y) < p[2] + 2);
  for (const o of OUTER.slice(0, 6)) for (const sg of [-1, 1]) for (const p of samplePath(o.pts, 11.5, 3)) { const d = (o.w / 2 + 3.2) * sg, x = p.x - Math.sin(p.ang) * d + (r() - 0.5) * 2, y = p.y + Math.cos(p.ang) * d + (r() - 0.5) * 2; if (Math.abs(x) > 330 || Math.abs(y) > 470 || r() < 0.2 || Math.hypot(x - 104, y + 100.8) < 12 || Math.hypot(x - 104, y + 247.7) < 12) continue; if (okOut(x, y, 6)) add(r.pick(['neem', 'pilkhan', 'gulmohar']), x, y, { out: 1 }); }
  for (let i = 0; i < 6000 && T.length - inside < 700; i++) { const x = -240 + r() * 490, y = -530 + r() * 1060; if (polyDist(x, y, BOUNDARY) < 130 && okOut(x, y, 8)) add(r.pick(['neem', 'pilkhan', 'neem', 'gulmohar']), x, y, { out: 1, s: 0.95 }); }
  return T;
}
export const COURT = [[-33.6, -143.4, 'pilkhan'], [-41.4, -150.4, 'neem'], [-48, -158.6, 'pilkhan'], [-25.4, -154, 'neem'], [-39.4, -165.6, 'pilkhan'], [-50.6, -172, 'neem'], [-27, -163, 'pilkhan'], [-49.4, -146.6, 'neem'], [-33.6, -155.4, 'neem'], [-24, -145, 'young']];

/** All plants in one LOD manager: three meshes per species variant, refilled as the viewer moves. */
export class Forest {
  constructor(M, list) {
    this.group = new THREE.Group(); this.group.name = 'forest'; const names = [...new Set(list.map((t) => t.sp))], geo = growSpecies(names), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), r = rng(5); this.sets = new Map(); this.list = [];
    for (const t of list) {
      const key = t.sp + t.v; if (!this.sets.has(key)) this.sets.set(key, { geo: geo[t.sp][t.v], n: 0, sp: t.sp }); this.sets.get(key).n++;
      const p = new THREE.Vector3(t.e, t.h, -t.n), s = t.s, small = ['ball', 'cloud', 'shrub', 'bloom', 'potA', 'potB', 'sago', 'champa', 'banana'].includes(t.sp), k = 0.88 + r() * 0.24; this.list.push({ p, key, R: SPECIES[t.sp].R * s, m: m4.compose(p, q.setFromAxisAngle(up, t.rot * Math.PI / 180), new THREE.Vector3(s, s * (0.94 + r() * 0.14), s)).clone().elements.slice(), far: small ? (t.sp.startsWith('pot') ? 70 : 190) : 900, near: small ? 0.62 : 1, c: [k * (0.95 + r() * 0.12), k, k * (0.9 + r() * 0.12)] });
    }
    for (const s of this.sets.values()) s.mesh = s.geo.map((g, l) => { const m = new THREE.InstancedMesh(g, M.leaf, s.n); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(s.n * 3), 3); m.frustumCulled = false; m.count = 0; m.castShadow = true; m.receiveShadow = l < 2; this.group.add(m);
      m.onBeforeShadow = (r0, s0, c0, cam) => { m._n = m.count; const near = cam.right < 75; m.count = l === 2 ? (near ? 0 : m._cast) : l === 1 ? m._n : near || this.lowSun ? m._n : 0; }; m.onAfterShadow = () => { m.count = m._n; }; return m; });
    for (const t of this.list) t.set = this.sets.get(t.key); this.k = 1; this.stats = [0, 0, 0]; this.last = new THREE.Vector3(1e9, 0, 0); this.ld = new THREE.Vector3(); this.sp = new THREE.Sphere();
  }
  update(eye, dir, frustum, force) {
    if (!force && eye.distanceToSquared(this.last) < 6 && dir.dot(this.ld) > 0.993) return; this.last.copy(eye); this.ld.copy(dir); const k = this.k, sp = this.sp; this.stats = [0, 0, 0];
    for (const s of this.sets.values()) { s.c = [0, 0, 0]; s.f = []; }
    for (const t of this.list) { const d = Math.hypot(t.p.x - eye.x, t.p.z - eye.z, (eye.y - t.p.y - 4) * 0.8); if (d > t.far * Math.min(1, 0.5 + k * 0.5)) continue; sp.center.set(t.p.x, t.p.y + t.R * 0.8, t.p.z); sp.radius = t.R * 1.35 + (d < 75 ? 13 : 2); if (!frustum.intersectsSphere(sp)) continue; const l = d < 25 * k * t.near ? 0 : d < 72 * k * t.near ? 1 : 2; if (l === 2 && d > 185) { t.set.f.push(t); continue; } const n = t.set.c[l]++, m = t.set.mesh[l]; m.instanceMatrix.array.set(t.m, n * 16); m.instanceColor.array.set(t.c, n * 3); this.stats[l]++; }
    for (const s of this.sets.values()) { const m = s.mesh[2]; m._cast = s.c[2]; for (const t of s.f) { const n = s.c[2]++; m.instanceMatrix.array.set(t.m, n * 16); m.instanceColor.array.set(t.c, n * 3); this.stats[2]++; } }
    for (const s of this.sets.values()) s.mesh.forEach((m, l) => { const n = s.c[l]; m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true; m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, n * 3); m.instanceColor.needsUpdate = true; } });
  }
}

/** Clipped hedges: a slightly irregular solid core under a dense coat of leaf cards, split into cells so distant fuzz can be dropped. */
export function buildHedges(M, extra = []) {
  const b = new Builder('hedges'), r = rng(909), cells = new Map(); const [u0, v0, u1, v1] = uvOf('hedge');
  const card = (p, n, s, k) => {
    const key = Math.floor(p[0] / 26) + ',' + Math.floor(p[2] / 26); let c = cells.get(key); if (!c) cells.set(key, c = { P: [], N: [], UV: [], C: [], W: [], I: [] });
    const z = nrm([n[0] + (r() - 0.5) * 0.8, n[1] + (r() - 0.5) * 0.8, n[2] + (r() - 0.5) * 0.8]), x0 = nrm([z[2], 0.001, -z[0]]), y0 = [z[1] * x0[2] - z[2] * x0[1], z[2] * x0[0] - z[0] * x0[2], z[0] * x0[1] - z[1] * x0[0]], a0 = r() * TAU, cs = Math.cos(a0), sn = Math.sin(a0), st = c.P.length / 3, w = 0.1 + r() * 0.8, N = nrm([n[0] * 0.7, n[1] * 0.7 + 0.45, n[2] * 0.7]);
    for (const [a, q, u, v] of [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) { const A = (a * cs - q * sn) * s / 2, B = (a * sn + q * cs) * s / 2; c.P.push(p[0] + x0[0] * A + y0[0] * B, p[1] + x0[1] * A + y0[1] * B, p[2] + x0[2] * A + y0[2] * B); c.N.push(...N); c.UV.push(u, v); c.C.push(k, k, k); c.W.push(0, w); } c.I.push(st, st + 1, st + 2, st, st + 2, st + 3);
  };
  for (const [path, w, h] of [...HEDGES, ...extra]) for (let i = 1; i < path.length; i++) {
    const L = b.wall(path[i - 1], path[i]), n = Math.max(1, Math.round(L / 0.75)), prof = [[-w / 2, 0], [-w / 2 * 1.02, h * 0.8], [-w * 0.36, h], [w * 0.36, h], [w / 2 * 1.02, h * 0.8], [w / 2, 0]], ringAt = (j) => { const x = j === 0 ? -w * 0.2 : j === n ? L + w * 0.2 : L * j / n; return prof.map(([z, y]) => [x, y * 0.95 * (1 + (r() - 0.5) * 0.1), z * 0.9 * (1 + (r() - 0.5) * 0.12) * (j === 0 || j === n ? 0.84 : 1)]); }; let A = ringAt(0); const cap = (R, s) => { for (let q = 1; q < R.length - 1; q++) s > 0 ? b.tri('hedge', R[0], R[q + 1], R[q], '#cdd2bc') : b.tri('hedge', R[0], R[q], R[q + 1], '#cdd2bc'); }; cap(A, 1);
    for (let j = 1; j <= n; j++) { const B = ringAt(j); for (let q = 0; q < 5; q++) b.quad('hedge', A[q + 1], B[q + 1], B[q], A[q], q === 2 ? '#eef2dc' : '#c6ccb6'); A = B; } cap(A, -1); b.cbox(0, 0, -w / 2, L, h + 0.25, w / 2);
    const per = w + h * 2, cards = Math.round((L + w) * per * 24), O = b.world(0, 0, 0); for (let j = 0; j < cards; j++) { const x = -w * 0.2 + r() * (L + w * 0.4), t = r() * per; let z, y, n3; if (t < h) { z = w / 2; y = t; n3 = [0, 0.15, 1]; } else if (t < h + w) { z = (t - h) - w / 2; y = h; n3 = [0, 1, 0]; } else { z = -w / 2; y = t - h - w; n3 = [0, 0.15, -1]; } if (y < 0.07) continue; if (x < 0) n3[0] = -0.8; else if (x > L) n3[0] = 0.8; const p = b.world(x, y, z), q = b.world(...n3).sub(O), k = (0.36 + 0.26 * y / h) * (0.86 + r() * 0.3); card([p.x, p.y, p.z], [q.x, q.y, q.z], 0.23 + r() * 0.13, k); } b.pop();
  }
  const g = b.build(M), fuzz = []; for (const c of cells.values()) { const geo = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', c.P, 3], ['normal', c.N, 3], ['uv', c.UV, 2], ['color', c.C, 3], ['aW', c.W, 2]]) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), s)); geo.setIndex(new THREE.BufferAttribute(new Uint32Array(c.I), 1)); geo.computeBoundingSphere(); const m = new THREE.Mesh(geo, M.leaf); m.castShadow = false; m.receiveShadow = true; m.name = 'hedgeleaves'; g.add(m); fuzz.push(m); }
  return { group: g, collider: b, update(eye, far = 60) { for (const m of fuzz) { const s = m.geometry.boundingSphere; m.visible = Math.hypot(s.center.x - eye.x, s.center.z - eye.z) - s.radius < far; } } };
}

/** Grass blades that follow the viewer; density, soil and colour come from the lawn mask. */
export class Grass {
  constructor(T, n = 26000, size = 46, tall = 1) { this.T = T; this.tall = { value: tall }; this.build(n, size); }
  build(n, size) {
    if (this.mesh) { this.mesh.geometry.dispose(); this.mesh.parent?.remove(this.mesh); } const old = this.mesh?.parent, r = rng(77), g = new THREE.InstancedBufferGeometry(), P = [], I = [], B = 4;
    for (let b = 0; b < B; b++) { const a = b / B * TAU + r(), d = 0.03 + r() * 0.05, x = Math.cos(a) * d, z = Math.sin(a) * d, w = 0.0085 + r() * 0.004, f = a + 1.2 + r(), H = 0.7 + r() * 0.5, dx = Math.cos(f) * w, dz = Math.sin(f) * w, s = P.length / 4; P.push(x - dx, 0, z - dz, 0, x + dx, 0, z + dz, 0, x - dx * 0.8, H * 0.55, z - dz * 0.8, 0.3, x + dx * 0.8, H * 0.55, z + dz * 0.8, 0.3, x, H, z, 1); I.push(s, s + 1, s + 3, s, s + 3, s + 2, s + 2, s + 3, s + 4); }
    const ib = new THREE.InterleavedBuffer(new Float32Array(P), 4); g.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0)); g.setAttribute('aT', new THREE.InterleavedBufferAttribute(ib, 1, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(P.length / 4 * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(I);
    const o = new Float32Array(n * 4), m = Math.ceil(Math.sqrt(n)); for (let i = 0; i < n; i++) { o[i * 4] = ((i % m) + r()) / m * size; o[i * 4 + 1] = (Math.floor(i / m) + r()) / m * size; o[i * 4 + 2] = r() * TAU; o[i * 4 + 3] = r(); } g.setAttribute('iO', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = n;
    if (!this.mat) {
      const mt = this.mat = new THREE.MeshStandardMaterial({ map: this.T.grass, roughness: 0.85, side: THREE.DoubleSide, envMapIntensity: 0.9 }); this.uS = { value: size };
      mt.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, { tDirt: { value: this.T.dirt }, tMask: U.mask, uRect: U.maskRect, uT: U.time, uW: U.wind, uE: U.eye, uS: this.uS, uTall: this.tall });
        s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
          attribute vec4 iO; attribute float aT; uniform sampler2D map,tDirt,tMask; uniform vec4 uRect; uniform float uT,uW,uS,uTall; uniform vec3 uE; centroid varying vec3 vG;\n${NOISE}\n${GROUND_FN}`)
          .replace('#include <begin_vertex>', `vec2 w=uE.xz+mod(iO.xy-uE.xz+uS*.5,uS)-uS*.5; vec2 en=vec2(w.x,-w.y); vec4 k=texture2D(tMask,(en-uRect.xy)/uRect.zw);
            float dist=length(w-uE.xz), n1=fb(en*.42), big=vn(en*.12+3.); float soil=smoothstep(.34,.62,k.r+(n1-.5)*.62);
            float g=k.g*(1.-soil*.94), on=step(iO.w*.92+.02,g)*step(.1,k.g); float ht=(.035+.05*iO.w)*uTall*mix(.7,1.5,big)*mix(.75,1.3,k.g)*on*(1.-smoothstep(uS*.32,uS*.49,dist));
            float cs=cos(iO.z),sn=sin(iO.z), wide=1.+dist*.09; vec3 p=position; p.xz*=mix(1.,wide,.6); p.xz=mat2(cs,sn,-sn,cs)*p.xz; float bend=aT*aT; vec2 wd=vec2(.9,.42)*(sin(uT*1.6+w.x*.45+w.y*.3)*.5+.5+sin(uT*4.+w.x*2.1)*.14)*uW; vec3 transformed=vec3(w.x+p.x,.012+p.y*ht,w.y+p.z); transformed.xz+=(wd*.35+vec2(cs,sn)*.32)*bend*ht;
            if(on<.5) transformed=vec3(0.,-50.,0.); vG=groundCol(en)*mix(.86,1.42,aT)*(.88+.26*iO.w);`)
          .replace('#include <uv_vertex>', '#include <uv_vertex>');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\ncentroid varying vec3 vG;').replace('#include <map_fragment>', 'diffuseColor.rgb=vG;').replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a=0.;');
      };
      mt.customProgramCacheKey = () => 'grass4';
    }
    this.uS.value = size; const mesh = this.mesh = new THREE.Mesh(g, this.mat); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.castShadow = false; mesh.name = 'grass'; if (old) old.add(mesh); return mesh;
  }
}
