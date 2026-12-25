import * as THREE from 'three';
import { clamp, lerp } from '../engine/util.js';

const SPEC = { // cruising speed, speed with Shift, pull, camera distance
  swift: [9, 18, 4.6, 6], city: [9, 19, 4.6, 6.4], punch: [9, 18, 4.3, 6.4], thar: [8.5, 17, 4, 6.4], scorpio: [8.5, 18, 4, 6.8], fortuner: [9, 19, 4.4, 7.2], auto: [7, 12, 3.2, 5.4], bullet: [8, 17, 4.2, 4.4], scooty: [7, 13, 3.6, 4],
}, GEARS = [0, 4, 8, 12.5, 18, 26], _o = {}, _a = new THREE.Vector3(), _b = new THREE.Vector3();

/** A car or scooty with the visitor at the wheel. Works on one entry of W.cars and answers like Cart. */
export class Ride {
  constructor(v, W, on = {}) {
    const I = this.I = W.cars.info[v.k]; this.v = v; this.W = W; this.on = on; this.two = !!I.two; this.spec = SPEC[v.k]; this.p = new THREE.Vector3(v.e, v.h, -v.n); this.yaw = v.yaw; this.s = 0; this.steer = 0; this.jolt = 0; this.pull = 0; this.wb = I.ax[0] - I.ax[1]; this.back = this.spec[3]; this.top = this.two ? 1.6 : I.H + 0.1; this.eye = this.two ? [-0.38, 1.5, 0] : [I.eye[0], I.eye[1] + 0.05, I.eye[2] ?? 0.36]; this.side = I.W / 2 + 0.42; v.busy = 1; v.lean = 0; for (const b of W.cars.bays) if (b.v === v) b.v = null;
  }
  update(dt, i) {
    const I = this.I, [V0, V1, pull] = this.spec, t = i ? i.y : 0, V = i?.run ? V1 : V0, was = this.s; if (t * this.s < -0.05 || (i && i.up > 0)) this.s = this.s > 0 ? Math.max(0, this.s - 9 * dt) : Math.min(0, this.s + 9 * dt); else if (t) this.s = t > 0 ? (this.s < V ? Math.min(V, this.s + t * pull * dt * (1.15 - this.s / (V + 2))) : Math.max(V, this.s - 3 * dt)) : Math.max(-3.4, this.s + t * 3 * dt); else this.s = Math.abs(this.s) < 0.05 ? 0 : this.s - Math.sign(this.s) * Math.min(Math.abs(this.s), (0.5 + Math.abs(this.s) * 0.12) * dt); this.pull = lerp(this.pull, Math.max(0, t), 1 - Math.exp(-6 * dt));
    const max = Math.min(0.6, Math.atan(6.4 * this.wb / Math.max(0.1, this.s * this.s))); this.steer = lerp(this.steer, (i ? -i.x : 0) * max, 1 - Math.exp(-(this.two ? 5 : 4.5) * dt)); this.people(dt);
    const n = Math.max(1, Math.ceil(Math.abs(this.s) * dt / 0.08)), h = dt / n, F = this.two ? [0.5, -0.5] : [I.L / 2 - I.W / 2, 0, I.W / 2 - I.L / 2], r = this.two ? 0.34 : I.W / 2 - 0.03; let hit = 0;
    for (let k = 0; k < n; k++) {
      this.yaw += this.s * Math.tan(this.steer) / this.wb * h; const c = Math.cos(this.yaw), s = -Math.sin(this.yaw); this.p.x += c * this.s * h; this.p.z += s * this.s * h; let X = 0, Z = 0;
      for (const f of F) {
        _a.set(this.p.x + c * f, this.p.y + 0.34, this.p.z + s * f); _b.copy(_a); this.W.col.capsule(_a, r, Math.max(1.5, r * 2 + 0.1), _o); let dx = _a.x - _b.x, dz = _a.z - _b.z;
        for (const q of this.W.cars.list) { const ex = _b.x - q.e, ez = _b.z + q.n; if (q === this.v || ex * ex + ez * ez > 20) continue; const J = this.W.cars.info[q.k], C = Math.cos(q.yaw), S = Math.sin(q.yaw), x = ex * C - ez * S, y = -ez * C - ex * S, qx = clamp(x, -J.L / 2, J.L / 2), qy = clamp(y, -J.W / 2, J.W / 2), ux = x - qx, uy = y - qy, d = Math.hypot(ux, uy); if (d < r && d > 1e-4) { const g = (r - d) / d; dx += (ux * C - uy * S) * g; dz -= (ux * S + uy * C) * g; } } // other vehicles
        const m = Math.hypot(dx, dz); if (m > 0.004) { X += dx; Z += dz; hit = Math.max(hit, Math.abs((dx * c + dz * s) / m)); }
      }
      this.p.x += X; this.p.z += Z; if (hit > 0.3) this.s *= 1 - Math.min(0.9, hit * 60 * h);
    }
    if (hit > 0.4 && Math.abs(was) > 1.5 && !(this.bumped > 0)) { this.bumped = 0.8; this.on.bump?.(Math.abs(was)); } if (this.bumped > 0) this.bumped -= dt;
    const c = Math.cos(this.yaw), s = -Math.sin(this.yaw), A = this.wb / 2, hf = this.W.col.height(this.p.x + c * A, this.p.z + s * A, this.p.y + 0.5), hb = this.W.col.height(this.p.x - c * A, this.p.z - s * A, this.p.y + 0.5), y0 = this.p.y, lat = this.s * this.s * Math.tan(this.steer) / this.wb, acc = (this.s - was) / Math.max(dt, 1e-3);
    this.p.y = lerp(this.p.y, Math.min(this.p.y + 0.5, (hf + hb) / 2), 1 - Math.exp(-12 * dt)); this.squat = lerp(this.squat || 0, clamp(acc * 0.0045, -0.04, 0.03), 1 - Math.exp(-6 * dt)); this.tilt = lerp(this.tilt || 0, clamp(Math.atan2(hf - hb, this.wb), -0.3, 0.3), 1 - Math.exp(-10 * dt)); this.lean = lerp(this.lean || 0, this.two ? (Math.abs(this.s) < 0.3 && !i ? -0.15 : -Math.atan(lat / 9.8)) : clamp(lat * 0.007, -0.05, 0.05), 1 - Math.exp(-7 * dt)); this.jolt = lerp(this.jolt, clamp((this.p.y - y0) * 0.4, -0.03, 0.03), 0.4);
    this.p.x = clamp(this.p.x, -240, 240); this.p.z = clamp(this.p.z, -460, 460); this.sync(dt);
  }
  sync(dt = 0) { const v = this.v; v.e = this.p.x; v.n = -this.p.z; v.h = this.p.y; v.yaw = this.yaw; v.tilt = (this.tilt || 0) + (this.squat || 0); v.lean = this.lean || 0; v.steer = this.steer; v.roll += this.s * dt / this.I.r; v.s = this.s; }
  /** Slowly: the car stops for people, and they complain. Fast: they fly off (and get up again). */
  people(dt) {
    if (this.scold > 0) this.scold -= dt; if (Math.abs(this.s) < 0.2) return; const I = this.I, P = this.W.people, c = Math.cos(this.yaw), s = Math.sin(this.yaw), d = Math.sign(this.s), reach = I.L / 2 + 0.45 + this.s * this.s / 17;
    for (const p of P.a) { if (p.fn !== P.fn || p.me || p.rider || p.D > 40) continue; const dx = p.wx - this.p.x, dy = p.wy + this.p.z, x = (dx * c + dy * s) * d, y = dy * c - dx * s; if (x < 0 || x > reach || Math.abs(y) > I.W / 2 + 0.4) continue; const v = Math.abs(this.s); if (v > 3.2 && this.on.hit) { if (p.rag || p.sh?.[3] || x > I.L / 2 + 0.25 + v * dt * 1.5) continue; if (this.on.hit(p, c * d, s * d, v, y)) { this.s *= this.two ? 0.55 : 0.86; continue; } } this.s = d * Math.min(v, Math.sqrt(Math.max(0, 17 * (x - I.L / 2 - 0.45)))); if (v > 3 && !(this.scold > 0)) { this.scold = 5; p.hail = 2; this.on.scold?.(p); } }
  }
  /** What the engine is doing: { v, rpm 0..1, load, kind }. */
  engine() { const v = Math.abs(this.s); if (this.two) return { rpm: clamp(0.12 + v / 14, 0, 1), load: this.pull, two: 1 }; let g = 1; while (g < 5 && v > GEARS[g]) g++; const lo = GEARS[g - 1] * 0.62, hi = GEARS[g]; return { rpm: v < 0.3 && this.pull < 0.1 ? 0.08 : clamp(0.16 + 0.8 * (v - lo) / (hi - lo), 0.1, 1), load: this.pull, big: this.I.off }; }
  leave() { const v = this.v; v.busy = 0; v.steer = 0; v.tilt = this.tilt || 0; if (this.two) v.lean = -0.15; else v.lean = 0; this.s = 0; }
}
