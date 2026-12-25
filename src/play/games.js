import { pace } from '../world/people.js';
import * as THREE from 'three';
import { clamp, lerp } from '../engine/util.js';
import { DO } from '../world/pose.js';
import { Ball } from '../world/extras.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), R = Math.random, lin = (h, k = 1.6) => { const c = new THREE.Color(h); return [c.r * k, c.g * k, c.b * k]; };
/** Run (or walk) p towards (x, y); then turn to face `f` (degrees). Returns the distance that is left. */
export function go(p, x, y, top, dt, f) {
  const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy), v = d < 0.12 ? 0 : Math.min(top, d * 3.2), k = Math.min(1, dt * 9); p.vx = lerp(p.vx || 0, d ? dx / d * v : 0, k); p.vy = lerp(p.vy || 0, d ? dy / d * v : 0, k); p.x += p.vx * dt; p.y += p.vy * dt; const s = Math.hypot(p.vx, p.vy), h = s > 0.7 ? Math.atan2(p.vy, p.vx) : (f ?? p.deg) * Math.PI / 180, q = wrap(h - p.deg * Math.PI / 180);
  p.deg += q * 57.2958 * Math.min(1, dt * 9); p.w = s < 1.7 ? s / 1.5 : 1 + clamp((s - 1.7) / 3.4, 0, 1) * 0.95; p.ph += s * dt * pace(p, p.w); return d;
}
/** A short action: pose k plays for `len` seconds. */
const act = (p, k, len = 0.6) => { p.pose = k; p.at = 0; p.al = len; }, acts = (P, dt) => { for (const p of P) if (p.al > 0) { p.at += dt; if (p.at > p.al) { p.al = 0; p.pose = 0; } } };
const ring = (color) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -20 })); m.visible = false; m.renderOrder = 5; return m; };

/** What all games share: people in kit, joining and leaving, the scoreboard. */
class Game {
  constructor(app, at, r, name) { this.app = app; this.at = at; this.r = r; this.name = name; this.on = false; this.group = new THREE.Group(); app.scene.add(this.group); app.W.outdoor.push(this.group); this.dt = 0.016; this.t = 0; }
  team(n, shirt, legs, o = {}) { return Array.from({ length: n }, (_, i) => { const p = this.app.W.people.add({ x: this.at[0], y: this.at[1], deg: 0, pose: 0, ctl: 1, run: 1, h: 0.03, w: 0, girl: o.girls?.includes(i) ? 1 : 0, who: o.girls?.includes(i) ? 'sf' : 'sm' }); p.rank = 0; p.S1 = lin(shirt); p.T1 = lin(legs); p.bag = 0; return p; }); }
  close() { const c = this.app.camera.position; return Math.hypot(c.x - this.at[0], c.z + this.at[1]) < this.r + 95; }
  hud(o) { if (this.on) this.app.ui.game({ name: this.name, ...o }); }
  say(p, id) { const a = this.app; if (a.state === 'play' && Math.hypot(a.camera.position.x - this.at[0], a.camera.position.z + this.at[1]) < this.r + 14 && !a.voices.live.size) a.voices.line(p, id); }
  *wait(s) { const e = this.t + s; while (this.t < e) yield; }
  tick(dt) { if (!this.on && !this.close()) return; this.dt = dt; this.t += dt; this.step(dt); }
  join() { this.on = true; } leave() { this.on = false; } fire() {} self() { return null; } cam() { return false; }
}

