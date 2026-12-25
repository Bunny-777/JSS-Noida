import * as THREE from 'three';
import { U } from '../engine/materials.js';
import { Crew, IX, WHO, DENIM, KURTI } from './crew.js';
import { rng, samplePath, pathLen, lerp, clamp, TAU } from '../engine/util.js';
import { BENCHES } from '../data/layout.js';

// Colours are multiplied with the light grey cloth of the textures, so they are given a little brighter than they look.
const TONE = [[1.16, 1.16, 1.15], [1.05, 1.03, 1], [0.96, 0.93, 0.9], [0.86, 0.82, 0.78], [1.1, 1.06, 1.02], [1, 0.98, 0.95]], BLUE = ['#5f8fc4', '#6b9ace', '#5584ba', '#7aa5d4'], CAS = ['#e9e6df', '#2d2f36', '#8c2f33', '#2e5d4a', '#c9a23c', '#5a4a72', '#d8d2c6', '#33507c', '#a85a3c', '#6d7278', '#b8566a', '#4d8a8f'], JEAN = ['#ffffff', '#c9d2dd', '#8a93a0', '#59606c', '#3f434c'], PANT = ['#1d2330', '#22242a', '#2f3b52', '#3a3d42', '#4a4238', '#1b1d22', '#8a7a62'], KUR = ['#b23a52', '#2f6f7a', '#d9962e', '#7a4490', '#3c7a4e', '#e6dfd0', '#b84f3e', '#3a5aa8', '#d9778f'], BAG = ['#2a2c31', '#273a5a', '#6a2a30', '#30543f', '#5a5d64', '#7a4a2a'];
const col = new THREE.Color(), hex = (h, k = 1.6) => { col.set(h); return [col.r * k, col.g * k, col.b * k]; }, BOYS = ['m0', 'm1', 'm2', 'm3', 'm4'], GIRLS = ['f0', 'f1', 'f2', 'f3'];

// Walking routes in map metres: [path, walkers, run?]
export const ROUTES = [
  [[[84, -96.6], [40, -96.8], [6, -96.9], [-30, -97]], 9], [[[84, -107.4], [40, -107.6], [8, -107.7], [-0.5, -107.6], [-0.5, -119]], 8], [[[-0.5, -119], [-0.5, -107.8], [-30, -107.7], [-35.4, -108], [-35.4, -124], [-39.5, -133], [-46, -141], [-56, -157]], 7],
  [[[1.2, -181], [1.2, -210], [1.2, -240]], 6], [[[37, -108], [37, -124], [18, -144], [17, -156], [11, -163], [1.2, -168], [1.2, -190]], 6], [[[-58, -160], [-60, -168], [-70, -178], [-87, -180]], 3], [[[-20, -146], [-17.5, -157], [-10, -163.6], [0, -167], [1.2, -181]], 5], [[[-22, -146], [-32, -152], [-44, -156], [-50, -168]], 4],
  [[[97.6, -240], [96.4, -180], [97.2, -112]], 4], [[[85, -112], [83.8, -160], [83, -238]], 4], [[[82, -242], [30, -242.2], [2, -242.4]], 5], [[[30.5, -250.8], [-14, -276], [-33, -290], [-52, -303]], 4], [[[-24, -250.8], [-24, -288]], 2], [[[-2, -242.6], [-50, -242.4], [-88, -242]], 3],
  [[[-36, -90], [-36.4, -40], [-36.4, 6], [-34, 20], [-22, 41], [-10, 49.4]], 6], [[[-42.4, -88], [-42.6, -20], [-42.2, 8], [-41, 24]], 4], [[[-41, 37.6], [-30, 40], [-20, 53], [-17.6, 68]], 3], [[[-52, -94], [-66, -93.6], [-80, -94]], 5], [[[88.4, -58], [82, -47], [56, -3], [34, 34], [25, 50]], 5], [[[33, 62], [55, 63.4], [59, 71], [54, 81.6], [33, 80.6]], 2],
  [[[13, 142], [3, 148], [-7, 163], [-12, 176], [-22, 203]], 4], [[[-44.4, 149], [-44.2, 181]], 3], [[[-54, 200], [-53, 214], [-53, 236]], 3], [[[-50, 242], [-50, 270], [-50.2, 296]], 5], [[[-41, 236], [-40.9, 296]], 2], [[[-46, 300], [-70, 302.6], [-90, 302.4]], 2], [[[-46, 330], [-49, 350], [-60, 361], [-88, 361]], 2], [[[20, 116], [24, 88], [27.6, 60], [31, 52]], 4],
  [[[-20, -80], [10, -84], [40, -78], [66, -80], [72, -72]], 3, 1.7],
];

