import { pace } from '../world/people.js';
import { clamp, lerp } from '../engine/util.js';
import { DO } from '../world/pose.js';
import { PAINTS } from '../world/cars.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** A line with rounded corners, as points half a metre apart. R: how far before a corner the turn begins. */
export function track(pts, R = 6) {
  const D = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) { const a = pts[i - 1], b = pts[i], c = pts[i + 1], r = Math.min(b[2] ?? R, dist(a, b) * 0.5, dist(b, c) * 0.5), u = r / dist(a, b), w = r / dist(b, c), p = [lerp(b[0], a[0], u), lerp(b[1], a[1], u)], q = [lerp(b[0], c[0], w), lerp(b[1], c[1], w)]; for (let k = 0; k <= 10; k++) { const t = k / 10, e = 1 - t; D.push([e * e * p[0] + 2 * e * t * b[0] + t * t * q[0], e * e * p[1] + 2 * e * t * b[1] + t * t * q[1]]); } } D.push(pts[pts.length - 1]);
  const O = []; let need = 0, acc = 0; for (let i = 1; i < D.length; i++) { const a = D[i - 1], b = D[i], l = dist(a, b); if (l < 1e-6) continue; while (need <= acc + l) { const t = (need - acc) / l; O.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); need += 0.5; } acc += l; } return { P: O, L: (O.length - 1) * 0.5 };
}
const on = (T, s) => { const f = clamp(s, 0, T.L - 1e-3) * 2, i = Math.floor(f), t = f - i, a = T.P[i], b = T.P[i + 1]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; };

/**
 * Everyday life as small scripts: cars that look for a bay, scooties on their rounds, students at the hostel gate.
 * Each script is a generator that runs a little further every frame.
 */
