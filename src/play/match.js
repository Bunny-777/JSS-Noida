import { pace } from '../world/people.js';
import { clamp } from '../engine/util.js';
import { Ball } from '../world/extras.js';

const HOME = [[-30.6, 0], [-17, -9], [-18, 9], [-5, -8], [-3, 7]]; // keeper, two defenders, two forwards: along and across the pitch
const near = (a, x, y) => Math.hypot(a.x - x, a.y - y), turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

/** A friendly five-a-side on the main ground. It uses the same ball as the visitor, so anyone can walk on and join. */
export class Football {
  constructor(players, ball) { this.ball = ball; this.P = players; this.c = [0, 12.2]; this.L = 32.8; this.W = 23; this.idle = 0; this.last = 0; players.forEach((p, i) => { const s = i < 5 ? 1 : -1, h = HOME[i % 5]; Object.assign(p, { s, i: i % 5, hx: h[1], hy: h[0], x: h[1] * s, y: this.c[1] + h[0] * s, vx: 0, vy: 0, cd: 0, top: 5 + (i * 0.37 % 1) * 1.1, h: 0.03, hd: s > 0 ? 1.57 : -1.57 }); }); }
  kick(p, tx, ty, sp, up) { const b = this.ball, bx = b.p.x, by = -b.p.z, d = Math.hypot(tx - bx, ty - by) || 1; b.v.set((tx - bx) / d * sp, up, -(ty - by) / d * sp); b.rest = false; p.cd = 0.55; this.idle = 0; this.last = p.s; this.on?.(bx, by, sp); }
  touch(p) {
    const b = this.ball, bx = b.p.x, by = -b.p.z, gy = this.c[1] + this.L * p.s, gd = Math.abs(gy - by), foes = this.P.filter((q) => q.s !== p.s && !q.off_), press = Math.min(...foes.map((q) => near(q, bx, by))), R = Math.random;
    if (p.i === 0) return this.kick(p, bx + (R() - 0.5) * 22, by + p.s * 20, 14 + R() * 3, 4.5);
    if (gd < 17 && Math.abs(bx) < 13) return this.kick(p, (R() - 0.5) * 8.2, gy, 13 + R() * 5, 1 + R() * 2.6);
    if (press < 2.6 || R() < 0.22) {
      let best = null, bs = -1e9; for (const q of this.P) { if (q.s !== p.s || q === p || !q.i || q.off_) continue; const d = near(q, bx, by), open = Math.min(...foes.map((f) => near(f, q.x, q.y))), s = (q.y - by) * p.s * 0.7 + open * 1.1 - Math.abs(d - 12) * 0.5 + R() * 4; if (s > bs) { bs = s; best = q; } }
      const d = near(best, bx, by); return this.kick(p, best.x + best.vx * 0.7, best.y + best.vy * 0.7 + p.s * 1.5, clamp(d * 0.95 + 3.4, 6, 16), d > 15 ? 3.2 : 0.5);
    }
    const f = foes.reduce((a, q) => (near(q, bx, by) < near(a, bx, by) ? q : a)), side = f.x > bx ? -1 : 1; this.kick(p, bx * 0.86 + side * (press < 6 ? 3 : 0.6), by + p.s * 6, Math.hypot(p.vx, p.vy) * 0.8 + 3, 0.25); p.cd = 0.3;
  }
  update(dt) {
    const b = this.ball, bx = b.p.x, by = -b.p.z, c = this.c, gl = by - c[1]; this.idle += dt;
    if (Math.abs(gl) > this.L + 0.2 && Math.abs(bx) < 3.7 && b.p.y < 2.5 && !this.goal) { this.goal = 2.4; this.scored?.(Math.sign(gl)); } // in the net
    if (this.goal) { if (Math.abs(gl) > this.L + 1.5) { b.v.x *= 0.7; b.v.z = 0; } this.goal -= dt; if (this.goal <= 0) this.reset(); } else if (this.idle > 9 || Math.abs(bx) > this.W + 16 || Math.abs(gl) > this.L + 14) this.reset();
    const lead = clamp(Math.hypot(b.v.x, b.v.z) * 0.06, 0, 0.7), px = bx + b.v.x * lead, py = by - b.v.z * lead, ch = {}; for (const s of [1, -1]) { let bd = 1e9; for (const p of this.P) if (p.s === s && p.i && !p.off_) { const d = near(p, px, py) * (p.ch ? 0.82 : 1); if (d < bd) { bd = d; ch[s] = p; } } }
    for (const p of this.P) {
      if (p.off_) continue; if (p.al > 0) { p.at += dt; if (p.at > p.al) { p.al = 0; p.pose = 0; } }
      p.ch = ch[p.s] === p; let tx, ty, top = 3.2;
      if (this.goal) { tx = p.hx * p.s; ty = c[1] + p.hy * p.s * 0.95; top = 2; } else if (p.i === 0) { const g = c[1] - this.L * p.s, close = Math.abs(by - g) < 9 && Math.abs(bx) < 9; tx = close ? px : clamp(bx * 0.3, -2.8, 2.8); ty = close ? py : g + p.s * 1.4; top = close ? 5 : 2.6; }
      else if (p.ch) { tx = px - p.s * 0 ; ty = py - p.s * 0.35; top = p.top; } else { tx = clamp(p.hx * p.s * 1.1 + bx * 0.4, -this.W, this.W); ty = c[1] + clamp(p.hy * p.s * 0.72 + gl * 0.62 + p.s * (this.last === p.s ? 5 : -2), -this.L + 5, this.L - 5); }
      const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), v = d < 0.35 ? 0 : Math.min(top, d * 1.7), ax = (d ? dx / d * v : 0) - p.vx, ay = (d ? dy / d * v : 0) - p.vy, al = Math.hypot(ax, ay), m = Math.min(al, 8.5 * dt); if (al > 1e-4) { p.vx += ax / al * m; p.vy += ay / al * m; }
      for (const q of this.P) if (q !== p) { const ex = p.x - q.x, ey = p.y - q.y, l = Math.hypot(ex, ey); if (l < 0.85 && l > 1e-3) { p.x += ex / l * (0.85 - l) * 0.3; p.y += ey / l * (0.85 - l) * 0.3; } }
      p.x += p.vx * dt; p.y += p.vy * dt; const s = Math.hypot(p.vx, p.vy); p.hd = turn(p.hd, s > 0.5 ? Math.atan2(p.vy, p.vx) : Math.atan2(by - p.y, bx - p.x), Math.min(1, dt * 7)); p.deg = p.hd * 57.2958; p.w = s < 1.7 ? s / 1.5 : 1 + clamp((s - 1.7) / 3.4, 0, 1) * 0.95; p.ph += s * dt * pace(p, p.w);
      p.cd -= dt; if (!this.goal && p.cd <= 0 && b.p.y < (p.i ? 0.95 : 2.2) && near(p, bx, by) < (p.i ? 0.72 : 1.1)) this.touch(p);
    }
  }
  reset() { const b = this.ball; this.goal = 0; this.idle = 0; b.p.set((Math.random() - 0.5) * 4, 0.4, -this.c[1] + (Math.random() - 0.5) * 4); b.v.set(0, 0, 0); b.rest = false; }
}

