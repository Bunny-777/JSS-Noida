import * as THREE from 'three';
import { NB, B, BONES } from '../world/pose.js';
import { mix } from '../world/motion.js';
import { clamp } from '../engine/util.js';

// People who are knocked over: eleven stiff parts on joints (Rapier) stand in for the skeleton until they lie still, then
// they get up by themselves. Nobody is ever hurt.
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), _q = new THREE.Quaternion(), _r = new THREE.Quaternion(), _v = V(), _w = V(), _u = V(), Y = V(0, 1, 0);
// part: [bone, where it ends, thickness, mass, parent, how it bends: free cone (radians) or hinge limits about z]
const PARTS = [
  ['hips', 'spine', 0.125, 13, -1], ['chest', 'neck', 0.135, 24, 0, 0.7], ['head', null, 0.105, 5, 1, 0.75],
  ['upL', 'foreL', 0.046, 2.4, 1, 1.9], ['foreL', 'faL', 0.038, 2, 3, [-0.05, 2.45]], ['upR', 'foreR', 0.046, 2.4, 1, 1.9], ['foreR', 'faR', 0.038, 2, 5, [-0.05, 2.45]],
  ['thighL', 'calfL', 0.075, 8.5, 0, 1.35], ['calfL', 'footL', 0.055, 4.5, 7, [-2.4, 0.03]], ['thighR', 'calfR', 0.075, 8.5, 0, 1.35], ['calfR', 'footR', 0.055, 4.5, 9, [-2.4, 0.03]],
], PI = Object.fromEntries(PARTS.map((p, i) => [p[0], i])), WORLD = 0x0002_0001, BODY = 0x0001_0002;
const RELAX = { spine: [0, 0, 0], foreL: [0.35, 0, 0], foreR: [0.35, 0, 0], upL: [0.25, -0.35, 0], upR: [0.25, 0.35, 0], calfL: [-0.35, 0, 0], calfR: [-0.35, 0, 0], thighL: [0.3, -0.12, 0], thighR: [0.3, 0.12, 0] };
const Z = V(0, 0, 1), X = V(1, 0, 0), eul = (z = 0, x = 0, y = 0) => new THREE.Quaternion().setFromAxisAngle(Z, z).multiply(_r.setFromAxisAngle(X, x)).multiply(_q.setFromAxisAngle(Y, y));

/** Getting up, as poses: hips height (share of leg length) and turns [z, x, y] per joint. */
const both = (o) => { const r = {}; for (const [k, v] of Object.entries(o)) if (/^(up|fore|hand|thigh|calf|foot|fa|fb)$/.test(k)) { r[k + 'L'] = v; r[k + 'R'] = [v[0], -(v[1] || 0), -(v[2] || 0)]; } else r[k] = v; return r; };
const SIT = both({ h: 0.16, hips: [0.35], spine: [-0.25], chest: [-0.25], neck: [-0.15], thigh: [1.35, -0.15], calf: [-1.5], foot: [0.1], up: [-0.55, -0.3], fore: [0.15], fa: [0, 0.3] }), KNEEL = both({ h: 0.52, hips: [-1.15], spine: [0.1], chest: [0.1], neck: [0.4], head: [0.3], thigh: [1.2, -0.1], calf: [-1.55], foot: [-0.6], up: [1.35, -0.1], fore: [0.15] });
const SQUAT = { h: 0.5, hips: [-0.75], spine: [-0.2], chest: [-0.1], neck: [0.35], head: [0.2], thighL: [2.05, -0.15], calfL: [-2.0], footL: [0.6], thighR: [1.35, 0.15], calfR: [-2.1], footR: [0.25], toeR: [0.7], upL: [0.9, -0.1], foreL: [0.5], upR: [0.7, 0.15], foreR: [0.4] }, DUST = both({ h: 0.95, hips: [-0.3], spine: [-0.25], chest: [-0.2], neck: [0], thigh: [0.55, -0.05], calf: [-0.5], foot: [0.2], up: [0.75, -0.05], fore: [0.35] });
const key = (o) => { const q = new Float32Array(NB * 4); for (let b = 0; b < NB; b++) { const e = eul(...(o[BONES[b]] || [])); q[b * 4] = e.x; q[b * 4 + 1] = e.y; q[b * 4 + 2] = e.z; q[b * 4 + 3] = e.w; } return { q, h: o.h }; };

