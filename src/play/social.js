import { DO } from '../world/pose.js';

const R = Math.random;

/** Small everyday reactions to the visitor: a greeting, a remark when stared at, bumped, passed at a run or honked at. */
export class Social {
  constructor(app) { this.app = app; this.t = 0; this.next = 4; this.mem = new WeakMap(); this.gz = null; this.gt = 0; this.n = 0; }
  of(p) { let m = this.mem.get(p); if (!m) this.mem.set(p, (m = { hey: -99, stare: -99, bump: -99, run: -99, horn: -99 })); return m; }
  free(p) { const A = this.app; return !p.sp && !p.rag && !p.sh && !p.hurt && !p.see && !p.rider && !p.off_ && !p.me && p.ctl !== 1 && A.talk.p !== p && !A.chatter.G.some((g) => g.on && g.p.includes(p)); }
  /** Turn to a spot, do something with the hands for a while and say a line. */
  react(p, group, k, sec = 2, x, y) { const P = this.app.player.p; p.hail = sec + 1; if (!p.S && p.ctl === undefined && !p.seat && ![1, 23].includes(p.pose)) p.see = { x: x ?? P.x, y: y ?? -P.z, t: sec, d: 0.05, k }; const s = this.app.brawl.say(p, group); if (s) this.next = this.t + 5 + R() * 7; return s; }
  update(dt) {
    this.t += dt; const A = this.app, P = A.player; if (A.state !== 'play' || A.talk.p || A.games.now || A.ui.mapEl || (this.n = (this.n + 1) % 4)) return; dt *= 4; const L = A.W.people.close || []; if (P.mode !== 'walk') { this.gz = null; if (P.mode === 'fly' && P.p.y > 5 && P.p.y < 40) this.flying(); return; }
    const cx = Math.cos(P.yaw), sy = Math.sin(P.yaw), run = P.speed > 3.8; let look = null, ld = 3.2;
    for (const p of L) {
      if (p.me || Math.abs((p.S ? p.gy ?? 0 : p.h || 0) - P.p.y) > 1.3) continue; const dx = p.wx - P.p.x, dy = p.wy + P.p.z, d = Math.hypot(dx, dy) || 1, f = (dx * cx + dy * sy) / d, m = this.of(p);
      if (d < 0.6 && (P.speed > 0.7 || Math.abs(P.in.y) + Math.abs(P.in.x) > 0.3) && f > 0.2 && this.t - m.bump > 7 && this.free(p)) { m.bump = m.hey = this.t; this.react(p, 'n-bump', DO.shrug, 1.8); return; }
      if (run && d < 2.4 && this.t > this.next && this.t - m.run > 40 && R() < 0.12 && this.free(p)) { m.run = m.hey = this.t; this.react(p, 'n-run', DO.laugh, 1.8); return; }
      if (f > 0.93 && d < ld) { ld = d; look = p; }
      // somebody you walk up to looks up and says hello
      if (!run && d < 2.7 && f > 0.75 && this.t > this.next && this.t - m.hey > 90 && !p.guard && !p.cook && !p.old && this.free(p)) { m.hey = this.t; if (p.seed * 19 % 1 < 0.6) { this.react(p, 'n-hey', DO.wave, 1.6); return; } p.hail = 2.5; }
    }
    if (look && look === this.gz && P.speed < 0.3) { this.gt += dt; if (this.gt > 5.5) { const m = this.of(look); this.gt = 0; if (this.t - m.stare > 45 && !look.guard && !look.cook && this.free(look)) { m.stare = this.t; this.react(look, 'n-stare', DO.shrug, 2.4); } } } else { this.gz = look; this.gt = 0; }
  }
  flying() { if (this.t < (this.fl || 0)) return; this.fl = this.t + 45; const P = this.app.player.p, p = this.nearest(P.x, -P.z, 24, (q) => q.vo === 'm'); if (p) this.react(p, 'n-fly', DO.point, 3); }
  nearest(x, y, r, ok = () => true) { let b = null; const F = this.app.W.people.fn; for (const p of this.app.W.people.a) { if (p.fn !== F || p.guard || p.wx === undefined || !ok(p)) continue; const d = Math.hypot(p.wx - x, p.wy - y); if (d < r && this.free(p)) { r = d; b = p; } } return b; }
  /** A horn at (x, y) pointing along yaw: whoever is in front has an opinion about it. */
  horn(x, y, yaw) { const c = Math.cos(yaw), s = Math.sin(yaw), p = this.nearest(x + c * 6, y + s * 6, 8, (q) => this.t - this.of(q).horn > 12); if (!p) return; this.of(p).horn = this.t; setTimeout(() => { if (this.free(p)) this.react(p, 'n-horn', DO.shrug, 2, x, y); }, 350 + R() * 300); }
  /** Loud music coming past. */
  music(x, y) { if (this.t < (this.mu || 0)) return; this.mu = this.t + 25; const p = this.nearest(x, y, 11); if (p) this.react(p, 'n-music', p.vo === 'm' ? DO.dance : DO.shrug, p.vo === 'm' ? 5 : 2, x, y); }
}
