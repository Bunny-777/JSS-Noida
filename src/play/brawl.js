import * as THREE from 'three';
import { Ragdolls } from './ragdoll.js';
import { DO } from '../world/pose.js';
import { LINES } from '../data/talks.js';
import { identity } from './talk.js';
import { clamp, lerp } from '../engine/util.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), R = Math.random, _v = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Euler();

/** A fist for the first-person view. */
function fist() {
  const g = new THREE.Group(), skin = new THREE.MeshStandardMaterial({ color: '#a9724c', roughness: 0.6 }), cloth = new THREE.MeshStandardMaterial({ color: '#c0604b', roughness: 0.95 }), add = (geo, m, x, y, z) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); g.add(q); return q; };
  add(new THREE.CapsuleGeometry(0.036, 0.2, 6, 14).rotateX(Math.PI / 2), skin, 0, 0, 0.14); add(new THREE.CylinderGeometry(0.056, 0.066, 0.26, 16).rotateX(Math.PI / 2), cloth, 0, 0, 0.32); add(new THREE.SphereGeometry(0.044, 16, 12).scale(1, 0.95, 0.9), skin, 0, 0, 0);
  for (let i = 0; i < 4; i++) add(new THREE.CapsuleGeometry(0.0125, 0.024, 5, 10), skin, -0.031 + i * 0.0205, -0.002, -0.037 + Math.abs(i - 1.2) * 0.003); add(new THREE.CapsuleGeometry(0.013, 0.034, 5, 10).rotateZ(1.1), skin, -0.018, -0.028, -0.034); g.visible = false; return g;
}