export const pace = (p, w = 1) => { const a = p.gc ? 5.87 / p.gc.stride : 4.5; return w > 1 ? lerp(a, 2.8, Math.min(1, w - 1)) : a; };
const SIT = new Set([1, 6, 7, 23]), D0 = (x, y, e) => Math.hypot(x - e.x, y + e.z);
export class People {
  constructor(X = null, count = 1) {
    this.group = new THREE.Group(); this.group.name = 'people'; this.r = rng(1998); this.a = []; this.groups = []; const r = this.r; this.crew = new Crew(); this.group.add(this.crew.group);
    for (const [pts, n, sp] of ROUTES) { const L = pathLen(pts), S = samplePath(pts, 0.8, 0); for (let i = 0; i < n; i++) this.add({ S, L, s: r() * L, dir: r() < 0.5 ? -1 : 1, v: sp ? 2.9 + r() * 0.9 : 1.05 + r() * 0.42, off: (r() - 0.5) * 1.3, run: sp ? 1 : 0, solo: sp }); }
    // pairs walk together
    for (let i = 1; i < this.a.length; i++) { const p = this.a[i - 1], q = this.a[i]; if (p.S && p.S === q.S && !p.pair && !q.solo && r() < 0.4) { q.pair = p; q.s = p.s; q.dir = p.dir; q.v = p.v; p.off = -0.38; q.off = 0.38; p.mate = q; q.mate = p; this.groups.push({ p: [p, q], tag: 'any' }); } }
    for (const [e, n, d] of BENCHES) { const k = r(); if (k < 0.42) this.add({ x: e, y: n, deg: d, pose: 1, h: 0.0, lat: r() < 0.5 ? 0.3 : -0.3 }); if (k < 0.2) this.add({ x: e, y: n, deg: d, pose: 1, lat: k < 0.1 ? 0 : 0.62 }); }
    const ring = (e, n, m, R = 0.8, o = {}) => { const a0 = r() * TAU, g = { p: [], tag: o.tag || 'any' }; this.groups.push(g); for (let i = 0; i < m; i++) { const a = a0 + i / m * TAU; g.p.push(this.add({ x: e + Math.cos(a) * R, y: n + Math.sin(a) * R, deg: a * 180 / Math.PI + 180 + (r() - 0.5) * 24, pose: r() < 0.35 ? 3 : r() < 0.2 ? 5 : r() < 0.2 ? 9 : 0, ...o, girl: o.sex ? !!o.sex[i] : undefined })); } };
    const seniors = new Set(['-14', '-33', '9.4', '-49.8']); for (const [e, n, m] of [[6, -115.2, 3], [-14, -119, 3], [-33, -146, 4], [-43.6, -161, 3], [9.4, -160, 3], [-3.6, -186, 3], [4.4, -214, 2], [-54.6, -92.6, 4], [-73, -92.4, 3], [70, -250, 3], [79, -255.4, 2], [-49.8, 200, 3], [-51, 258, 4], [-51, 283, 3], [-46.8, 32, 3], [40, -118, 2], [-55.6, 12, 3], [58, 64.2, 2], [-20, -88.4, 3], [24, -99, 2], [-26, 45.5, 3], [-52, 330, 2]]) ring(e, n, m, 0.8, { tag: seniors.has(String(e)) && m > 2 ? 'senior' : e > 65 && n < -245 ? 'food' : e < -40 && n > 0 && n < 40 ? 'boys' : n > 325 ? 'girls' : 'any', ...(e === -46.8 || e === -55.6 ? { sex: [0, 0, 0] } : n > 325 ? { sex: [1, 1] } : seniors.has(String(e)) && m > 2 ? { sex: [0, 0, 1, 1] } : {}) });
    for (const g of this.groups) for (const p of g.p) p.rank *= 0.4; // friends are shown together or not at all
    for (const [e, n, d, p] of [[53.3, 71.3, 184, 4], [57.4, 70.5, 172, 4], [57.7, 74.1, 190, 4], [2.6, -122.6, 90, 2], [-39, -109, 90, 2], [30.4, -200, 0, 2], [64, -108, 100, 2], [12, -245.6, 90, 0]]) this.add({ x: e, y: n, deg: d, pose: p });
    for (const [e, n, d] of [[93.4, -95.6, 20], [93.8, -106.4, 0], [95.2, -243, 10], [0.6, 220.6, 0]]) this.add({ x: e, y: n, deg: d, pose: 0, guard: 1 });
    for (const [e, n, d] of X?.libSeats || []) this.add({ x: e, y: n, deg: d, pose: 1, h: -40, zone: 1 }); for (const [e, n, d] of X?.libStaff || []) this.add({ x: e, y: n, deg: d, pose: 0, h: -40, zone: 1 });
    const team = (n, o, shirts, legs) => Array.from({ length: n }, (_, i) => Object.assign(this.add({ x: 0, y: 0, deg: 0, pose: 0, ctl: 1, run: 1, h: 0.03, w: 0 }), { rank: 0, S1: hex(shirts[i % shirts.length]), T1: hex(legs[i % legs.length]), ...o }));
    this.eleven = [...team(5, {}, ['#1f56b8'], ['#16181d', '#1c2440']), ...team(5, {}, ['#f0c419'], ['#16181d', '#23262c'])]; this.eleven[0].S1 = hex('#d9572c'); this.eleven[5].S1 = hex('#3fae5a'); this.hoops = team(4, {}, ['#b5362e', '#e8e6df', '#22262e', '#2f7d8c'], ['#1b1d22', '#2f3b52']);
    this.me = this.add({ x: 0, y: 0, deg: 0, pose: 0, me: 1, who: 'm4', bag: 1 }); Object.assign(this.me, { hs: 1, rank: 0, S1: hex('#c0604b'), T1: hex('#59606c', 1), K1: [1, 1, 1], B1: hex('#0d5b44') }); this.self = null; this.inside = false;
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); this.up = new THREE.Vector3(0, 1, 0); this.sp = new THREE.Sphere(); this.k = count; this.range = 150; this.lod = 8;
  }
  /** One more person. `who` picks the body, otherwise chance does. */
  add(o) {
    const r = this.r, girl = o.girl ?? (r() < 0.42), staff = r() < 0.06 && !o.run, id = o.who || (o.guard ? 'guard' : o.run ? (o.ctl || !girl ? 'sm' : 'sf') : staff ? (girl ? 'maam' : 'sir') : r.pick(girl ? GIRLS : BOYS)), denim = DENIM.has(id), kur = KURTI.has(id), old = staff || o.guard;
    this.a.push(Object.assign(o, { t: IX[id], old: staff, vo: /^(f|maam|sf)/.test(id) ? 'f' : 'm', ph: r() * 9, seed: r(), rank: o.keep || o.guard ? 0 : r(), hs: 0.955 + r() * 0.09, S1: hex(o.guard ? '#6f8fc0' : kur ? r.pick(KUR) : old ? r.pick(['#dfe6ee', '#a9c0d8', '#e8dcc8', '#b7c4b0']) : r() < 0.4 ? r.pick(BLUE) : r.pick(CAS)), T1: o.guard ? hex('#4a5468', 1) : denim ? hex(r.pick(old ? JEAN.slice(3) : JEAN), 1) : hex(kur ? r.pick(['#e8e2d6', '#23252b', '#c9bda8', '#a8323e', '#e0b04a']) : r.pick(PANT)), K1: r.pick(TONE), B1: hex(r.pick(BAG)), walk: 0, bag: o.bag ?? (!old && !o.run && (o.S ? r() < 0.72 : r() < 0.4) ? 1 : 0), hold: o.S && r() < 0.16 ? 'strap' : '' })); return o;
  }
  /** Where a walker is: route position s, moved sideways by the walker's own offsets. Returns [east, north, heading, height]. */
  at(p) { const S = p.S, f = clamp(p.s / 0.8, 0, S.length - 1.001), i = Math.floor(f), t = f - i, j = Math.min(S.length - 1, i + 1), a = S[i], b = S[j], O = p.O, o = O ? lerp(O[i], O[j], t) : p.off, sn = Math.sin(a.ang), cs = Math.cos(a.ang); return [lerp(a.x, b.x, t) - sn * o, lerp(a.y, b.y, t) + cs * o, a.ang + (O ? Math.atan((O[j] - O[i]) / 0.8) : 0), p.G ? lerp(p.G[i], p.G[j], t) : 0.1]; }
  /** Radians of stride per metre, so that feet stay where they are put down. */
  pace(p, w) { return pace(p, w); }
  update(dt, eye, fr, player) {
    const C = this.crew, R = this.range, T = U.time.value; if (!C.ch.length) return; C.begin(); this.fn = (this.fn || 0) + 1; this.near = null; const close = this.close = []; let nd = 9; if (this.todo?.length) this.lead(this.todo.pop());
    for (const p of this.a) {
      if (p.off_ || p.rank > this.k || (!p.me && !!p.zone !== this.inside)) continue;
      if (p.rag) { // falling, lying or getting up: see play/ragdoll.js
        const r = p.rag.root, D = Math.hypot(r.x - eye.x, r.z - eye.z); p.wx = r.x; p.wy = -r.z; p.D = D; if (D > R) continue; this.sp.center.copy(r); this.sp.radius = 2.5; if (!fr.intersectsSphere(this.sp)) continue; p.fn = this.fn; p.rag.base.set(r.x, 0, r.z); this.m.compose(this.v.set(r.x, 0, r.z), this.q.identity(), this.s.setScalar(p.hs)); C.put(p, this.m, D < this.lod ? 0 : D < this.lod * 3.4 ? 1 : 2, 0, 0, T, dt); continue;
      }
      let x = p.x, y = p.y, deg = p.deg, w = 0, k = p.pose || 0;
      if (p.me) { const s = this.self; if (!s) continue; x = s.e; y = s.n; deg = s.deg; p.h = s.h; k = p.pose = s.pose; p.at = s.at ?? 9; p.lift = s.lift || 0; p.t = s.pose === 1 ? 1 : 0; w = s.w; p.ph += s.v * dt * this.pace(p, s.w); }
      else if (p.S) {
        const [px, py, ang, gy] = this.at(p), d = p.dir, h = ang + (d < 0 ? Math.PI : 0); x = px; y = py; p.gy = gy; let go = p.stay || p.mate?.stay ? 0 : 1;
        if (player) { const dx = player.x - x, dy = -player.z - y, dd = Math.hypot(dx, dy), ah = dx * Math.cos(h) + dy * Math.sin(h); if (dd < 1.5 && ah > 0.1 && Math.abs(player.y) < 3) go = 0; }
        p.go = lerp(p.go ?? 1, go, Math.min(1, dt * 6)); w = p.go * (1 + p.run * 0.9); if (p.pair) { p.s = p.pair.s; p.dir = p.pair.dir; } else { p.s += p.v * d * p.go * dt; if (p.s < 0.2 || p.s > p.L - 0.4) { p.dir = p.s < 0.2 ? 1 : -1; p.s = clamp(p.s, 0.2, p.L - 0.4); } }
        p.ph += p.v * p.go * dt * this.pace(p, w); let dh = (p.stay && player ? Math.atan2(-player.z - y, player.x - x) : h) - (p.hd ?? h); dh = Math.atan2(Math.sin(dh), Math.cos(dh)); p.hd = (p.hd ?? h) + dh * Math.min(1, dt * 5); deg = p.hd * 180 / Math.PI;
      } else if (p.ctl) w = p.w; else if (p.stay && player && p.lat === undefined && !p.seat) { const a = Math.atan2(-player.z - y, player.x - x) - deg * Math.PI / 180, q = Math.atan2(Math.sin(a), Math.cos(a)); p.deg0 ??= p.deg; if (Math.abs(q) > 0.25) { p.deg += q * 57.3 * Math.min(1, dt * 4); deg = p.deg; p.ph += dt * 5; w = Math.min(0.35, Math.abs(q)); } } else if (p.lat !== undefined) { const a = p.deg * Math.PI / 180; x = p.x - Math.sin(a) * p.lat - Math.cos(a) * 0.02; y = p.y + Math.cos(a) * p.lat; }
      if (p.sh) { // away from where they belong (knocked over, or after somebody): walk back, or on to `goal`
        const g = p.goal, bx = g ? g[0] : x, by = g ? g[1] : y, dx = bx - x - p.sh[0], dy = by - y - p.sh[1], d = Math.hypot(dx, dy), v = p.wait > 0 ? 0 : Math.min(g ? 2.6 : 1.45, d * 2.5), m = v * dt; p.wait -= dt; if (d > 1e-3) { p.sh[0] += dx / d * Math.min(m, d); p.sh[1] += dy / d * Math.min(m, d); } const to = v > 0.15 && d > 0.12 ? Math.atan2(dy, dx) : p.face_ ?? (g ? Math.atan2(dy, dx) : deg * Math.PI / 180); let q = to - p.sh[2]; q = Math.atan2(Math.sin(q), Math.cos(q)); p.sh[2] += q * Math.min(1, dt * 7);
        x += p.sh[0]; y += p.sh[1]; deg = p.sh[2] * 57.2958; w = v < 0.15 ? 0 : v > 1.8 ? 1 + (v - 1.8) * 0.8 : Math.min(1, v / 1.2); p.ph += v * dt * pace(p, w); if ((p.st = (p.st || 0) - dt) < 0 && D0(x, y, eye) < 40) { p.st = 0.2; p.sg = this.col ? clamp(this.col.height(x, -y, (p.sy ?? 0) + 0.9), 0, 60) : 0; } p.sy = lerp(p.sy ?? p.sg ?? 0, p.sg ?? 0, Math.min(1, dt * 9)); k = p.act_ ?? 0; if (!g && d < 0.06 && Math.abs(q) < 0.15) { p.sh = null; p.act_ = undefined; }
      } if (p.tmp && !p.sh && w < 0.3 && !SIT.has(k)) k = p.tmp;
      const G = p.sh ? p.sy : p.S ? p.gy ?? 0.1 : p.h || 0;
      const D = Math.hypot(x - eye.x, -y - eye.z); if (D > R) continue; this.sp.center.set(x, G + 0.9, -y); this.sp.radius = 1.2 + (D < 40 ? 4 : 0); if (!fr.intersectsSphere(this.sp)) continue;
      const l = D < this.lod ? 0 : D < this.lod * 3.4 ? 1 : 2; this.m.compose(this.v.set(x, G, -y), this.q.setFromAxisAngle(this.up, deg * Math.PI / 180), this.s.setScalar(p.hs)); p.wx = x; p.wy = y; p.wd = deg; p.D = D; p.fn = this.fn;
      if (player && !p.me && p.turn !== 0 && D < 5 && !p.ctl) { const a = Math.atan2(-player.z - y, player.x - x) - deg * Math.PI / 180, q = Math.atan2(Math.sin(a), Math.cos(a)); p.look = Math.abs(q) < 1.7 && (p.hail > 0 || D < 2.6) ? q : p.eyeing ?? null; } else p.look = p.eyeing ?? null; if (p.hail > 0) p.hail -= dt;
      C.put(p, this.m, l, w, k, T, dt); if (l === 0 || p.mouth) { const [jx, jy, jz] = C.joint('head'), c = Math.cos(deg * Math.PI / 180), sn = Math.sin(deg * Math.PI / 180); p.hx_ = x + (jx * c + jz * sn) * p.hs; p.hy_ = G + (jy + 0.12) * p.hs; p.hn_ = y - (-jx * sn + jz * c) * p.hs; } if (D < 3 && !p.me) close.push(p); if (D < nd && !p.me) { nd = D; this.near = p; }
    }
    C.end();
  }
  /** Once collision data exists: move anyone standing inside something, and queue the walking routes for lead(). */
  settle(col, floor, cars) {
    const o = {}, v = new THREE.Vector3(), hit = this.hit = (x, y, r, g = 0.1) => { v.set(x, g + Math.max(0.5, r + 0.12), -y); col.capsule(v, r, 1.1, o); return o.wall > 0.02 || o.dy > 0.02 || !!cars?.at(x, y, r); };
    for (const p of this.a) {
      if (p.zone || p.me || p.ctl || p.S || p.pose === 1 || !hit(p.x, p.y, 0.26, floor(p.x, p.y))) continue;
      search: for (let r = 0.25; r < 2.6; r += 0.25) for (let k = 0; k < 12; k++) { const x = p.x + Math.cos(k * TAU / 12) * r, y = p.y + Math.sin(k * TAU / 12) * r; if (!hit(x, y, 0.3, floor(x, y)) && !this.a.some((q) => q !== p && !q.S && Math.hypot(q.x - x, q.y - y) < 0.5)) { p.x = x; p.y = y; break search; } }
    }
    this.col = col; this.todo = [...new Set(this.a.filter((p) => p.S).map((p) => p.S))];
  }
  /** Give everyone on route S a line of their own that goes round trees, posts and hedges. One route per frame, so loading isn't held up. */
  lead(S) {
    const W = 6, K = 2 * W + 1, D = 0.3, n = S.length, B = new Uint8Array(n * K);
    S.forEach((a, i) => { const sn = Math.sin(a.ang), cs = Math.cos(a.ang); if (this.hit(a.x, a.y, W * D + 0.42)) for (let k = 0; k < K; k++) { const f = (k - W) * D; if (this.hit(a.x - sn * f, a.y + cs * f, 0.42)) B[i * K + k] = 1; } });
    for (const p of this.a) if (p.S === S) { // cheapest line: near one's own side, changing sides gently, never through anything solid
      let C = new Float32Array(K); const F = new Int8Array(n * K), O = new Float32Array(n); for (let i = 0; i < n; i++) { const N = new Float32Array(K); for (let k = 0; k < K; k++) { let b = 1e9, w = 0; if (!i) b = 0; else for (let q = -1; q <= 1; q++) if (k + q >= 0 && k + q < K && C[k + q] + Math.abs(q) * 0.35 < b) { b = C[k + q] + Math.abs(q) * 0.35; w = q; } N[k] = b + Math.abs((k - W) * D - p.off) * 0.5 + B[i * K + k] * 40; F[i * K + k] = w; } C = N; }
      let k = C.indexOf(Math.min(...C)); for (let i = n - 1; i >= 0; i--) { O[i] = (k - W) * D; k += F[i * K + k]; } for (let i = 1; i < n - 1; i++) O[i] = (O[i - 1] + O[i] * 2 + O[i + 1]) / 4;
      p.O = O; p.G = Float32Array.from(S, (a, i) => clamp(this.col.height(a.x - Math.sin(a.ang) * O[i], -(a.y + Math.cos(a.ang) * O[i]), 1.2), 0, 0.6));
    }
  }
  /** Sample standing height once collision data exists. */
  ground(fn) { for (const p of this.a) { if (p.zone || p.me || p.ctl) continue; if (p.S) continue; const a = (p.deg || 0) * Math.PI / 180, f = p.lat === undefined ? 0 : 0.55; p.h = fn(p.x + Math.cos(a) * f, p.y + Math.sin(a) * f) ?? 0; } }
}