class Doll {
  /** p: the person, S: the system, v: speed they get, part: where they are hit. */
  constructor(S, p, v, part = 'chest', spin = 0) {
    this.S = S; this.p = p; const R = S.R, w = S.world, C = S.crew, c = this.c = C.ch[p.t], s = this.s = p.hs, P = C.poser, J = c.J; this.t = 0; this.still = 0; this.state = 'fall'; this.q = new Float32Array(NB * 4); this.root = V(); this.base = V();
    // the pose at the moment of the hit
    P.o.fill(0); if (p.pa) { P.q.set(p.pa); if (p.oo) { P.o[0] = p.oo[0]; P.o[2] = p.oo[1]; } } else P.pose(p, 0, 0, 0); P.solve(c, p.pose || 0, p.up || 0, C.data, 0); const G = P.G, yaw = (p.wd ?? p.deg) * Math.PI / 180, h = p.S ? p.gy ?? 0.1 : p.h || 0, ry = new THREE.Quaternion().setFromAxisAngle(Y, yaw), M = new THREE.Matrix4(), j = (b) => V(J[B[b] * 3], J[B[b] * 3 + 1], J[B[b] * 3 + 2]), O = V(p.wx ?? p.x, h, -(p.wy ?? p.y));
    this.b = []; this.j = []; PARTS.forEach(([bone, end, r, m], i) => {
      const k = B[bone] * 12; M.set(G[k], G[k + 1], G[k + 2], 0, G[k + 4], G[k + 5], G[k + 6], 0, G[k + 8], G[k + 9], G[k + 10], 0, 0, 0, 0, 1); const q = new THREE.Quaternion().setFromRotationMatrix(M).premultiply(ry), x = V(G[k + 3], G[k + 7], G[k + 11]).multiplyScalar(s).applyQuaternion(ry).add(O); x.y += 0.03;
      const e = (end ? j(end).sub(j(bone)) : V(0.03, 0.13, 0)).multiplyScalar(s), L = e.length(), I = m * (L * L / 12 + r * r * 0.5) * 1.6 + 0.004;
      const d = R.RigidBodyDesc.dynamic().setTranslation(x.x, x.y, x.z).setRotation(q).setLinvel(v.x * 0.8, v.y * 0.8, v.z * 0.8).setLinearDamping(0.12).setAngularDamping(1.1).setCcdEnabled(true).setAdditionalMassProperties(m, { x: e.x / 2, y: e.y / 2, z: e.z / 2 }, { x: I, y: I, z: I }, { x: 0, y: 0, z: 0, w: 1 }), body = w.createRigidBody(d); body.I = I; body.m = m; this.b.push(body);
      const cap = (a, b2, rad) => { const D = b2.clone().sub(a), l = D.length(), qq = new THREE.Quaternion().setFromUnitVectors(Y, D.clone().divideScalar(l || 1)), mid = a.clone().add(b2).multiplyScalar(0.5); w.createCollider(R.ColliderDesc.capsule(Math.max(0.01, l / 2 - rad * 0.6), rad).setTranslation(mid.x, mid.y, mid.z).setRotation(qq).setDensity(0).setFriction(0.85).setRestitution(0.12).setCollisionGroups(BODY), body); };
      if (bone === 'hips') cap(V(0, -0.02, -0.07 * s), V(0, -0.02, 0.07 * s), r * s); else if (bone === 'chest') { cap(V(0.02, 0.12, -0.09), V(0.02, 0.12, 0.09), r * s); cap(V(0, -0.02, -0.05), V(0, -0.02, 0.05), 0.12 * s); } else cap(V(), e, r * s); if (/^calf/.test(bone)) { const f = j(end).sub(j(bone)).multiplyScalar(s); cap(f.clone().add(V(-0.03, -0.045, 0)), f.clone().add(V(0.16, -0.05, 0)), 0.035); }
    });
    PARTS.forEach(([bone, , , , par, lim], i) => { if (par < 0) return; const pb = PARTS[par][0], at = bone === 'chest' ? 'spine' : bone === 'head' ? 'neck' : bone, a = j(at).sub(j(pb)).multiplyScalar(s), b2 = j(at).sub(j(bone)).multiplyScalar(s); let d; if (Array.isArray(lim)) { d = R.JointData.revolute(a, b2, Z); d.limitsEnabled = true; d.limits = lim; } else d = R.JointData.spherical(a, b2); const q = w.createImpulseJoint(d, this.b[par], this.b[i], true); q.setContactsEnabled(false); this.j[i] = q; });
    // the pose they were in is held for a moment, as a startled person would
    this.hold = PARTS.map(([, , , , par], i) => { if (par < 0) return null; const a = this.b[par].rotation(), b2 = this.b[i].rotation(); return new THREE.Quaternion(a.x, a.y, a.z, a.w).invert().multiply(new THREE.Quaternion(b2.x, b2.y, b2.z, b2.w)); }); this.soft = PARTS.map(([bone]) => eul(...(RELAX[bone] || [])));
    const H = this.b[PI[part] ?? 1], q = H.mass() || 20; H.applyImpulse({ x: v.x * 0.35 * 30, y: v.y * 0.3 * 30, z: v.z * 0.35 * 30 }, true); if (spin) this.b[1].applyTorqueImpulse({ x: v.z * spin, y: 0, z: -v.x * spin }, true); this.read(0);
  }
  pos(i = 0) { const t = this.b[i].translation(); return _v.set(t.x, t.y, t.z); }
  /** Muscles: pull every joint towards a pose, firmly at first and then only just, and keep necks and shoulders inside their range. */
  brace(h) {
    const stiff = this.t < 0.35 ? 170 : this.t < 0.9 ? 60 : 16; PARTS.forEach(([, , , , par, lim], i) => {
      if (par < 0) return; const A = this.b[par], C = this.b[i], a = A.rotation(), c = C.rotation(), T = this.t < 0.5 ? this.hold[i] : this.soft[i]; _q.set(a.x, a.y, a.z, a.w); const E = _r.copy(_q).multiply(T); E.multiply(_q.set(c.x, c.y, c.z, c.w).invert()); if (E.w < 0) { E.x = -E.x; E.y = -E.y; E.z = -E.z; E.w = -E.w; } // the turn that is still missing, in the world
      const l = Math.hypot(E.x, E.y, E.z), an = 2 * Math.atan2(l, E.w); if (l < 1e-5) return; const over = typeof lim === 'number' ? Math.max(0, an - lim) : 0, wa = A.angvel(), wc = C.angvel(), k = (stiff * Math.min(an, 1) + over * 500) / l, d = this.t < 0.9 ? 9 : 5, I = Math.min(A.I, C.I) * h; _u.set((E.x * k - (wc.x - wa.x) * d) * I, (E.y * k - (wc.y - wa.y) * d) * I, (E.z * k - (wc.z - wa.z) * d) * I); C.applyTorqueImpulse(_u, true); _u.multiplyScalar(-1); A.applyTorqueImpulse(_u, true);
    });
  }
  /** From the parts back to the skeleton. */
  read() {
    const G = this.G ||= Array.from({ length: NB }, () => new THREE.Quaternion()), g = (n) => G[B[n]]; PARTS.forEach(([bone], i) => { const r = this.b[i].rotation(); g(bone).set(r.x, r.y, r.z, r.w); }); g('spine').copy(g('hips')).slerp(g('chest'), 0.45); g('neck').copy(g('chest')).slerp(g('head'), 0.5); for (const n of ['jaw', 'lid']) g(n).copy(g('head'));
    for (const s of 'LR') { const z = s === 'R' ? 1 : -1; g('clav' + s).copy(g('chest')); g('hand' + s).copy(g('fore' + s)).multiply(eul(0.12, 0, z * 0.2)); g('fa' + s).copy(g('hand' + s)).multiply(eul(0, z * 0.45)); g('fb' + s).copy(g('fa' + s)).multiply(eul(0, z * 0.6)); g('foot' + s).copy(g('calf' + s)).multiply(eul(-0.35)); g('toe' + s).copy(g('foot' + s)); }
    const Q = this.q, P = this.c.parent; for (let b = 0; b < NB; b++) { const q = P[b] < 0 ? _q.copy(G[b]) : _q.copy(G[P[b]]).invert().multiply(G[b]); Q[b * 4] = q.x; Q[b * 4 + 1] = q.y; Q[b * 4 + 2] = q.z; Q[b * 4 + 3] = q.w; } this.root.copy(this.pos(0));
  }
  free() { for (const b of this.b) this.S.world.removeRigidBody(b); this.b = []; }
  /** Lying still: plan how to get up. */
  rise() {
    const S = this.S, H = this.G[0], up = _v.set(0, 1, 0).applyQuaternion(H).clone(), f = _w.set(1, 0, 0).applyQuaternion(H).clone(), back = f.y > 0.05, d = back ? up.clone().multiplyScalar(-1) : up; this.yaw = Math.atan2(-d.z, d.x); this.from = this.q.slice(); this.r0 = this.root.clone(); this.state = 'up'; this.t = 0; this.free();
    const g = S.col.height(this.root.x, this.root.z, this.root.y + 0.8); this.g = Math.abs(g - this.root.y) < 1.2 ? g : this.root.y - 0.1; const leg = this.leg = this.c.J[1] * this.s; this.K = [back ? KEYS.sit : KEYS.kneel, KEYS.squat, KEYS.dust, KEYS.stand].map((k) => { const q = k.q.slice(); _q.setFromAxisAngle(Y, this.yaw).multiply(_r.set(q[0], q[1], q[2], q[3])); q[0] = _q.x; q[1] = _q.y; q[2] = _q.z; q[3] = _q.w; return { q, h: this.g + k.h * leg }; }); this.D = [0.75, 0.6, 0.5, 0.35]; if (this.p.me) this.D = [0.5, 0.4, 0.3, 0.25];
  }
  update(dt) {
    this.t += dt; if (this.state === 'fall') { this.read(); let e = 0; for (const b of this.b) { const v = b.linvel(); e = Math.max(e, Math.hypot(v.x, v.y, v.z)); } this.speed = e; if (this.t > 0.4 && this.was - e > 2.2 && !this.thud) { this.thud = 1; this.S.on.thud?.(this.p, this.was); } this.was = e; this.still = e < 0.55 && !this.grab ? this.still + dt : 0; if ((this.still > (this.p.me ? 0.3 : 0.6) || this.t > 6) && !this.grab) this.rise(); return; }
    let i = 0, t = this.t; while (i < 4 && t > this.D[i]) t -= this.D[i++]; if (i >= 4) return this.done(); t /= this.D[i]; t = t * t * (3 - 2 * t); const a = i ? this.K[i - 1] : { q: this.from, h: this.r0.y }, b = this.K[i]; this.q.set(a.q); mix(this.q, b.q, t); this.root.y = a.h + (b.h - a.h) * t;
  }
  done() { const p = this.p, S = this.S; if (this.b.length) this.free(); S.list.splice(S.list.indexOf(this), 1); p.rag = null; const q = (p.pa ||= new Float32Array(NB * 4)); q.set(this.K ? this.K[3].q : this.q); if (this.K) { q[0] = q[1] = q[2] = 0; q[3] = 1; } p.fade = 1; p.oo = [0, 0]; S.on.up?.(p, this.root.x, -this.root.z, (this.yaw || 0) * 57.2958, this.g ?? 0, this); }
}
const KEYS = { sit: key(SIT), kneel: key(KNEEL), squat: key(SQUAT), dust: key(DUST), stand: key({ h: 1 }) };

