/**
 * Picks the graphics level that keeps the picture moving smoothly. Levels are a preset (tier) and a share of its
 * resolution (rs). A cheaper level stays only if it really is faster: when the processor, a battery saver or another
 * program is what limits the frame rate, a coarser picture would look worse and gain nothing.
 */
const SLOW = 28, FAST = 18.5, FLOOR = 0.7, key = (tier, rs) => tier * 10 + Math.round(rs * 10);
export class Pace {
  constructor(tier, top) { this.reset(tier, top); }
  /** Start at `tier`, never go above `top`. */
  reset(tier, top = tier) { this.tier = tier; this.top = top; this.rs = 1; this.wait = 2; this.test = ''; this.base = null; this.quiet = 0; this.rest = 60; this.good = 0; this.bans = new Map(); }
  /** ms: average time of a frame since the last call, t: seconds. True when the level changed. */
  step(ms, t) {
    if (this.wait > 0) { this.wait--; return false; }
    if (this.test) return this.judge(ms, t);
    if (ms < FAST) return this.up(t);
    this.good = 0; if (ms <= SLOW || t < this.quiet) return false;
    this.base = { tier: this.tier, rs: this.rs, ms };
    if (this.rs > FLOOR + 0.02) return this.go(this.tier, FLOOR, 'size');
    return this.tier > 0 && this.go(this.tier - 1, 0.9, 'tier');
  }
  go(tier, rs, test = '') { this.wait = tier === this.tier ? 1 : 2; this.tier = tier; this.rs = Math.round(rs * 10) / 10; this.test = test; this.good = 0; return true; }
  /** Was the last change worth it? */
  judge(ms, t) {
    const b = this.base, k = this.test; this.test = '';
    if (k === 'up') { if (ms < 22) return false; this.ban(this.tier, this.rs, t); return this.go(b.tier, b.rs); }
    if (ms < b.ms * 0.88) {
      this.ban(b.tier, b.rs, t); if (k === 'tier' || ms > 25) return false;
      const s = (b.ms - ms) / (b.rs * b.rs - FLOOR * FLOOR), rs = Math.floor(Math.sqrt(FLOOR * FLOOR + (25 - ms) / s) * 10 + 0.01) / 10; /* the largest picture that should still be smooth */
      return rs > FLOOR && this.go(this.tier, Math.min(rs, b.rs - 0.1));
    }
    if (this.tier > 0) return this.go(this.tier - 1, b.rs, 'tier');
    this.quiet = t + this.rest; this.rest = Math.min(this.rest * 2, 1200); return this.go(b.tier, b.rs); /* nothing helps, so keep the better picture */
  }
  /** Leave a level that was too slow alone for a while, longer each time. */
  ban(tier, rs, t) { const k = key(tier, rs), n = this.bans.get(k)?.n || 0; this.bans.set(k, { n: n + 1, t: t + 45 * 2 ** Math.min(n, 5) }); }
  banned(tier, rs, t) { return (this.bans.get(key(tier, rs))?.t || 0) > t; }
  /** Resolution first, then, after a few seconds without trouble, the next preset on trial. */
  up(t) {
    if (this.rs < 0.99) return !this.banned(this.tier, this.rs + 0.1, t) && this.go(this.tier, this.rs + 0.1);
    if (++this.good < 3 || this.tier >= this.top || this.banned(this.tier + 1, 0.8, t)) return false;
    this.base = { tier: this.tier, rs: this.rs }; return this.go(this.tier + 1, 0.8, 'up');
  }
}