/** Black kites wheeling over the campus. */
export function birds(n = 16) {
  const g = new THREE.BufferGeometry(), P = [-0.32, 0, 0, 0.3, 0, 0, 0, 0.02, 0.09, -0.32, 0, 0, 0, 0.02, -0.09, 0.3, 0, 0, 0.14, 0, 0.05, -0.12, 0, 0.05, -0.1, 0.03, 0.78, 0.14, 0, -0.05, -0.1, 0.03, -0.78, -0.12, 0, -0.05, -0.28, 0, 0, -0.52, 0, 0.1, -0.52, 0, -0.1]; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.computeVertexNormals();
  const r = rng(71), O = new Float32Array(n * 4), Q = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const c = [[-10, 120], [40, 40], [-60, -140], [0, 260]][i % 4]; O.set([c[0] + (r() - 0.5) * 60, 26 + r() * 34, c[1] + (r() - 0.5) * 60, 14 + r() * 34], i * 4); Q.set([r() * TAU, (0.11 + r() * 0.12) * (r() < 0.5 ? -1 : 1), 0.8 + r() * 0.6, r() * 9], i * 4); }
  const ig = new THREE.InstancedBufferGeometry(); ig.attributes = g.attributes; ig.setAttribute('iO', new THREE.InstancedBufferAttribute(O, 4)); ig.setAttribute('iQ', new THREE.InstancedBufferAttribute(Q, 4)); ig.instanceCount = n;
  const m = new THREE.MeshBasicMaterial({ color: '#2b2520', side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.uniforms.uT = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iO,iQ; uniform float uT;').replace('#include <begin_vertex>', `float a=iQ.x+uT*iQ.y, sg=sign(iQ.y), fl=smoothstep(.55,.9,sin(uT*.23+iQ.w)); vec3 p=position*iQ.z; p.y+=abs(p.z)*(.12+sin(uT*9.+iQ.w)*.5*fl); float bk=.32*sg; p.yz=mat2(cos(bk),sin(bk),-sin(bk),cos(bk))*p.yz; vec2 f=vec2(-sin(a),cos(a))*sg; vec3 transformed=iO.xyz+vec3(cos(a)*iO.w,sin(uT*.17+iQ.w)*3.,sin(a)*iO.w)+vec3(f.x*p.x-f.y*p.z,p.y,f.y*p.x+f.x*p.z);`); };
  const mesh = new THREE.Mesh(ig, m); mesh.frustumCulled = false; return mesh;
}
