import * as THREE from 'three';
import { byId, TOUR } from '../data/places.js';
import { LIB } from '../world/buildings/library.js';
import { lerp } from '../engine/util.js';

const ease = (t) => t * t * (3 - 2 * t), A = new THREE.Vector3(), B = new THREE.Vector3();
/** Camera for a stop at progress k: eases along a slow dolly between two framings. */
export function shotCam(cam, p, k) { const y0 = p.inside ? LIB.y : 0, s = p.shot, t = ease(Math.min(1, k)) * 0.75 + Math.min(1, k) * 0.25, L = (i) => lerp(s[0][i], s[1][i], t); A.set(L(0), L(2) + y0, -L(1)); B.set(L(3), L(5) + y0, -L(4)); cam.position.copy(A); cam.up.set(0, 1, 0); cam.lookAt(B); if (cam.fov !== 58) { cam.fov = 58; cam.updateProjectionMatrix(); } }

export class Tour {
  constructor(app) { this.app = app; this.stops = TOUR.map((i) => byId[i]); this.on = false; }
  async start(i = 0) { const a = this.app; this.on = true; this.play = true; this.i = -1; this.busy = false; a.ui.tourShow(true, this.stops.length); a.ui.tourPlay(true); a.ui.hud(false); await this.to(i); }
  async to(i) { if (this.busy) return; if (i >= this.stops.length) return this.leave(true); i = Math.max(0, i); this.busy = true; const a = this.app; await a.ui.fade(true); if (!this.on) { this.busy = false; return a.ui.fade(false); } const p = this.p = this.stops[i]; this.i = i; this.t = 0; a.setInside(!!p.inside); shotCam(a.camera, p, 0); this.dur = Math.max(10, p.say.length / 14.5 + 1.5); a.visit(p, true); a.ui.tourStop(p, i); a.audio.say(p.say, a.s.voice); await new Promise((r) => setTimeout(r, 60)); a.ui.fade(false); this.busy = false; }
  go(d) { this.to(this.i + d); }
  toggle() { this.play = !this.play; this.app.ui.tourPlay(this.play); if (window.speechSynthesis) this.play ? speechSynthesis.resume() : speechSynthesis.pause(); }
  voice(on) { this.app.audio.say(this.p?.say, on); }
  async leave(walk) { if (!this.on) return; const a = this.app, p = this.p; this.on = false; a.audio.say('', false); a.ui.tourShow(false); if (walk && p) await a.goto(p.id); else await (a.from ? a.enter(a.from) : a.home()); }
  update(dt) { if (!this.p) return; if (this.play && !this.busy) this.t += dt; const k = this.t / this.dur; shotCam(this.app.camera, this.p, k); this.app.ui.tourProg(this.i, Math.min(1, k)); if (k >= 1 && !this.busy && !(this.app.s.voice && window.speechSynthesis?.speaking && k < 1.8)) this.to(this.i + 1); }
}