export class Ragdolls {
  constructor(crew, col, cars) { this.crew = crew; this.col = col; this.cars = cars; this.list = []; this.on = {}; this.acc = 0; this.box = new Map(); this.max = 7; }
  async load() { if (this.R || this.going) return; this.going = 1; try { const R = (await import('@dimforge/rapier3d-compat')).default; await R.init(); this.R = R; this.world = new R.World({ x: 0, y: -9.81, z: 0 }); this.world.timestep = 1 / 120; const f = this.world.createRigidBody(R.RigidBodyDesc.fixed()); this.fixed = f; } catch (e) { console.warn('No physics engine', e); } }
  /** Knock somebody over. v: THREE.Vector3 in metres per second. */
  knock(p, v, part, spin) {
    if (!this.R || p.off_ || p.rider) return null; if (p.rag) { const d = p.rag; if (d.state === 'fall') { d.b[1].applyImpulse({ x: v.x * 18, y: v.y * 18, z: v.z * 18 }, true); d.still = 0; d.t = Math.min(d.t, 1); return d; } d.done(); }
    while (this.list.length >= this.max) { const o = this.list[0]; if (o.state === 'fall') { o.read(); o.rise(); } o.done(); } this.ground(p.wx ?? p.x, -(p.wy ?? p.y), p.S ? p.gy ?? 0 : p.h || 0); const d = p.rag = new Doll(this, p, v, part, spin); this.list.push(d); return d;
  }
  /** The bit of campus around (x, z) as something solid to fall on. */
  ground(x, z, y) {
    if (this.at && this.list.length && Math.hypot(x - this.at.x, z - this.at.z) < 5) return; const R = this.R, S = 11, P = [], I = [], box = new THREE.Box3(V(x - S, y - 3, z - S), V(x + S, y + 7, z + S)); for (const c of this.patch || []) this.world.removeCollider(c, false); this.patch = []; this.at = V(x, y, z);
    for (const C of [this.col, y > 1.5 ? this.col.rails : null]) C?.bvh?.shapecast({ intersectsBounds: (b) => b.intersectsBox(box), intersectsTriangle: (t) => { if (I.length < 90000 && box.intersectsTriangle(t)) for (const q of [t.a, t.b, t.c]) { I.push(P.length / 3); P.push(q.x, q.y, q.z); } } }); if (I.length) this.patch.push(this.world.createCollider(R.ColliderDesc.trimesh(new Float32Array(P), new Uint32Array(I)).setFriction(0.9).setCollisionGroups(WORLD), this.fixed));
    const f = this.col.floor(x, y, z), g = y > 3 && f > 3 ? 0 : f; for (const h of g === f ? [f] : [f, g]) this.patch.push(this.world.createCollider(R.ColliderDesc.cuboid(S * (h > 3 ? 0.4 : 3), 0.5, S * (h > 3 ? 0.4 : 3)).setTranslation(x, h - 0.5, z).setFriction(0.9).setCollisionGroups(WORLD), this.fixed));
  }
  /** Vehicles near anybody who is falling push them along. */
  traffic(dt) {
    const R = this.R, seen = new Set(); for (const v of this.cars.list) { let near = 0; for (const d of this.list) if (d.state === 'fall' && Math.hypot(v.e - d.root.x, v.n + d.root.z) < 9) near = 1; if (!near) continue; seen.add(v); const I = this.cars.info[v.k]; let b = this.box.get(v); const q = _q.setFromAxisAngle(Y, v.yaw);
      if (!b) { b = this.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(v.e, v.h, -v.n).setRotation(q)); const H = I.H, c = (l, h0, h1, w, x = 0) => this.world.createCollider(R.ColliderDesc.cuboid(l / 2, (h1 - h0) / 2, w / 2).setTranslation(x, (h0 + h1) / 2, 0).setFriction(0.35).setRestitution(0.1).setCollisionGroups(WORLD), b); if (I.two || v.k === 'scooty' || v.k === 'bullet') c(I.L, 0.15, 0.9, 0.4); else { c(I.L, 0.2, H * 0.56, I.W); c(I.L * 0.52, H * 0.5, H, I.W * 0.84, -I.L * 0.06); } this.box.set(v, b); }
      else { b.setNextKinematicTranslation({ x: v.e, y: v.h, z: -v.n }); b.setNextKinematicRotation(q); } }
    for (const [v, b] of this.box) if (!seen.has(v)) { this.world.removeRigidBody(b); this.box.delete(v); }
  }
  update(dt) {
    if (!this.world || !this.list.length) return; const h = 1 / 120; this.acc = Math.min(this.acc + dt, 0.06); const n = Math.floor(this.acc / h), F = this.list.filter((d) => d.state === 'fall'); if (n && F.length) { this.world.timestep = h; this.traffic(dt); for (let i = 0; i < n; i++) { for (const d of F) { d.brace(h); if (d.grab) this.haul(d, h); } this.world.step(); } const d = F[F.length - 1]; if (this.at && Math.hypot(d.root.x - this.at.x, d.root.z - this.at.z) > 6) this.ground(d.root.x, d.root.z, Math.max(0, d.root.y - 0.9)); } this.acc -= n * h; for (const d of [...this.list]) d.update(dt);
  }
  /** Somebody held by the collar: pull their chest to the point d.grab. */
  haul(d, h) { const b = d.b[1], t = b.translation(), v = b.linvel(), k = 70 * h * 9, D = 70 * h * 5; _u.set((d.grab.x - t.x) * k - v.x * D * 0.2, (d.grab.y - t.y) * k - v.y * D * 0.2 + 72 * 9.81 * h * 0.75, (d.grab.z - t.z) * k - v.z * D * 0.2); b.applyImpulse(_u, true); d.t = Math.min(d.t, 2); }
  toss(d, v) { d.grab = null; for (const b of d.b) b.applyImpulse({ x: v.x * b.m, y: v.y * b.m, z: v.z * b.m }, true); }
}
