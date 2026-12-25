import * as THREE from 'three';
import { clamp, lerp, smooth } from '../engine/util.js';

export const STEP = 0.44; // the highest edge one simply steps onto
const R = 0.28, H = 1.74, EYE = 1.62, _o2 = {}, _o3 = {}, _f = new THREE.Vector3(), _w = new THREE.Vector3(), _o = {}, _p = new THREE.Vector3(), _q = new THREE.Vector3(), _was = new THREE.Vector3();
const EYES = [-0.16, 1.46, 0.3], damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** Walking, flying and driving; owns the camera while the visitor is in control. */
export class Player {
  constructor(camera, col) {
    this.cam = camera; this.col = col; this.p = new THREE.Vector3(108, 0, 100.8); this.v = new THREE.Vector3(); this.yaw = Math.PI; this.pitch = 0; this.mode = 'walk'; this.third = false; this.ground = true; this.bob = 0; this.dist = 3.4; this.camD = 3.4; this.in = { x: 0, y: 0, up: 0, run: false, jump: false }; this.on = {}; this.stride = 0; this.speed = 0; this.eyeY = EYE; this.face = Math.PI; this.fov = 66; this.lookYaw = this.yaw; this.lookPitch = 0; this.sens = 1; this.invert = false; this.base = 66; this.photoFov = 0; this.seat = new THREE.Vector3();
  }
  /** deg: anticlockwise from east. */
  place(e, n, deg, h) { this.glide = this.deck = null; this.p.set(e, h ?? this.col.height(e, -n, 2.6), -n); this.v.set(0, 0, 0); this.yaw = this.lookYaw = deg * Math.PI / 180; this.face = this.yaw; this.pitch = this.lookPitch = 0; this.camD = 0.6; }
  look(dx, dy) { const k = 0.0021 * this.sens * (this.cam.fov / 66); this.yaw -= dx * k; this.pitch = clamp(this.pitch - dy * k * (this.invert ? -1 : 1), -1.45, 1.45); }
  setMode(m) { this.mode = m; this.glide = this.deck = null; if (m === 'fly') { this.p.copy(this.cam.position); this.v.set(0, 0, 0); } if (m === 'walk') this.v.set(0, 0, 0); }
  update(dt, cart) {
    this.lookYaw += wrap(this.yaw - this.lookYaw) * (1 - Math.exp(-34 * dt)); this.lookPitch = damp(this.lookPitch, this.pitch, 34, dt); const i = this.in;
    if (this.mode === 'drive' && cart) return this.drive(dt, cart);
    if (this.mode === 'game') { this.speed = 0; return; }
    if (this.mode === 'down') { this.speed = 0; this.yaw += this.in.x * -1.2 * dt; return this.head(this.seat, dt, 66); }
    if (this.mode === 'sit') { this.speed = 0; return this.head(this.seat, dt, 60); }
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw); let mx = cy * i.y + sy * i.x, mz = -sy * i.y + cy * i.x; const l = Math.hypot(mx, mz), a = Math.min(1, l); if (l > 0) { mx /= l; mz /= l; }
    if (this.mode === 'fly' && this.glide) return this.descend(dt);
    if (this.mode === 'fly') {
      const sp = (i.run ? 42 : 13) * a, cp = Math.cos(this.pitch), sp2 = Math.sin(this.pitch) * i.y * (i.run ? 42 : 13); this.v.x = damp(this.v.x, mx * sp * (Math.abs(i.y) > 0.1 ? lerp(1, cp, Math.abs(i.y)) : 1), 5, dt); this.v.z = damp(this.v.z, mz * sp * (Math.abs(i.y) > 0.1 ? lerp(1, cp, Math.abs(i.y)) : 1), 5, dt); this.v.y = damp(this.v.y, sp2 + i.up * (i.run ? 24 : 9), 5, dt);
      const m = Math.max(1, Math.ceil(this.v.length() * dt / 0.22)); for (let k = 0; k < m; k++) { this.p.y -= 0.4; _was.copy(this.p); this.p.addScaledVector(this.v, dt / m); this.col.capsule(this.p, 0.4, 0.8, _o); this.col.solids?.keepOut(_was, this.p, 0.4, 0.8, 0.65, 4 * dt / m); if (this.through(_was, this.p, 0.4)) { this.p.copy(_was); this.v.multiplyScalar(0.3); } this.p.y += 0.4; } this.p.y = clamp(this.p.y, 0.5, 260); this.p.x = clamp(this.p.x, -330, 330); this.p.z = clamp(this.p.z, -470, 470); this.cam.position.copy(this.p); this.aim(dt, 66); this.speed = this.v.length(); return;
    }
    const want = (i.run ? 5.6 : 2.7) * a, acc = this.ground ? 11 : 2.2; this.v.x = damp(this.v.x, mx * want, acc, dt); this.v.z = damp(this.v.z, mz * want, acc, dt); this.speed = Math.hypot(this.v.x, this.v.z);
    if (i.jump && this.ground) { this.v.y = 4.3; this.ground = false; i.jump = false; this.on.jump?.(); } this.v.y -= 11.5 * dt; const n = Math.max(1, Math.ceil(dt / 0.0125)), h = dt / n, was = this.ground, S = this.p.y > 2.5 ? this.col.solids : null, rails = this.p.y > 1.5 ? this.col.rails : null, last = this.deck, deck = this.deck = S ? S.deck(this.p.x, -this.p.z, this.p.y) || (last && this.p.y > last.y - 0.5 && this.p.y < last.y + 5 ? last : null) : null; let g = false; // a push from something on the roof never sends us over the edge
    for (let k = 0; k < n; k++) { if (S) _was.copy(this.p); this.p.addScaledVector(this.v, h); this.col.capsule(this.p, R, H, _o); rails?.capsule(this.p, R, H, _o3); if (S) { S.keepOut(_was, this.p, 0.25, H); if (deck) { S.fence(deck, this.p); if (this.through(_was, this.p, 0.9)) this.p.copy(_was); } } if (_o.ground) { g = true; if (this.v.y < 0) { this.drop = Math.max(this.drop || 0, -this.v.y); this.v.y = -1.2; } } else if (_o.dy < -1e-4 && this.v.y > 0) this.v.y = 0; if (was && !(this.up > 0) && a > 0.1 && _o.dx * mx + _o.dz * mz < -0.3 * this.speed * h) this.climb(mx, mz); }
    if (this.up > 0) { this.up -= dt; if (this.p.y < this.upY) { this.p.y = this.upY; this.v.y = 0; } g = true; }
    if (!g && was && this.v.y < 0) { const f = this.col.height(this.p.x, this.p.z, this.p.y + 0.3); if (this.p.y - f < 0.32) { this.p.y = f; g = true; this.v.y = -1.2; } } // stay glued to stairs going down
    if (g && !this.ground && this.v.y <= 0) { this.on.land?.(this.drop); this.drop = 0; } this.ground = g; if (this.p.y > -20) { const B = 460; this.p.x = clamp(this.p.x, -240, 240); this.p.z = clamp(this.p.z, -B, B); } if (this.p.y < -60) this.place(-0.5, -98, 270);
    if (g && this.speed > 0.4) { this.stride += this.speed * dt; const L = i.run ? 1.25 : 0.78; if (this.stride > L) { this.stride -= L; this.on.step?.(i.run); } this.bob += this.speed * dt * (i.run ? 2.5 : 4.0); } if (this.speed > 0.3) this.face += wrap(Math.atan2(-this.v.z, this.v.x) - this.face) * (1 - Math.exp(-11 * dt));
    this.eyeY = damp(this.eyeY, this.p.y + EYE, Math.abs(this.p.y + EYE - this.eyeY) > 1 ? 60 : this.up > 0 ? 10 : 16, dt); const amp = this.noBob ? 0 : 0.016 * Math.min(1, this.speed / 2.7); this.head(_p.set(this.p.x, this.eyeY + Math.sin(this.bob) * amp, this.p.z), dt, i.run && this.speed > 4 ? 72 : 66);
  }
  /** Did the move from a to b pass through a surface, h above the feet? */
  through(a, b, h) { _w.copy(b).sub(a); const l = _w.length(); if (l < 1e-4) return false; _q.copy(a).y += h; return this.col.ray(_q, _w.divideScalar(l), l) < l; }
  /** Come down from the air to stand at (e, n, h): across first, then down. */
  land(e, n, h, T) { this.glide = { from: this.cam.position.clone(), to: new THREE.Vector3(e, h, -n), t: 0, T }; }
  descend(dt) {
    const g = this.glide, A = g.from, B = g.to; g.t = Math.min(1, g.t + dt / g.T); const u = smooth(0, 0.7, g.t), w = smooth(0.12, 1, g.t); this.p.set(lerp(A.x, B.x, u), lerp(A.y, B.y + EYE, w), lerp(A.z, B.z, u)); this.pitch = damp(this.pitch, clamp(this.pitch, -0.12, 0.35), 3, dt); this.cam.position.copy(this.p); this.aim(dt, 66); this.speed = 0;
    if (g.t === 1) { this.setMode('walk'); this.p.copy(B); this.eyeY = B.y + EYE; this.ground = true; this.camD = 0.6; this.on.land?.(); this.on.down?.(); }
  }
  /** Step up onto a kerb, plinth or platform in the way, if there is room to stand on it. */
  climb(mx, mz) {
    for (const d of [R + 0.05, R + 0.18]) { const x = this.p.x + mx * d, z = this.p.z + mz * d, f = this.col.height(x, z, this.p.y + STEP + 0.04), rise = f - this.p.y; if (rise < 0.06 || rise > STEP) continue; this.col.capsule(_q.set(x, f + 0.03, z), R - 0.02, H, _o2); if (Math.hypot(_o2.dx, _o2.dz) < 0.02 && _o2.dy < 0.03) { this.up = Math.min(0.5, (R + 0.12) / Math.max(0.6, this.speed)); this.upY = f + 0.005; return; } }
  }
  aim(dt, fov) { const c = this.cam; fov = this.photoFov || fov + this.base - 66; c.rotation.set(this.lookPitch, this.lookYaw - Math.PI / 2, 0, 'YXZ'); this.fov = damp(this.fov, fov, 6, dt); if (Math.abs(c.fov - this.fov) > 0.01) { c.fov = this.fov; c.updateProjectionMatrix(); } }
  head(e, dt, fov) {
    const c = this.cam; if (!this.third) { c.position.copy(e); return this.aim(dt, fov); }
    _f.set(Math.cos(this.lookYaw) * Math.cos(this.lookPitch), Math.sin(this.lookPitch), -Math.sin(this.lookYaw) * Math.cos(this.lookPitch)); _w.set(Math.sin(this.lookYaw), 0, Math.cos(this.lookYaw)); _q.copy(e); _q.y += 0.12; _q.addScaledVector(_w, 0.42 * Math.min(1, this.camD / 2)); const back = _f.clone().negate(), hit = Math.min(this.dist, this.col.ray(_q, back, this.dist + 0.3) - 0.28); this.camD = hit < this.camD ? Math.max(0.25, hit) : damp(this.camD, Math.max(0.25, hit), 5, dt); c.position.copy(_q).addScaledVector(back, this.camD); if (c.position.y < this.p.y + 0.15) c.position.y = this.p.y + 0.15; this.aim(dt, fov);
  }
  drive(dt, k) {
    k.update(dt, this.in); this.p.copy(k.p); this.speed = Math.abs(k.s); const turn = wrap(k.yaw - (this.kyaw ?? k.yaw)); this.yaw += turn; this.lookYaw += turn; this.kyaw = k.yaw;
    if (Math.abs(k.s) > 1 && performance.now() - (this.looked || 0) > 1400) { this.yaw += wrap(k.yaw - this.yaw) * (1 - Math.exp(-1.6 * dt)); this.pitch = damp(this.pitch, this.third ? -0.12 : -0.05, 1.5, dt); }
    const s = Math.sin(k.yaw), c = Math.cos(k.yaw); if (this.third) { const d = this.dist; this.dist = k.back || 5.2; this.head(_p.set(k.p.x, k.p.y + (k.top || 1.55), k.p.z), dt, 66 + Math.min(8, this.speed * 0.8)); this.dist = d; } else { const [ex, ey, ez] = k.eye || EYES; _p.set(k.p.x + c * ex + s * ez, k.p.y + ey + k.jolt, k.p.z - s * ex + c * ez); this.cam.position.copy(_p); this.aim(dt, 68 + Math.min(6, this.speed * 0.6)); }
  }
}