/** Four friends taking turns at the hoop: hold, shoot, swish, bounce to the next. */
export class Hoops {
  constructor(players, col) {
    const T = -69 * Math.PI / 180, at = (x, z) => [80.8 + x * Math.cos(T) + z * Math.sin(T), -3.5 + x * Math.sin(T) - z * Math.cos(T)]; this.h = at(12.78, 0); this.P = players; this.ball = new Ball('basket', this.h[0], this.h[1], col); this.i = 0; this.t = 0;
    [[8.3, 0.3], [9.4, -4.1], [9.9, 4.3], [6.1, 2.6]].forEach(([x, z], i) => { const p = players[i], q = at(x, z); Object.assign(p, { x: q[0], y: q[1], h: 0.07, w: 0, hd: Math.atan2(this.h[1] - q[1], this.h[0] - q[0]) }); p.deg = p.hd * 57.2958; });
  }
  update(dt) {
    this.t += dt; const P = this.P, a = P[this.i], b = P[(this.i + 1) % P.length], H = this.h, m = this.ball.mesh, t = this.t, d = near(a, H[0], H[1]); let e, n, y;
    if (t < 1.5) { e = a.x + Math.cos(a.hd) * 0.36; n = a.y + Math.sin(a.hd) * 0.36; y = 1.22 + (t > 1.2 ? (t - 1.2) * 2.4 : 0); } else if (t < 2.6) { const k = (t - 1.5) / 1.1; e = a.x + Math.cos(a.hd) * 0.36 * (1 - k) + (H[0] - a.x) * k; n = a.y + Math.sin(a.hd) * 0.36 * (1 - k) + (H[1] - a.y) * k; y = 1.95 + (3.12 - 1.95) * k + 4 * (1.1 + d * 0.06) * k * (1 - k); }
    else if (t < 3.35) { const k = t - 2.6; e = H[0]; n = H[1]; y = Math.max(0.19, 3.12 - 1.2 * k - 4.9 * k * k); } else if (t < 4.75) { const k = (t - 3.35) / 1.4, tx = b.x + Math.cos(b.hd) * 0.36, ty = b.y + Math.sin(b.hd) * 0.36, u = k * 2, f = u % 1; e = H[0] + (tx - H[0]) * k; n = H[1] + (ty - H[1]) * k; y = u < 1 ? 0.19 + 4 * 0.95 * f * (1 - f) : 0.19 + f * 1.03 + 4 * 0.3 * f * (1 - f); } else { this.t = 0; this.i = (this.i + 1) % P.length; return; }
    const w = m.position, r = Math.hypot(e - w.x, -n - w.z); m.rotation.x += r * 5; m.rotation.z += dt * 2; w.set(e, y, -n); P.forEach((p, i) => { p.pose = (i === this.i && t < 1.35) || (i === (this.i + 1) % P.length && t > 4.3) ? 5 : 0; });
  }
}