/** Shoving, carrying and bumping into people, and what they and everybody around make of it. */
export class Brawl {
  constructor(app) {
    this.app = app; const W = this.W = app.W, D = this.dolls = new Ragdolls(W.people.crew, W.col, W.cars); this.t = 0; this.cool = 0; this.at = 9; this.told = -99; this.count = 0; this.mad = []; this.last = {}; this.held = null; this.fist = fist(); app.scene.add(this.fist); W.outdoor.push(this.fist);
    D.on = { thud: (p, v) => { const d = this.far(p); if (d < 40) app.audio.fall(Math.min(1, v / 7) / (1 + d * 0.12)); }, up: (p, e, n, deg, h, doll) => (p.me ? this.stood(e, n, deg, h) : this.rose(p, e, n, deg, h, doll)) }; setTimeout(() => D.load(), 1500);
  }
  far(p) { const c = this.app.camera.position, r = p.rag?.root; return r ? Math.hypot(r.x - c.x, r.z - c.z) : Math.hypot((p.wx ?? p.x) - c.x, (p.wy ?? p.y) + c.z); }
  /** One of the lines of a group (r-oof, r-mad, …) in a voice that fits, never the same twice running. */
  say(p, group, vol) { const L = LINES.filter((l) => l[0].startsWith(group + '-') && l[1] === p.vo); if (!L.length || this.app.s.talk === false) return null; let l; do l = L[Math.floor(R() * L.length)]; while (L.length > 1 && l[0] === this.last[group]); this.last[group] = l[0]; return this.app.voices.line(p, l[0], vol); }
  // -- what the visitor does ---------------------------------------------------------------------------------------
  /** Whoever stands in front of the visitor within r metres. */
  target(r, cone = 0.55) { const P = this.app.player, F = this.W.people.fn; let b = null, bd = 9; for (const p of this.W.people.a) { if (p.fn !== F || p.me || p.rider || p.off_ || Math.abs((p.rag ? p.rag.root.y - 0.8 : p.sh ? p.sy ?? 0 : p.S ? p.gy ?? 0 : p.h || 0) - P.p.y) > 1.3) continue; const dx = p.wx - P.p.x, dz = -p.wy - P.p.z, d = Math.hypot(dx, dz); if (d > r || d < 1e-3) continue; const f = (dx * Math.cos(P.yaw) - dz * Math.sin(P.yaw)) / d; if (f < cone && d > 0.6) continue; const s = d - f * 0.5; if (s < bd) { bd = s; b = p; } } return b; }
  ready() { const A = this.app; return A.state === 'play' && A.player.mode === 'walk' && !A.games.now && !A.talk.p && !A.ui.mapEl && !this.down; }
  punch() {
    if (!this.ready() || this.cool > 0) return; this.dolls.load(); if (this.held) return this.grab(false); this.cool = 0.42; this.at = 0; this.app.audio.whoosh(); const p = this.target(1.75); if (!p) return; const P = this.app.player; setTimeout(() => { if (p.off_) return; this.app.audio.smack(); P.pitch += 0.018; _v.set(Math.cos(P.yaw), 0, -Math.sin(P.yaw)).multiplyScalar(3.1 + P.speed * 0.35); _v.y = 1.5; this.knock(p, _v, R() < 0.5 ? 'head' : 'chest', 0.5, 'hand'); this.app.task('knock'); }, 95);
  }
  /** Hold somebody by the collar (on), or let go and throw them. */
  grab(on) {
    if (on) { if (!this.ready() || this.held) return; this.dolls.load(); const p = this.target(1.9); if (!p) return; const d = p.rag?.state === 'fall' ? p.rag : this.knock(p, _v.set(0, 0.4, 0), 'chest', 0, 'hand'); if (!d) return; this.held = d; d.grab = new THREE.Vector3(); this.app.audio.whoosh(); return; }
    const d = this.held; if (!d) return; this.held = null; const P = this.app.player; if (!d.p.rag) return; _v.set(Math.cos(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch) * 0.8 + 0.42, -Math.sin(P.yaw) * Math.cos(P.pitch)).multiplyScalar(6.2); this.dolls.toss(d, _v); this.at = 0; this.app.audio.whoosh();
  }
  /** The visitor falls over: on purpose, off a roof, or because somebody pushed back. */
  flop(v) {
    const A = this.app, P = A.player, m = this.W.people.me; if (!this.dolls.R) return this.dolls.load(); if (this.down || P.mode !== 'walk' || A.state !== 'play') return; if (this.held) this.grab(false); A.talk.close(); this.was3 = P.third; P.third = true; P.mode = 'down'; m.off_ = 0; m.t = 0; m.hs = 1; m.wx = P.p.x; m.wy = -P.p.z; m.wd = P.face * 57.2958; m.h = P.p.y; m.pose = 0; m.S = undefined; this.down = this.dolls.knock(m, v, 'chest', 0.4); if (!this.down) { P.mode = 'walk'; P.third = this.was3; } else { A.task('flop'); P.speed = 0; }
  }
  stood(e, n, deg, h) { const A = this.app, P = A.player; this.down = null; if (P.mode !== 'down') return; P.setMode('walk'); P.p.set(e, h, -n); P.face = deg / 57.2958; P.eyeY = h + 1.62; P.third = this.was3; P.ground = true; }
  // -- what happens to people ------------------------------------------------------------------------------------------
  knock(p, v, part, spin, how) {
    const A = this.app; if (A.talk.p === p) A.talk.close(); const g = A.chatter.G.find((x) => x.p.includes(p)); if (g) { g.off = true; p.grp = g; for (const m of g.p) if (m.sp) A.voices.stop(m); } const again = !!p.rag, d = this.dolls.knock(p, v, part, spin); if (!d) return null; p.stay = true; p.hurt = 1; p.how = how; p.goal = null; if (!again) { this.count++; this.say(p, 'r-oof'); this.crowd(p, how); } return d;
  }
  /** Back on their feet: dust off, tell the visitor what they think, then go back to where they were. */
  rose(p, e, n, deg, h) {
    const W = this.W.people, P = this.app.player; let x = p.x, y = p.y; if (p.S) [x, y] = W.at(p); p.sh = [e - x, n - y, deg / 57.2958]; p.sy = p.sg = h; p.wx = e; p.wy = n; p.wait = 2.4 + R(); p.act_ = undefined; const near = Math.hypot(P.p.x - e, -P.p.z - n); if (near > 14 || this.app.state !== 'play') { p.wait = 0.4; return; } p.face_ = Math.atan2(-P.p.z - n, P.p.x - e); p.act_ = DO.talk; const again = (p.hits = (p.hits || 0) + 1);
    if (p.how === 'car') this.say(p, 'r-car'); else if (!p.guard && !p.old && p.vo === 'm' && (again > 1 || p.seed * 7 % 1 > 0.55) && !this.mad.length && near < 7) { this.say(p, 'r-fight'); this.mad.push({ p, t: 0, wait: 1.5 }); } else this.say(p, p.guard ? 'r-guard' : again > 2 ? 'r-please' : 'r-mad');
  }
  /** Everybody who saw it stops, looks, laughs or says something. */
  crowd(p, how) {
    const x = p.wx, y = p.wy, W = this.W.people; let said = 0; const L = W.a.filter((q) => q !== p && !q.me && q.fn === W.fn && !q.rag && !q.rider && !q.zone && q.ctl !== 1 && Math.hypot(q.wx - x, q.wy - y) < 11).sort((a, b) => Math.hypot(a.wx - x, a.wy - y) - Math.hypot(b.wx - x, b.wy - y)).slice(0, 9);
    for (const q of L) { const lol = how !== 'car' && !q.guard && q.seed * 13 % 1 < 0.5; q.see = { x, y, t: 3.5 + R() * 3, d: 0.15 + R() * 0.6, k: lol ? DO.laugh : how === 'car' || q.seed < 0.5 ? DO.talk : 0, lol }; if (said < 2 && R() < 0.75) { const late = 700 + said * 1500 + R() * 600; said++; setTimeout(() => { if (!q.rag && !q.sp && q.see) this.say(q, q.guard ? 'r-guard' : lol ? 'r-laugh' : 'r-saw', 0.9); }, late); } }
    if (this.count % 6 === 0 && this.t - this.told > 60) { this.told = this.t; setTimeout(() => this.app.ui.toast('Security has noticed you. Go easy on the students!'), 1500); }
  }
  update(dt) {
    this.t += dt; this.cool -= dt; this.at += dt; const A = this.app, P = A.player, W = this.W.people; if (this.held) { const d = this.held; if (!d.p.rag || !this.ready() || d.state !== 'fall') { d.grab = null; this.held = null; } else { d.grab.set(P.p.x + Math.cos(P.yaw) * 0.95, P.p.y + 1.22 + clamp(P.pitch, -0.4, 0.7) * 0.7, P.p.z - Math.sin(P.yaw) * 0.95); } }
    this.dolls.update(dt);
    if (this.down && P.mode === 'down') { const r = this.down.root; P.seat.lerp(_v.set(r.x, r.y + 0.55, r.z), 1 - Math.exp(-9 * dt)); if (Math.hypot(P.seat.x - r.x, P.seat.z - r.z) > 6) P.seat.copy(r); P.p.set(r.x, Math.max(-60, r.y - 0.5), r.z); } else P.seat && P.mode === 'walk' && P.seat.copy(P.p);
    for (const p of W.a) { // those who are only watching
      if (p.see) { const s = p.see; if ((s.d -= dt) < 0) { s.t -= dt; if (s.t < 0 || p.rag || p.off_) { p.see = null; p.tmp = undefined; if (!p.hurt) p.stay = p.st0; p.eyeing = null; continue; } if (!s.on) { s.on = 1; p.st0 = p.stay; if (p.S || p.ctl === 2) p.stay = true; } p.tmp = s.k; const a = wrap(Math.atan2(s.y - p.wy, s.x - p.wx) - (p.wd || 0) / 57.2958); p.eyeing = clamp(a, -1.2, 1.2); if (!p.S && !p.ctl && p.pose !== 1 && !p.sh && Math.abs(a) > 0.9) { p.deg0 ??= p.deg; p.deg += a * 57.3 * Math.min(1, dt * 3); } } }
      else if (p.hurt && !p.rag && !p.sh) { p.hurt = 0; p.stay = false; p.face_ = undefined; if (p.grp) { p.grp.off = false; p.grp.wait = 5; p.grp = null; } }
    }
    for (const m of [...this.mad]) { // somebody wants to settle the score
      const p = m.p; m.t += dt; const stop = () => { this.mad.splice(this.mad.indexOf(m), 1); p.goal = null; p.wait = 1.6; }; if (p.rag || !p.sh) { this.mad.splice(this.mad.indexOf(m), 1); p.goal = null; continue; } if ((m.wait -= dt) > 0) continue; const ex = P.p.x - p.wx, ey = -P.p.z - p.wy, d = Math.hypot(ex, ey); if (m.t > 12 || d > 18 || !['walk'].includes(P.mode) || A.state !== 'play' || Math.abs(P.p.y - (p.sy || 0)) > 1.5) { this.say(p, 'r-go'); stop(); continue; }
      p.act_ = undefined; p.face_ = undefined; p.wait = 0; p.goal = [P.p.x - ex / (d || 1) * 0.62, -P.p.z - ey / (d || 1) * 0.62]; if (d < 0.95) { p.act_ = DO.punch; p.at = 0; p.face_ = Math.atan2(ey, ex); A.audio.smack(); this.flop(_d.set(ex / d * 2.9, 1.3, -ey / d * 2.9)); stop(); setTimeout(() => { p.act_ = DO.laugh; this.say(p, 'r-won'); }, 500); p.wait = 3.2; }
    }
    for (const p of [this.W.people.me]) p.at_ = this.at; for (const p of W.a) if (p.act_ === DO.punch) p.at = (p.at || 0) + dt;
    const f = this.fist, on = this.at < 0.42 && !P.third && P.mode === 'walk'; f.visible = on || (!!this.held && !P.third); if (f.visible) { const c = A.camera, q = this.held ? 0.55 : this.at < 0.1 ? this.at / 0.1 : Math.max(0, 1 - (this.at - 0.1) / 0.3); f.position.set(lerp(0.3, 0.07, q), lerp(-0.36, -0.12, q), lerp(-0.22, -0.62, q)).applyMatrix4(c.matrixWorld); f.quaternion.copy(c.quaternion).multiply(new THREE.Quaternion().setFromEuler(_e.set(0.25 * (1 - q) + 0.08, 0.28 * q, 0.5 * (1 - q)))); }
  }
}