export class Life {
  constructor(app) {
    this.app = app; const W = this.W = app.W; this.col = W.col; this.cars = W.cars; this.people = W.people; this.jobs = []; this.r = W.people.r; this.t = 0; this.pool = [];
  }
  start(g) { this.jobs.push(g); return g; }
  update(dt) { this.dt = dt; this.t += dt; const P = this.app.state === 'play' ? this.app.player : null; this.pl = P && P.mode !== 'fly' && !this.app.inside ? P : null; for (let i = this.jobs.length - 1; i >= 0; i--) if (this.jobs[i].next().done) this.jobs.splice(i, 1); }
  *wait(s) { const e = this.t + s; while (this.t < e) yield; }
  far(e, n, d) { const c = this.app.camera.position; return Math.hypot(e - c.x, n + c.z) > d; }
  // -- people on foot ------------------------------------------------------------------------------------------
  /** Someone who belongs to a script. */
  person(o) { const p = this.people.add({ x: 0, y: 0, deg: 0, pose: 0, h: 0.1, w: 0, act: 1, ctl: 2, ...o }); p.rank = 0; p.off_ = 1; return p; }
  show(p, e, n, deg) { p.x = e; p.y = n; p.deg = deg; p.h = clamp(this.col.height(e, -n, 1.4), 0, 0.8); p.off_ = 0; p.w = 0; p.pose = 0; }
  /** Walk p along points. Waits behind anybody in `queue` who is ahead. */
  *walk(p, pts, v = 1.25, ahead) {
    const T = track(pts, 1.2); let s = 0, go = 0; p.S_ = 0; while (s < T.L - 0.05) {
      const a = on(T, s), b = on(T, s + 0.6), h = Math.atan2(b[1] - a[1], b[0] - a[0]); let stop = ahead ? ahead(s, T) : false; if (this.pl && this.pl.mode === 'walk') { const dx = this.pl.p.x - a[0], dy = -this.pl.p.z - a[1]; if (Math.hypot(dx, dy) < 1 && dx * Math.cos(h) + dy * Math.sin(h) > 0) stop = true; } if (p.stay) stop = true;
      go = lerp(go, stop ? 0 : 1, Math.min(1, this.dt * 6)); s += v * go * this.dt; const q = on(T, s); p.x = q[0]; p.y = q[1]; p.w = go; p.ph += v * go * this.dt * pace(p); const d = wrap(h - p.deg * Math.PI / 180); if (!p.stay) p.deg += d * 57.2958 * Math.min(1, this.dt * 7); if ((p.gt = (p.gt || 0) - this.dt) < 0) { p.gt = 0.25; p.hh = clamp(this.col.height(q[0], -q[1], p.h + 1), 0, 0.9); } p.h = lerp(p.h, p.hh ?? p.h, Math.min(1, this.dt * 8)); yield;
    } p.w = 0;
  }
  *turn(p, deg, t = 0.6) { const d = wrap((deg - p.deg) * Math.PI / 180) * 57.2958, a = p.deg; for (let k = 0; k < 1; k += this.dt / t) { p.deg = a + d * Math.min(1, k); p.w = 0.3; p.ph += this.dt * 5; yield; } p.deg = a + d; p.w = 0; }
  // -- driving -------------------------------------------------------------------------------------------------------
  /** Is something in the way of v, moving in direction d (1 or -1)? */
  blocked(v, d) {
    const I = this.cars.info[v.k], c = Math.cos(v.yaw) * d, s = Math.sin(v.yaw) * d, L = I.L / 2, R = 1.4 + (v.s || 0) ** 2 / 5, W = I.W / 2 + 0.3, inn = (e, n, r) => { const dx = e - v.e, dy = n - v.n, x = dx * c + dy * s, y = dy * c - dx * s; return x > L * 0.4 && x < L + R + r && Math.abs(y) < W + r; };
    const P = this.pl; if (P && !(this.app.cart) && inn(P.p.x, -P.p.z, 0.3)) return 2; for (const q of this.cars.list) { if (q === v || (q.e - v.e) ** 2 + (q.n - v.n) ** 2 > 300) continue; const J = this.cars.info[q.k], C = Math.cos(q.yaw), S = Math.sin(q.yaw), l = J.L / 2 - J.W / 2, still = q.busy ? 0 : -0.35; for (const f of [l, 0, -l]) if (inn(q.e + C * f, q.n + S * f, J.W / 2 + still)) return q.v_ ? 2 : 1; }
    const F = this.people.fn; for (const p of this.people.a) if (p.fn === F && !p.me && !p.rider && !p.zone && inn(p.wx, p.wy, 0.2)) return 1; return 0;
  }
  /** Drive v along track T from s0 to s1, forwards or (d = -1) in reverse. Both axles stay on the track. */
  *drive(v, T, s0, s1, vmax, d = 1) {
    const I = this.cars.info[v.k], A = (I.ax[0] - I.ax[1]) / 2; let s = s0, held = 0, free = 0, tick = 0, stop = 0; v.s = 0; while ((s1 - s) * d > 0.02) {
      if ((tick -= this.dt) < 0) { tick = 0.12; stop = free > 0 ? 0 : this.blocked(v, d); } if (stop && v.s < 0.2) { held += this.dt; if (held > (stop === 2 ? 25 : 5)) { held = 0; free = 2.5; } } if (free > 0) free -= this.dt;
      const f = on(T, s + A), b = on(T, s - A), yaw = Math.atan2(f[1] - b[1], f[0] - b[0]), f2 = on(T, s + A + d * 2.5), b2 = on(T, s - A + d * 2.5), bend = Math.abs(wrap(Math.atan2(f2[1] - b2[1], f2[0] - b2[0]) - yaw)); const want = stop ? 0 : Math.min(vmax, vmax / (1 + bend * 5), 0.35 + Math.sqrt(3 * Math.max(0, (s1 - s) * d))); v.s = want > v.s ? Math.min(want, v.s + 1.7 * this.dt) : Math.max(want, v.s - (stop ? 7 : 3.4) * this.dt); s += v.s * d * this.dt;
      const g = on(T, s + A + 0.5), st = clamp(wrap(Math.atan2(g[1] - f[1], g[0] - f[0]) - yaw) * 1.1, -0.6, 0.6); v.steer = lerp(v.steer, st, Math.min(1, this.dt * 6)); v.yaw = yaw; v.e = (f[0] + b[0]) / 2; v.n = (f[1] + b[1]) / 2; const m = (I.ax[0] + I.ax[1]) / 2; v.e -= Math.cos(yaw) * m; v.n -= Math.sin(yaw) * m; v.roll += v.s * d * this.dt / I.r;
      if (!this.far(v.e, v.n, 160)) { if ((v.gt = (v.gt || 0) - this.dt) < 0) { v.gt = 0.1; const x = Math.cos(yaw) * A, y = Math.sin(yaw) * A, hf = this.col.height(v.e + x, -(v.n + y), 1), hb = this.col.height(v.e - x, -(v.n - y), 1); v.hh = clamp((hf + hb) / 2, 0, 0.6); v.tt = clamp(Math.atan2(hf - hb, A * 2), -0.2, 0.2); } v.h = lerp(v.h, v.hh ?? v.h, Math.min(1, this.dt * 9)); v.tilt = lerp(v.tilt, v.tt || 0, Math.min(1, this.dt * 9)); } if (v.k === 'scooty') v.lean = lerp(v.lean, -clamp(v.s * v.s * Math.tan(v.steer) / 1.22 / 9.8, -0.4, 0.4), Math.min(1, this.dt * 5));
      if (v.rider) { const p = v.rider, c = Math.cos(yaw), z = Math.sin(yaw); p.x = v.e - c * 0.40; p.y = v.n - z * 0.40; p.deg = yaw * 57.2958; p.h = v.h + 0.33; p.steer = v.steer; } yield;
    } v.s = 0; return s;
  }
}

