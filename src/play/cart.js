import * as THREE from 'three';
import { Builder } from '../engine/geo.js';
import { cart, cartWheel } from '../world/vehicles.js';
import { clamp, lerp } from '../engine/util.js';

const _o = {}, _a = new THREE.Vector3(), _b = new THREE.Vector3();
/** Drivable campus cart: bicycle steering, two bumper spheres against the world. */
export class Cart {
  constructor(M, col, e, n, deg) {
    this.col = col; this.p = new THREE.Vector3(e, 0.02, -n); this.yaw = deg * Math.PI / 180; this.s = 0; this.steer = 0; this.roll = 0; this.jolt = 0; this.hit = 0; const g = this.g = new THREE.Group(), b = new Builder('cart'); cart(b, { noWheels: true }); g.add(b.build(M)); this.w = [];
    for (const [x, s] of [[0.88, 1], [0.88, -1], [-0.85, 1], [-0.85, -1]]) { const w = new Builder('wheel'); cartWheel(w, s); const o = new THREE.Group(), i = new THREE.Group(); i.add(w.build(M)); o.add(i); o.position.set(x, 0.23, s * 0.56); g.add(o); this.w.push([o, i, x > 0]); } for (const m of [...g.children]) m.traverse?.((q) => { q.matrixAutoUpdate = true; }); this.sync(0);
  }
  update(dt, i) {
    const t = i ? i.y : 0, st = i ? -i.x : 0, V = i && i.run ? 9 : 6.2; if (t * this.s < -0.05 || (i && i.up > 0)) this.s = lerp(this.s, 0, 1 - Math.exp(-4.5 * dt)); else if (t) this.s = clamp(this.s + t * 3.4 * dt * (1 - Math.abs(this.s) / (t > 0 ? V + 1 : 3.2)), -2.8, V); else this.s = lerp(this.s, 0, 1 - Math.exp(-0.9 * dt)); if (Math.abs(this.s) < 0.02 && !t) this.s = 0;
    this.steer = lerp(this.steer, st * 0.56 * (1 - Math.min(0.55, Math.abs(this.s) * 0.06)), 1 - Math.exp(-6 * dt)); const n = Math.max(1, Math.ceil(Math.abs(this.s) * dt / 0.08)), h = dt / n; this.hit = 0;
    for (let k = 0; k < n; k++) { this.yaw += this.s * Math.tan(this.steer) / 1.73 * h; const c = Math.cos(this.yaw), s = -Math.sin(this.yaw); this.p.x += c * this.s * h; this.p.z += s * this.s * h; let X = 0, Z = 0; for (const f of [0.72, -0.62]) { _a.set(this.p.x + c * f, this.p.y + 0.34, this.p.z + s * f); _b.copy(_a); this.col.capsule(_a, 0.62, 1.5, _o); const dx = _a.x - _b.x, dz = _a.z - _b.z, m = Math.hypot(dx, dz); if (m > 0.004) { X += dx; Z += dz; this.hit = Math.max(this.hit, Math.abs((dx * c + dz * s) / m)); } } this.p.x += X; this.p.z += Z; if (this.hit > 0.3) this.s *= 1 - Math.min(0.9, this.hit * 8 * h * 10); }
    const c = Math.cos(this.yaw), s = -Math.sin(this.yaw), hf = this.col.height(this.p.x + c * 0.88, this.p.z + s * 0.88, this.p.y + 0.5), hb = this.col.height(this.p.x - c * 0.85, this.p.z - s * 0.85, this.p.y + 0.5), y = (hf + hb) / 2 + 0.02, j = this.p.y; this.p.y = lerp(this.p.y, y, 1 - Math.exp(-14 * dt)); this.tilt = lerp(this.tilt || 0, Math.atan2(hf - hb, 1.73), 1 - Math.exp(-10 * dt)); this.jolt = lerp(this.jolt, clamp((this.p.y - j) * 0.4, -0.03, 0.03), 0.4); this.p.x = clamp(this.p.x, -240, 240); this.p.z = clamp(this.p.z, -460, 460); this.sync(this.s * dt);
  }
  sync(d) { this.roll -= d / 0.23; this.g.position.copy(this.p); this.g.rotation.set(0, this.yaw, this.tilt || 0, 'YXZ'); for (const [o, i, f] of this.w) { if (f) o.rotation.y = this.steer; i.rotation.z = this.roll; } }
}