// -- cricket -----------------------------------------------------------------------------------------------------------
const G = 9.8, ROPE = 29, FIELD = [[11, 10], [11, -9], [22, 12], [21, -7.2], [25, 2]];
/** Past the boundary? The volleyball court cuts a corner off the ground. */
const past = (u, w) => Math.hypot(u, w) > ROPE || (u > 13.5 && w < -9);
/** Gully cricket: one over at a time. u runs from the batter to the bowler (west), w to the batter's off side (north). */
export class Cricket extends Game {
  constructor(app) {
    super(app, [48, -43], 30, 'Gully cricket'); const B = this.team(1, '#e9e6dc', '#e9e6dc'), F = this.team(7, '#2458a8', '#1c2440', { girls: [3] }); this.bat = B[0]; [this.bowler, this.keeper, ...this.fd] = F; this.all = [...B, ...F]; this.b = { u: 0, w: 0, y: 1, vu: 0, vw: 0, vy: 0, on: false }; this.runs = this.ball_ = 0; this.best = 0;
    const g = this.group, wood = new THREE.MeshStandardMaterial({ color: '#e3c48f', roughness: 0.6 }), white = new THREE.MeshStandardMaterial({ color: '#efece4', roughness: 0.9 }), dirt = new THREE.MeshStandardMaterial({ color: '#b99a6c', roughness: 1, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), put = (geo, m, u, y, w) => { const q = new THREE.Mesh(geo, m), [e, n] = this.xy(u, w); q.position.set(e, y, -n); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
    put(new THREE.PlaneGeometry(21, 2.6).rotateX(-Math.PI / 2), dirt, 8.2, 0.034, 0).castShadow = false; this.st = []; for (const u of [-1.15, 17.6]) for (const w of [-0.11, 0, 0.11]) this.st.push(put(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 8).translate(0, 0.36, 0), wood, u, 0.03, w)); for (const u of [0.15, 16.3]) put(new THREE.PlaneGeometry(0.06, 2.6).rotateX(-Math.PI / 2), white, u, 0.042, 0).castShadow = false;
    const cone = new THREE.MeshStandardMaterial({ color: '#e2682a', roughness: 0.6 }); for (let a = -75; a <= 75; a += 15) { const c = Math.cos(a / 57.3), q = Math.sin(a / 57.3); let l = 1; while (!past(c * l, q * l)) l += 0.1; put(new THREE.ConeGeometry(0.11, 0.3, 14).translate(0, 0.15, 0), cone, c * l, 0.03, q * l); } this.mesh = put(new THREE.SphereGeometry(0.05, 18, 12), new THREE.MeshStandardMaterial({ color: '#d8e04a', roughness: 0.7 }), 0, 1, 0); this.mark = ring('#ffd23e'); g.add(this.mark); this.reset(); this.run = this.play();
  }
  xy(u, w) { return [48 - u, -43 + w]; }
  uw(p) { return [48 - p.x, p.y + 43]; }
  to(p, u, w, top, f) { const [e, n] = this.xy(u, w); return go(p, e, n, top, this.dt, f); }
  reset() { const s = (p, u, w, d) => { [p.x, p.y] = this.xy(u, w); p.deg = d; p.w = 0; p.pose = 0; }; s(this.bat, 0, -0.62, 90); s(this.bowler, 24, 0.7, 0); s(this.keeper, -4.2, 0.1, 180); this.fd.forEach((p, i) => s(p, ...FIELD[i], 0)); }
  join() { super.join(); this.bat.off_ = 1; this.fresh = 1; this.aim = 0; this.start(); this.app.ui.hint('bat'); }
  leave() { super.leave(); this.bat.off_ = 0; this.fresh = 1; this.app.ui.game(null); }
  start() { this.runs = 0; this.balls = 0; this.out = 0; this.wk = 0; this.over = 0; this.target = 9 + Math.floor(R() * 6); this.msg = `Target ${this.target} in 6 balls`; this.show(); }
  show() { this.hud({ score: `${this.runs}`, sub: `${this.balls}/6 balls · ${2 - this.wk} ${this.wk === 1 ? 'wicket' : 'wickets'} left · target ${this.target}`, msg: this.msg, big: this.big }); }
  tell(m, big) { this.msg = m; this.big = big; this.show(); }
  fire() { if (this.over) { this.start(); this.over = 0; this.fresh = 1; } else if (this.live && this.sw === undefined) { this.sw = this.clock; this.st_ = 0; } }
  self() { const [e, n] = this.xy(this.ru || 0, this.ru ? -1.1 : -0.62); return { e, n, h: 0.03, deg: this.ru ? (this.rd > 0 ? 180 : 0) : 90, pose: this.ru ? 0 : DO.bat, at: this.sw === undefined ? 9 : this.clock - this.sw, lift: this.lift, w: this.ru ? 1.9 : 0, v: this.ru ? 5 : 0 }; }
  cam(c, dt) {
    const b = this.b, [e, n] = this.xy(-4.4, 0.75), look = this.look ||= new THREE.Vector3(), to = this.hit ? this.xy(b.u, b.w) : this.xy(10, 0.1); c.position.set(e, 2.15, -n); const q = new THREE.Vector3(to[0], this.hit ? Math.max(0.8, b.y * 0.9) : 0.75, -to[1]); if (this.cut) { look.copy(q); this.cut = 0; } look.lerp(q, 1 - Math.exp(-(this.hit ? 7 : 4) * dt)); c.up.set(0, 1, 0); c.lookAt(look); const f = this.hit ? 50 : 56; if (Math.abs(c.fov - f) > 0.1) { c.fov = lerp(c.fov, f, 1 - Math.exp(-3 * dt)); c.updateProjectionMatrix(); } const P = this.app.player; P.fov = c.fov; P.p.set(e, 0.03, -n); return true;
  }
  step(dt) {
    acts(this.all, dt); const i = this.app.player.in; if (this.on) this.aim = lerp(this.aim || 0, i.x, 1 - Math.exp(-8 * dt)); if (this.fresh) { this.fresh = 0; this.cut = 1; this.hit = 0; this.live = 0; this.ru = 0; this.reset(); this.run = this.play(); } this.run.next();
    const b = this.b, [e, n] = this.xy(b.u, b.w); this.mesh.visible = b.on; this.mesh.position.set(e, b.y, -n); this.mesh.rotation.x += dt * 9; if (!this.on) { const p = this.bat, s = this.self(); [p.x, p.y] = [s.e, s.n]; p.deg = s.deg; p.pose = s.pose; p.at = s.at; p.lift = s.lift; p.w = s.w; p.ph += s.v * dt * 3.1; }
  }
  fly(dt) { // ball in the air and on the grass
    const b = this.b; b.u += b.vu * dt; b.w += b.vw * dt; b.y += b.vy * dt; b.vy -= G * dt; if (b.y < 0.08) { b.y = 0.08; if (b.vy < -0.8) { b.vy *= -0.42; b.vu *= 0.86; b.vw *= 0.86; } else { b.vy = 0; const v = Math.hypot(b.vu, b.vw), q = Math.max(0, v - 4.6 * dt) / (v || 1); b.vu *= q; b.vw *= q; } b.hops++; }
  }
  *play() {
    for (;;) {
      const b = this.b; this.sw = undefined; this.live = 0; this.hit = 0; this.ru = 0; this.lift = 0; this.st.forEach((s) => { s.rotation.set(0, 0, 0); s.position.y = 0.03; }); this.mark.visible = false; b.on = false;
      for (let t = 0; t < 1.9 || (this.on && this.over); t += this.dt) { this.fd.forEach((p, i) => this.to(p, ...FIELD[i], 3.6, 0)); this.to(this.bowler, 24, 0.7, 3.4, 0); this.to(this.keeper, -4.2, 0.1, 3, 180); if (t > 1.2 && !this.keeper.al) this.keeper.pose = DO.keep; yield; }
      // the bowler runs in
      const S = lerp(14.5, 19.5, R()), ub = lerp(3.6, 6.4, R()), line = lerp(-0.16, 0.24, R()), turn = (R() - 0.5) * 0.5; this.big = ''; if (this.on) this.tell('Here he comes...'); b.on = true; let u = 24; while (u > 16.9) { u -= this.dt * 5.2; this.to(this.bowler, u - 0.9, 0.7, 5.6, 0); const p = this.bowler, [pu, pw] = this.uw(p); b.u = pu; b.w = pw + 0.28; b.y = 1.05; this.lift = clamp((21 - u) / 4, 0, 1); yield; }
      act(this.bowler, DO.bowl, 0.9); for (let t = 0; t < 0.34; t += this.dt) { const [pu, pw] = this.uw(this.bowler); this.bowler.x += 2.6 * this.dt; b.u = pu - 0.35 * t; b.w = pw + 0.2; b.y = 1.1 + t * 3.2; this.lift = 1; yield; }
      const T1 = (b.u - ub) / S, w0 = b.w, uh = 0.42; b.vu = -S; b.vw = (line - turn * 0.4 - w0) / T1 * 0.94; b.vy = (0.08 - b.y + G / 2 * T1 * T1) / T1; const T2 = T1 + (ub - uh) / (S * 0.88); this.clock = 0; this.live = 1; this.hit = 0; let hop = 0; const auto = this.on ? 0 : T2 - 0.17 + (R() - 0.5) * 0.3; this.app.audio.kick?.(0.05); const M = this.mark; [M.position.x, M.position.z] = [this.xy(uh, 0)[0], -this.xy(uh, line)[1]]; M.position.y = 0.06;
      let done = 0, bowled = 0; while (!done) {
        const h = this.dt; this.clock += h; b.u += b.vu * h; b.w += b.vw * h; b.y += b.vy * h; b.vy -= G * h; if (b.y < 0.08 && !hop) { hop = 1; b.y = 0.08; b.vy = Math.abs(b.vy) * 0.56 + 0.6; b.vu *= 0.88; b.vw = turn + b.vw * 0.7; } else if (b.y < 0.08) { b.y = 0.08; b.vy = Math.abs(b.vy) * 0.4; } if (!this.on && this.sw === undefined && this.clock > auto) this.sw = this.clock;
        if (this.on) { const q = clamp((T2 - this.clock) / 0.75, 0, 1); M.visible = this.clock < T2 + 0.05; M.scale.setScalar(0.28 + q * 1.5); M.material.color.set(Math.abs(T2 - 0.17 - this.clock) < 0.09 ? '#6dff7a' : '#ffd23e'); }
        if (this.sw !== undefined && !this.hit && this.clock >= T2 && b.u > -0.6) { const e = this.sw + 0.17 - T2; this.err = e; if (Math.abs(e) < 0.17) { this.hit = 1; done = 1; break; } }
        if (b.u < -1.15 && !bowled) { bowled = 1; if (Math.abs(b.w) < 0.17 && b.y < 0.85) { bowled = 2; this.st.slice(0, 3).forEach((s, i) => { s.rotation.z = 0.5 + i * 0.25; s.rotation.x = (i - 1) * 0.4; }); this.app.audio.bump(1.4); done = 1; } } if (b.u < -3.6) done = 1; yield;
      }
      M.visible = false; this.live = 0; let got = 0, how = '';
      if (this.hit) { // off the bat
        const e = this.err, q = 1 - Math.abs(e) / 0.17, i = this.app.player.in, loft = this.on ? i.y > 0.3 : R() < 0.3, soft = this.on && i.y < -0.3, a = clamp((this.on ? this.aim * 0.95 : (R() - 0.5) * 1.6) + e * 5 + (R() - 0.5) * 0.2, -1.35, 1.35), sp = soft ? 5 : loft ? 10.5 + 9.5 * q : 11 + 12 * q, el = soft ? 0.05 : loft ? 0.62 : 0.1 + (1 - q) * 0.45; b.vu = Math.cos(a) * Math.cos(el) * sp; b.vw = Math.sin(a) * Math.cos(el) * sp; b.vy = Math.sin(el) * sp; b.y = Math.max(b.y, 0.35); b.hops = 0; this.app.audio.crack(0.4 + q * 0.6); if (this.on) this.tell(q > 0.72 ? 'What timing!' : e < 0 ? 'A little early' : e > 0.05 ? 'A little late' : 'Good contact');
        let t = 0, run = 0, held = null, four = 0, caught = 0; const F = [...this.fd, this.bowler]; while (!held && !four && t < 9) {
          this.fly(this.dt); t += this.dt; const D = Math.hypot(b.u, b.w); if (past(b.u, b.w)) { four = b.hops ? 4 : 6; break; } // who is nearest to where the ball will be?
          const v = Math.hypot(b.vu, b.vw), k = b.hops ? Math.min(1.2, v * 0.08) : Math.min(1.6, (b.vy + Math.sqrt(Math.max(0, b.vy * b.vy + 2 * G * Math.max(0, b.y - 1)))) / G), tu = b.u + b.vu * k, tw = b.w + b.vw * k; F.sort((x, y) => { const [a1, a2] = this.uw(x), [b1, b2] = this.uw(y); return Math.hypot(a1 - tu, a2 - tw) - Math.hypot(b1 - tu, b2 - tw); });
          F.forEach((p, i) => { if (i < 2 && t > 0.25) this.to(p, tu, tw - i * 1.2, 5.2); else { p.w *= 0.9; p.deg = p.deg; } }); for (const p of F.slice(0, 2)) { const [pu, pw] = this.uw(p), d = Math.hypot(pu - b.u, pw - b.w); if (d < 1.0 && b.y < 2.3 && t > 0.3) { if (!b.hops) { if (R() < 0.62 - (sp > 18 ? 0.25 : 0)) { held = p; caught = 1; break; } b.vu *= 0.3; b.vw *= 0.3; b.vy = 1; b.hops = 1; } else { held = p; break; } } }
          if (D > 8 && t > 0.5 && run < 3) { run += this.dt * 5.4 / 16.3; const f = run % 2; this.ru = Math.max(0.01, (f < 1 ? f : 2 - f) * 16.3); this.rd = f < 1 ? 1 : -1; } yield;
        }
        if (four) { got = four; how = four === 6 ? 'SIX!' : 'FOUR!'; this.say(four === 6 ? this.fd[2] : this.fd[4], four === 6 ? 's-six' : 's-four'); this.ru = 0; } else if (caught) { how = 'Caught!'; this.out = 1; act(held, DO.cheer, 1.8); this.say(held, 's-out'); } else { got = Math.round(Math.max(0, run - 0.25)); if (held) { act(held, DO.throw, 0.6); } how = got ? `${got} run${got > 1 ? 's' : ''}` : 'No run'; }
        const from = [b.u, b.w, b.y]; if (!four && held && !caught) for (let t2 = 0; t2 < 0.95; t2 += this.dt) { const k = clamp((t2 - 0.3) / 0.65, 0, 1); const [ku, kw] = this.uw(this.keeper); b.u = lerp(from[0], ku, k); b.w = lerp(from[1], kw, k); b.y = lerp(1.6, 1, k) + 10 * k * (1 - k) * 0.35; const goal = got % 2 ? 16.3 : 0; if (this.ru) { this.ru += Math.sign(goal - this.ru) * Math.min(Math.abs(goal - this.ru), this.dt * 5.4); this.rd = Math.sign(goal - this.ru) || 1; } yield; } else for (let t2 = 0; t2 < 0.9; t2 += this.dt) { if (four) this.fly(this.dt); yield; }
      } else if (bowled === 2) { how = 'Bowled!'; this.out = 1; this.say(this.bowler, 's-out'); act(this.bowler, DO.cheer, 1.8); } else { how = 'Missed'; b.on = false; }
      this.ru = 0; if (this.out) for (const p of this.fd) if (R() < 0.6 && !p.al) act(p, DO.cheer, 1.6);
      if (this.on) { this.balls++; this.runs += got; this.wk += this.out; this.out = 0; this.tell(how, how); yield* this.wait(1.2); if (this.wk >= 2 || this.balls >= 6 || this.runs >= this.target) { const win = this.runs >= this.target; this.over = 1; this.best = Math.max(this.best, this.runs); this.app.task?.('cricket', win); if (win) { for (const p of this.fd) act(p, DO.cheer, 2.4); this.say(this.keeper, 's-shot'); this.app.audio.chime(); } this.tell(`${win ? 'You won!' : 'Over.'} ${this.runs} runs, best ${this.best}. Press Space to bat again.`, win ? 'YOU WON' : `${this.runs} runs`); } } else { this.out = 0; yield* this.wait(1); }
    }
  }
}

// -- volleyball -----------------------------------------------------------------------------------------------------------
const SPOT = [[6.6, -2.6], [6.6, 2.6], [2.6, 0]], NET = 2.43;
/** Three against three on the near court. a: metres from the net, l: along the net; side +1 is east, where the visitor joins. */
export class Volley extends Game {
  constructor(app) {
    super(app, [22, -58], 12, 'Volleyball'); this.P = [...this.team(3, '#d4492f', '#1d2330', { girls: [2] }), ...this.team(3, '#2f8c6a', '#23262e', { girls: [0, 1] })]; this.P.forEach((p, i) => { p.s = i < 3 ? 1 : -1; p.i = i % 3; p.vx = p.vy = 0; [p.x, p.y] = this.xy(p.s, ...SPOT[p.i]); p.deg = p.s > 0 ? 180 : 0; }); this.ball = new Ball('foot', 22, -58, app.W.col); this.ball.mesh.scale.setScalar(0.98); this.ball.mesh.material = new THREE.MeshStandardMaterial({ color: '#f3efe2', roughness: 0.6 }); this.group.add(this.ball.mesh); this.mark = ring('#ffd23e'); this.group.add(this.mark); this.sc = [0, 0]; this.sv = 1; this.run = this.play();
  }
  xy(s, a, l) { return [22 + s * a, -58 + l]; }
  join() { super.join(); this.P[1].off_ = 1; this.sc = [0, 0]; this.sv = -1; this.over = 0; const P = this.app.player, [e, n] = this.xy(1, ...SPOT[1]); P.third = true; P.place(e, n, 180); P.eyeY = P.p.y + 1.62; P.pitch = -0.1; this.press = -9; this.run = this.play(); this.app.ui.hint('volley'); this.msg = 'First to 7 points'; this.show(); }
  leave() { super.leave(); this.P[1].off_ = 0; this.mark.visible = false; this.sc = [0, 0]; this.app.ui.game(null); }
  show(big) { this.hud({ score: `${this.sc[0]} : ${this.sc[1]}`, sub: 'You and friends : green team', msg: this.msg, big }); }
  fire() { if (this.over) { this.over = 0; this.sc = [0, 0]; this.msg = 'First to 7 points'; this.show(); } else this.press = this.t; }
  step(dt) {
    acts(this.P, dt); this.run.next(); const b = this.ball; b.mesh.position.set(b.e, b.y, -b.n); b.mesh.rotation.x += dt * 3; b.mesh.rotation.z += dt * 2; const h = this.hitter;
    for (const p of this.P) { if (p.off_) continue; const [x, y] = h === p ? this.xy(p.s, this.to_[0], this.to_[1]) : this.xy(p.s, SPOT[p.i][0] + (this.side === p.s ? -0.4 : 0.3), SPOT[p.i][1]); go(p, x, y, h === p ? 5.4 : 2.6, dt, Math.atan2(b.n - p.y, b.e - p.x) * 57.3); p.h = 0.03; if (p.hop > 0) { p.hop -= dt; p.h = 0.03 + Math.max(0, Math.sin((0.5 - p.hop) / 0.5 * Math.PI)) * 0.45; } if (!p.al) p.pose = h === p && this.left < 0.9 && this.low ? DO.dig : 0; if (p.pose === DO.dig && !p.al) p.at = 9; }
    if (this.on) { const P = this.app.player; P.p.x = clamp(P.p.x, 22.5, 33.5); P.p.z = clamp(P.p.z, 52, 64); }
  }
  /** The ball flies from where it is to (side, a, l), arriving at height y1 after passing the top of its arc at `top`. */
  *fly(s, a, l, y1, top) {
    const b = this.ball, e0 = b.e, n0 = b.n, y0 = b.y, H = Math.max(top, y0 + 0.1, y1 + 0.1), vy = Math.sqrt(2 * G * (H - y0)), T = vy / G + Math.sqrt(2 * (H - y1) / G), [e1, n1] = this.xy(s, a, l); this.left = T; for (let t = 0; t < T; t += this.dt) { const k = t / T; b.e = lerp(e0, e1, k); b.n = lerp(n0, n1, k); b.y = y0 + vy * t - G / 2 * t * t; this.left = T - t; if (this.mark.visible) { this.mark.scale.setScalar(0.45 + this.left * 0.9); this.mark.material.color.set(this.left < 0.32 ? '#6dff7a' : '#ffd23e'); } yield; } b.e = e1; b.n = n1; b.y = y1; this.left = 0;
  }
  me() { const P = this.app.player; return [P.p.x, -P.p.z]; }
  /** Who takes the ball that comes down at (a, l) on side s? null: the visitor. */
  who(s, a, l, not) { const [x, y] = this.xy(s, a, l); let b, d = 1e9; for (const p of this.P) { if (p.s !== s || p.off_ || p === not) continue; const q = Math.hypot(p.x - x, p.y - y); if (q < d) { d = q; b = p; } } if (this.on && s > 0 && not !== null) { const [u, v] = this.me(); if (Math.hypot(u - x, v - y) < d + 0.6) return null; } return b; }
  *play() {
    for (;;) {
      const b = this.ball; let s = this.sv, by = this.P.find((p) => p.s === s && p.i === (R() < 0.5 ? 0 : 1) && !p.off_) || this.P.find((p) => p.s === s && !p.off_); while (this.on && this.over) { b.y = 0.2; yield; } this.hitter = by; this.to_ = [9.3, 1.5]; this.low = 0; this.side = s; for (let t = 0; t < 1.8; t += this.dt) { b.e = by.x - s * 0.3; b.n = by.y + 0.2; b.y = 1.15; yield; } act(by, DO.serve, 0.7); yield* this.wait(0.3); b.y = 2.3; this.app.audio.kick(0.4);
      let touches = 0, from = by, lost = 0; s = -s; this.side = s; let a = 5 + R() * 2.6, l = (R() - 0.5) * 6, top = 4.6, fast = 0;
      for (;;) {
        const dig = touches !== 1 || fast, y1 = touches === 0 ? 0.95 : 2.35; const out = touches === 0 && R() < 0.07 && !(this.on && s > 0 && R() < 0.5); const who = this.who(s, a, l, touches ? from : undefined); this.hitter = who; this.low = touches === 0; this.to_ = [a + 0.25, l]; void dig;
        const me = who === null; if (me) { const [e, n] = this.xy(s, a, l); this.mark.visible = true; this.mark.position.set(e, 0.07, -n); if (!touches) this.msg = 'Yours! Reach the ring and press Space'; else this.msg = 'Your ball! Smash it over'; this.show(); }
        this.press = -9; yield* this.fly(s, a, l, y1, top); this.mark.visible = false; let ok;
        if (me) { const [u, v] = this.me(), [e, n] = this.xy(s, a, l); let near = Math.hypot(u - e, v - n) < 1.75; ok = near && this.t - this.press < 0.42; if (!ok) for (let t = 0; t < 0.2 && !ok; t += this.dt) { b.y -= 3 * this.dt; near = Math.hypot(this.me()[0] - e, this.me()[1] - n) < 1.75; ok = near && this.t - this.press < 0.25; yield; } if (!ok) this.msg = near ? 'Press Space when the ring turns green' : 'Too far from the ring'; else { this.swing = this.t; this.low1 = touches === 0; this.msg = 'Nice!'; } } else { const [e, n] = this.xy(s, a, l), d = Math.hypot(who.x - e, who.y - n); ok = d < 1.5 && !out && R() > (fast ? 0.2 : 0.03); if (ok) { act(who, touches === 0 ? DO.dig : DO.throw, 0.7); who.at = touches === 0 ? 0.06 : 0.26; } }
        if (!ok) { const [e, n] = this.xy(s, a + (out ? 3 : 0.7), l); const y0 = b.y, e0 = b.e, n0 = b.n; for (let t = 0; b.y > 0.13; t += this.dt) { b.y = Math.max(0.12, y0 - 2 * t - G / 2 * t * t); b.e = lerp(e0, e, Math.min(1, t * 2)); b.n = lerp(n0, n, Math.min(1, t * 2)); yield; } this.app.audio.kick(0.3); lost = s; break; }
        this.app.audio.kick(fast ? 0.7 : 0.45); from = who; const P = this.app.player, third = touches >= 2 || (me && (touches === 1 || P.in.y > 0.5 && a < 4)) || (touches === 1 && R() < 0.15);
        if (third) { // over the net
          if (who) who.hop = 0.5; let ta = 3.6 + R() * 4.4, tl = (R() - 0.5) * 7; if (me) { const d = P.yaw, dx = Math.cos(d), dy = Math.sin(d); if (dx < -0.25) { const [u, v] = this.me(); ta = clamp(5.5 + P.pitch * 6, 2.5, 8.2); tl = clamp(v + 58 + dy / -dx * (u - 22 + ta), -4, 4); } } const hard = R() < 0.7; s = -s; this.side = s; a = ta; l = tl; touches = 0; fast = hard ? 1 : 0; top = Math.max(b.y + 0.15, NET + (hard ? 0.55 : 1.8)); if (!me && R() < 0.05) { lost = -s; const [e, n] = [22 - s * -0.15, b.n]; const e0 = b.e; for (let t = 0; t < 0.35; t += this.dt) { b.e = lerp(e0, e, t / 0.35); b.y = Math.max(0.12, b.y - this.dt * 1.5); yield; } while (b.y > 0.13) { b.y = Math.max(0.12, b.y - 5 * this.dt); yield; } break; }
        } else { touches++; fast = 0; a = touches === 1 ? 2.1 : 1.8; l = clamp((touches === 1 ? 0 : (R() < 0.5 ? -2 : 2)) + (R() - 0.5), -3.5, 3.5); if (this.on && s > 0 && !me && touches === 2 && R() < 0.75) { const [u, v] = this.me(); a = clamp(u - 22, 1.2, 4.5); l = clamp(v + 58, -3.6, 3.6); } top = 4.3 + R() * 0.8; }
      }
      const win = -lost; this.sv = win; this.sc[win > 0 ? 0 : 1]++; this.hitter = 0; for (const p of this.P) if (p.s === win && R() < 0.7) act(p, DO.cheer, 1.3); if (win > 0) this.say(this.P[2], 's-shot'); const w = this.on; if (w && !/ring|far/.test(this.msg || '')) this.msg = win > 0 ? 'Point!' : 'Their point'; this.show(win > 0 ? 'POINT' : '');
      if (w && Math.max(...this.sc) >= 7) { const g = this.sc[0] > this.sc[1]; this.over = 1; this.app.task?.('volley', g); this.msg = `${g ? 'You won the game!' : 'Well played, they won.'} Press Space to play again.`; if (g) this.app.audio.chime(); this.show(g ? 'YOU WON' : 'GAME OVER'); } else if (!w && Math.max(...this.sc) >= 15) this.sc = [0, 0]; yield* this.wait(1.5);
    }
  }
  self() { const P = this.app.player, q = this.t - (this.swing ?? -9); return q < 0.5 ? { e: P.p.x, n: -P.p.z, h: P.eyeY - 1.62, deg: P.yaw * 57.2958, pose: this.low1 ? DO.dig : DO.throw, at: q + (this.low1 ? 0.06 : 0.26), w: 0, v: 0 } : null; }
}

// -- football ---------------------------------------------------------------------------------------------------------------
/** Joining the five-a-side that is always going on: dribble by running, pass, shoot. */
export class Soccer extends Game {
  constructor(app) { super(app, [0, 12.2], 36, 'Five-a-side football'); this.m = app.match; this.F = [0, 0]; this.m.scored = (s) => { this.F[s > 0 ? 0 : 1]++; if (this.on) { this.msg = s > 0 ? 'Goal for the blues!' : 'The yellows score'; this.show(s > 0 ? 'GOAL!' : ''); if (s > 0) this.app.audio.chime(); } for (const p of this.m.P) if (p.s === s) act(p, DO.cheer, 2); this.say(this.m.P.find((p) => p.s === s && !p.off_), 's-goal'); }; }
  join() { super.join(); const m = this.m, P = this.app.player, q = this.out = m.P[4]; q.off_ = 1; this.F = [0, 0]; this.left = 240; this.over = 0; m.reset(); P.third = true; P.place(3, m.c[1] - 9, 90); P.eyeY = P.p.y + 1.62; P.pitch = -0.08; this.pow = 0; this.msg = 'You play for the blues. Attack the far goal!'; this.show(); this.app.ui.hint('soccer'); }
  leave() { super.leave(); this.out.off_ = 0; this.app.ui.game(null); }
  show(big) { const t = Math.max(0, Math.ceil(this.left)); this.hud({ score: `${this.F[0]} : ${this.F[1]}`, sub: `Blues : yellows · ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`, msg: this.msg, big, bar: this.pow }); }
  fire(down) { if (this.over) { if (down) { this.leave(); this.join(); } return; } if (down) this.pow = 0.01; else if (this.pow) { const k = this.pow; this.pow = 0; this.shoot(k); } }
  has() { const b = this.m.ball.p, p = this.app.player.p; return Math.hypot(b.x - p.x, b.z - p.z) < 1.5 && b.y < 1.2; }
  shoot(k) { this.sw = this.t; if (!this.has()) return; const P = this.app.player, b = this.m.ball, v = 9 + k * 15, up = 1.2 + k * 3 + Math.max(0, P.pitch) * 9; b.v.set(Math.cos(P.yaw) * v, up, -Math.sin(P.yaw) * v); b.rest = false; this.m.last = 1; this.m.idle = 0; this.hold = 0.5; this.app.audio.kick(0.9); }
  pass() { if (!this.has()) { const p = this.m.P.find((q) => q.s > 0 && q.i && !q.off_); this.say(p, 's-pass'); return; } this.sw = this.t; const P = this.app.player, b = this.m.ball, e = P.p.x, n = -P.p.z; let to = null, s = -9; for (const p of this.m.P) { if (p.s < 0 || p.off_ || !p.i) continue; const d = Math.hypot(p.x - e, p.y - n), c = ((p.x - e) * Math.cos(P.yaw) + (p.y - n) * Math.sin(P.yaw)) / d; if (c - d * 0.01 > s) { s = c - d * 0.01; to = p; } } const x = to.x + to.vx * 0.5 - b.p.x, y = to.y + to.vy * 0.5 + b.p.z, d = Math.hypot(x, y), v = clamp(d * 0.95 + 4, 6, 16); b.v.set(x / d * v, 0.5, -y / d * v); b.rest = false; this.m.last = 1; this.m.idle = 0; this.hold = 0.5; this.app.audio.kick(0.6); }
  step(dt) {
    if (!this.on) return; const P = this.app.player, b = this.m.ball; if (this.pow) this.pow = Math.min(1, this.pow + dt * 1.3); if (this.hold > 0) this.hold -= dt; const s = Math.hypot(P.v.x, P.v.z), d = Math.hypot(b.p.x - P.p.x, b.p.z - P.p.z); // the ball stays at the feet of whoever runs with it
    if (!(this.hold > 0) && d < 1.35 && b.p.y < 0.7 && !this.m.goal) { const f = s > 0.5 ? [P.v.x / s, P.v.z / s] : [Math.cos(P.yaw), -Math.sin(P.yaw)], tx = P.p.x + f[0] * (0.62 + s * 0.09), tz = P.p.z + f[1] * (0.62 + s * 0.09), k = 1 - Math.exp(-9 * dt); b.v.x = lerp(b.v.x, P.v.x + (tx - b.p.x) * 6, k); b.v.z = lerp(b.v.z, P.v.z + (tz - b.p.z) * 6, k); b.v.y = Math.min(b.v.y, 0.4); b.rest = false; b.t = performance.now(); this.m.last = 1; this.m.idle = 0; }
    if (!this.over) { const w = Math.ceil(this.left); this.left -= dt; if (this.left <= 0) { this.over = 1; const g = this.F[0] - this.F[1]; this.app.task?.('football', g > 0); this.msg = `${g > 0 ? 'Full time. You won!' : g ? 'Full time. The yellows won.' : 'Full time. A draw.'} Press Space for another match.`; this.show(g > 0 ? 'YOU WON' : 'FULL TIME'); if (g > 0) this.app.audio.chime(); } else if (Math.ceil(this.left) !== w || this.pow) this.show(); } P.p.x = clamp(P.p.x, -27, 27); P.p.z = clamp(P.p.z, -49, 25);
  }
  self() { const P = this.app.player, q = this.t - (this.sw ?? -9); return q < 0.55 ? { e: P.p.x, n: -P.p.z, h: P.eyeY - 1.62, deg: P.yaw * 57.2958, pose: DO.kick, at: q + 0.12, w: 0, v: P.speed } : null; }
}

/** The three games, and who is playing. */
export class Games {
  constructor(app) { this.app = app; this.all = [new Cricket(app), new Volley(app), new Soccer(app)]; this.now = null; }
  update(dt) { for (const g of this.all) g.tick(dt); }
  near(e, n) { for (const g of this.all) { const d = Math.hypot(e - g.at[0], n - g.at[1]); if (g instanceof Cricket ? Math.hypot(e - 47, n + 43) < 5 : g instanceof Volley ? Math.abs(e - 22) < 11.5 && Math.abs(n + 58) < 7 : Math.abs(e) < 25 && Math.abs(n - 12.2) < 35) return { t: g instanceof Cricket ? 'Bat in the cricket game' : g instanceof Volley ? 'Join the volleyball game' : 'Join the football match', f: () => this.join(g), d }; } return null; }
  join(g) { const P = this.app.player; const me = this.app.W.people.me, kit = g instanceof Cricket ? g.bat : g instanceof Volley ? g.P[1] : g.m.P[4]; this.was = P.third; this.kit = [me.S1, me.T1, me.bag]; me.S1 = kit.S1; me.T1 = kit.T1; me.bag = 0; this.now = g; g.join(); if (g instanceof Cricket) { P.mode = 'game'; P.third = true; P.camD = 3; } }
  leave() { const g = this.now, P = this.app.player; if (!g) return; this.now = null; const me = this.app.W.people.me; [me.S1, me.T1, me.bag] = this.kit; g.leave(); if (P.mode === 'game') { P.mode = 'walk'; const [e, n] = [50.5, -46]; P.place(e, n, 150); P.eyeY = P.p.y + 1.62; } P.third = this.was; this.app.ui.hint('walk'); }
}