// ---------------------------------------------------------------------------------------------------------------------
const AISLE = (n) => (n > -134 ? -125 : -142), OUT = [[89.3, -99.7], [113.6, -99.6], [114.1, -50], [114.4, -8], [118.4, 6], [128, 15]];
/** Students and staff who look for a bay in the student parking, walk to class, and drive home again. */
export function parking(L) {
  const B = L.cars.bays.filter((b) => b.e > 42), r = L.r, walkers = [1, 0, 1, 0, 1, 0].map((g) => L.person({ girl: g, bag: 1 })); const guard = L.people.add({ x: 85.2, y: -122.4, deg: 0, pose: 0, guard: 1 }); guard.turn = 0; let last = -99;
  const path = (b) => [[38, AISLE(b.n) + 0.6], [36.8, -128], [26, -137], [18, -144], [17, -156], [11, -162.6]], door = (b) => { const a = b.d * Math.PI / 180; return [b.e + Math.sin(a) * 1.35 + Math.cos(a) * 0.1, b.n - Math.cos(a) * 1.35 + Math.sin(a) * 0.1]; };
  const wave = () => { guard.pose = DO.point; guard.pt_ = L.t + 6; if (!L.far(guard.x, guard.y, 16) && L.t - last > 45 && L.app.state === 'play') { last = L.t; L.app.voices.line(guard, 'g-park'); } };
  function* arrive() {
    const F = B.filter((b) => !b.v && !L.cars.at(b.e, b.n, 0.4)), b = r.pick(F); if (!b) return; const k = r.pick(['swift', 'city', 'brezza', 'thar', 'scorpio', 'fortuner']), v = L.cars.add({ k, e: 112, n: -240, deg: 90, col: r.pick(PAINTS[k]) }), a = AISLE(b.n), d = b.d * Math.PI / 180, z = Math.sin(d); v.busy = 1; b.v = v;
    const T = track([[112.4, -245], [112.6, -102.2], [97, -102.5], [92.4, -102.9], [92.3, a], [b.e, a, Math.min(5.2, Math.abs(b.n - a) - 0.4)], [b.e, b.n + z * 3]], 5.5), I = L.cars.info[k], m = (I.ax[0] + I.ax[1]) / 2; const near = T.L - 3 + z * z * m - 45; yield* L.drive(v, T, 2, near, 7.5); wave(); yield* L.drive(v, T, near, T.L - 3 + m, 3.4); v.busy = 0; v.steer = 0;
    const w = walkers.find((p) => p.off_); if (w) L.start((function* () { yield* L.wait(1.2); if (!L.far(b.e, b.n, 14)) L.app.audio.door(); const q = door(b); L.show(w, ...q, b.d); yield* L.walk(w, [q, [q[0], a + (b.n > a ? 1.4 : -1.4)], ...path(b)]); w.off_ = 1; })());
  }
  function* leave() {
    const F = B.filter((b) => b.v && !b.v.busy && !b.v.claim && L.cars.list.includes(b.v) && Math.hypot(b.v.e - b.e, b.v.n - b.n) < 0.7 && Math.abs(wrap(b.v.yaw - b.d * Math.PI / 180)) < 0.3), b = r.pick(F), w = walkers.find((p) => p.off_); if (!b || !w) return; const v = b.v; v.claim = 1; const a = AISLE(b.n), z = Math.sin(b.d * Math.PI / 180), q = door(b); L.show(w, 11, -162.6, 60); yield* L.walk(w, [...path(b).reverse(), [q[0], a + (b.n > a ? 1.4 : -1.4)], q]); w.off_ = 1; if (v.busy || b.v !== v) return; // somebody else took the car
    v.busy = 1; if (!L.far(b.e, b.n, 14)) L.app.audio.door(); yield* L.wait(1.4); const R = Math.min(5.2, Math.abs(b.n - a) - 0.4), I = L.cars.info[v.k], m = (I.ax[0] + I.ax[1]) / 2, T = track([[b.e - 14, a], [b.e, a, R], [b.e, b.n + z * 3]], R), s1 = 14 - R - 2.8; yield* L.drive(v, T, T.L - 3 + m, s1, 2, -1); b.v = null; yield* L.wait(0.5);
    const U = track([[b.e - 14, a], [89.4, a], ...OUT], 5.5); yield* L.drive(v, U, s1, U.L - 3, 7); L.cars.list.splice(L.cars.list.indexOf(v), 1); v.busy = 0;
  }
  const share = () => B.filter((b) => b.v).length / B.length;
  L.start((function* () { yield* L.wait(2); for (;;) { if (share() < 0.82) yield* arrive(); yield* L.wait(3 + r() * 6); } })());
  for (let i = 0; i < 2; i++) L.start((function* () { yield* L.wait(8 + i * 34); for (;;) { if (share() > 0.45) yield* leave(); yield* L.wait(3 + r() * 9); } })());
  L.start((function* () { for (;;) { if (guard.pt_ && L.t > guard.pt_) { guard.pt_ = 0; guard.pose = 0; } yield; } })());
}

