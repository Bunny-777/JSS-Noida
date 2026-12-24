import { TALKS, LINES } from '../data/talks.js';
import { clamp, lerp } from '../engine/util.js';

const LINE = Object.fromEntries(LINES.map((l) => [l[0], l])), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), base = import.meta.env.BASE_URL + 'voice/';

/** Hindi voices in the world: recorded lines played from where the speaker stands, with a bubble and moving lips. */
export class Voices {
  constructor(app) { this.app = app; this.buf = new Map(); this.live = new Set(); this.a = new Float32Array(512); }
  get ctx() { const A = this.app.audio; return A.ok() ? A.ctx : null; }
  load(id) { if (!this.buf.has(id)) this.buf.set(id, fetch(`${base}${id}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then((b) => this.app.audio.ctx.decodeAudioData(b)).catch(() => { this.buf.delete(id); return null; })); return this.buf.get(id); }
  /** Someone says a recorded line. Resolves when they have finished. */
  async say(p, id, typed, en, vol = 1) {
    const b = this.ctx ? await this.load(id) : null, dur = b ? b.duration : 0.9 + typed.length * 0.055; if (this.live.has(p.sp)) this.stop(p); const s = p.sp = { p, t: 0, dur, done: null }; this.live.add(s); p.talk = 1; this.app.ui.bubble(typed, p, en, dur * 1000 + 500);
    if (b && this.ctx) { const c = this.ctx, n = s.src = c.createBufferSource(), g = c.createGain(), pan = s.pan = c.createPanner(), an = s.an = c.createAnalyser(); an.fftSize = 512; n.buffer = b; g.gain.value = 1.5 * vol; pan.panningModel = 'HRTF'; pan.distanceModel = 'inverse'; pan.refDistance = 2.6; pan.rolloffFactor = 1.5; pan.maxDistance = 60; this.place(s); n.connect(an); n.connect(g).connect(pan).connect(this.app.audio.out); n.start(); }
    return new Promise((r) => { s.done = r; });
  }
  line(p, id, vol) { const l = LINE[id]; return this.say(p, id, l[3], l[4], vol); }
  stop(p) { const s = p.sp; if (!s) return; try { s.src?.stop(); } catch { /* already over */ } this.end(s); this.app.ui.unbubble(p); }
  end(s) { this.live.delete(s); if (s.p.sp === s) { s.p.sp = null; s.p.talk = 0; s.p.voice = undefined; } s.done?.(); }
  place(s) { const p = s.p, P = s.pan.positionX; if (P) { P.value = p.wx ?? p.x; s.pan.positionY.value = 1.5 + (p.h > -10 ? p.h || 0 : 0); s.pan.positionZ.value = -(p.wy ?? p.y); } else s.pan.setPosition(p.wx, 1.5, -p.wy); }
  update(dt, cam) {
    const c = this.app.audio.ctx; if (c) { const L = c.listener, m = cam.matrixWorld.elements, p = cam.position; if (L.positionX) { L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z; L.forwardX.value = -m[8]; L.forwardY.value = -m[9]; L.forwardZ.value = -m[10]; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(-m[8], -m[9], -m[10], 0, 1, 0); } }
    for (const s of this.live) { s.t += dt; if (s.pan) this.place(s); if (s.an) { s.an.getFloatTimeDomainData(this.a); let q = 0; for (const v of this.a) q += v * v; s.p.voice = lerp(s.p.voice ?? 0, clamp(Math.sqrt(q / 512) * 6, 0, 1), 0.5); } if (s.t > s.dur + 0.12) this.end(s); }
  }
}

/** Groups of friends who talk when somebody comes close enough to hear them. */
export class Chatter {
  constructor(voices, groups) { this.v = voices; this.G = groups.map((g, i) => ({ ...g, wait: i % 5 * 0.8, last: [] })); this.busy = 0; }
  /** Which member says which part, so that voices fit: [members by speaker number] or null. */
  cast(g, t) { const who = [], used = new Set(); for (const [s, v] of t[2]) { if (who[s]) continue; const m = g.p.find((p) => !used.has(p) && p.vo === v); if (!m) return null; who[s] = m; used.add(m); } return who; }
  pick(g) { const T = TALKS.filter((t) => (t[1] === 'any' ? g.tag !== 'senior' || Math.random() < 0.4 : t[1] === g.tag) && !g.last.includes(t[0]) && !this.recent?.includes(t[0])).map((t) => [t, this.cast(g, t)]).filter((q) => q[1]); return T[Math.floor(Math.random() * T.length)]; }
  async run(g) {
    const q = this.pick(g); if (!q) { g.last = []; g.wait = 6; return; } const [t, who] = q; g.last = [t[0], ...g.last].slice(0, 5); this.recent = [t[0], ...(this.recent || [])].slice(0, 4); g.on = true; this.busy++;
    for (const [i, l] of t[2].entries()) { const p = who[l[0]]; if (g.far || g.off) break; g.speaker = p; if (!p.S && p.pose !== 1) { p.was ??= p.pose || 0; p.pose = 3; } await this.v.say(p, `${t[0]}-${i}`, l[3], l[4]); await new Promise((r) => setTimeout(r, 160 + Math.random() * 260)); }
    for (const p of g.p) { p.eyeing = null; if (p.was !== undefined) { if (!g.off) p.pose = p.was; delete p.was; } } g.on = false; g.speaker = null; this.busy--; g.wait = 7 + Math.random() * 12;
  }
  update(dt, e, n, quiet) {
    let best = null, bd = 17; for (const g of this.G) { const a = g.p[0], d = Math.hypot((a.wx ?? a.x) - e, (a.wy ?? a.y) - n); g.far = d > 30 || quiet; g.wait -= dt; if (g.on) { const s = g.speaker; for (const p of g.p) if (p !== s && s) p.eyeing = clamp(wrap(Math.atan2(s.wy - p.wy, s.wx - p.wx) - (p.wd || 0) * Math.PI / 180), -1.2, 1.2); if (g.far && s?.sp) this.v.stop(s); } else if (g.wait < 0 && d < bd && !g.off && a.D < 40 && g.p.every((p) => p.D !== undefined && p.rank <= this.v.app.W.people.k)) { best = g; bd = d; } }
    if (best && this.busy < 2 && !quiet) this.run(best);
  }
}