/** Cars and scooties on their way round the campus, on the left as in all of India. */
export function rounds(L) {
  const C = [[88.8, -104.2], [-87.6, -104.4], [-87.9, -112], [-91.2, -190], [-91.6, -244], [-86, -245.2], [-50, -245.7], [40, -246], [86, -245.6], [88.5, -240], [89.8, -110]], ring = [[0, -104.3], ...C.slice(1), C[0], [0.5, -104.3]], T = track(ring, 6), r = L.r;
  for (const [k, s, vm, g] of [['scooty', 40, 6.2, 1], ['city', 180, 6.5], ['scooty', 330, 6.6, 0], ['thar', 470, 6.2]]) { const v = L.cars.add({ k, e: 0, n: -104, deg: 180, col: r.pick(PAINTS[k]) }); v.busy = 1; if (k === 'scooty') { const p = v.rider = L.person({ girl: g, bag: 1 }); p.pose = DO.ride; p.helmet = 1; p.rider = 1; p.off_ = 0; } L.start((function* () { let q = s; for (;;) { yield* L.drive(v, T, q, T.L - 1.5, vm); q = 1.5; } })()); }
}

/**
 * Coming home to the hostel: students queue at the gate with their bags, the guard looks at the ID card and into the bag
 * (and pats the boys down), then they go in. Others leave for class.
 */
export function hostel(L, o) {
  const r = L.r, [gx, gy] = o.stop, A = o.face * Math.PI / 180, guard = L.people.add({ x: gx + Math.cos(A) * (o.pat ? 0.95 : 1.5), y: gy + Math.sin(A) * (o.pat ? 0.95 : 1.5), deg: o.face + 180, pose: 0, guard: 1, h: 0.1 }), line = [], V = L.app.voices, near = () => L.app.state === 'play' && !L.far(gx, gy, 15) && !L.app.talk.p; guard.turn = 0; guard.h = clamp(L.col.height(guard.x, -guard.y, 1.4), 0, 0.6); L.people.add({ x: gx - Math.cos(A) * 2.1 + Math.cos(o.in) * 1.2, y: gy - Math.sin(A) * 2.1 + Math.sin(o.in) * 1.2, deg: o.in * 57.3 + 180, pose: 9, guard: 1, h: guard.h });
  const say = (id) => (near() && !guard.sp ? V.line(guard, id) : null), deg = o.in * 57.2958, out = o.way.map(([e, n], i, W) => { const q = W[Math.min(i + 1, W.length - 1)], p = W[Math.max(0, i - 1)], a = Math.atan2(q[1] - p[1], q[0] - p[0]); return [e + Math.sin(a) * 1.5, n - Math.cos(a) * 1.5]; });
  function* enter(p) {
    yield* L.wait(r() * 34); for (;;) {
      while (!L.far(...o.way[0], 16) || line.length > 4) yield; L.show(p, ...o.way[0], deg); let q = 0; yield* L.walk(p, [...o.way, [gx, gy]], 1.15 + r() * 0.35, (s, T) => { if (!q && T.L - s < 9) { q = 1; line.push(p); } return q ? s > T.L - line.indexOf(p) * 1.15 - 0.1 && line[0] !== p : false; }); if (line[0] !== p) { line.splice(line.indexOf(p), 1); line.unshift(p); }
      yield* L.turn(p, o.face); say('g-id'); p.pose = DO.phone; yield* L.wait(1.9); if (o.pat) { p.pose = DO.frisk; guard.pose = DO.check; for (let t = 0; t < 2.6; t += L.dt) { guard.at = t; yield; } guard.pose = 0; } if (r() < 0.55) { say('g-bag'); p.pose = DO.book; guard.pose = o.pat ? DO.check : DO.arms; for (let t = 0; t < 2.2; t += L.dt) { guard.at = t * 0.6; yield; } guard.pose = 0; } say(L.app.time > 21 && L.app.time < 23.5 && r() < 0.5 ? 'g-late' : 'g-ok'); p.pose = 0; yield* L.wait(0.7); line.shift(); yield* L.walk(p, [[gx, gy], ...o.door]); p.off_ = 1; yield* L.wait(4 + r() * 26);
    }
  }
  function* exit(p) { yield* L.wait(r() * 40); for (;;) { const D = [...o.door].reverse(); L.show(p, ...D[0], deg + 180); yield* L.walk(p, [...D, ...out.slice().reverse()], 1.2 + r() * 0.3); while (!L.far(p.x, p.y, 14)) yield; p.off_ = 1; yield* L.wait(8 + r() * 30); } }
  for (let i = 0; i < 7; i++) L.start(enter(L.person({ girl: o.girls, bag: 1 }))); for (let i = 0; i < 4; i++) L.start(exit(L.person({ girl: o.girls, bag: i % 2 })));
  L.start((function* () { let was = false, last = -99; for (;;) { const P = L.pl, d = P && P.mode === 'walk' ? Math.hypot(P.p.x - gx, -P.p.z - gy) : 99, c = d < 2.6; if (c && !was && L.t - last > 25 && !guard.sp && !L.app.talk.p) { last = L.t; guard.hail = 3; L.app.task('gate'); if (o.girls) V.line(guard, 'g-stop'); else V.line(guard, 'g-id').then(() => V.line(guard, 'g-ok')); } was = c; yield; } })());
}
export const GIRLS = { girls: 1, stop: [-49.4, -300.7], face: -55, in: -2.54, way: [[29, -251.8], [8, -263.4], [-14, -276], [-33, -290]], door: [[-51.8, -302.2], [-54.4, -303.7], [-56.3, -306]] };
export const BOYS = { girls: 0, pat: 1, stop: [-28.1, 55.8], face: 52.4, in: 2.486, way: [[-36.2, -62], [-36.4, -30], [-36.4, 6], [-34, 19], [-30.4, 31], [-24.6, 41], [-24.4, 50]], door: [[-30.8, 57.9], [-33.4, 59.9], [-34.8, 61]] };
