import { icon } from '../ui/icons.js';
import { clamp } from '../engine/util.js';
import { beat } from './beats.js';

// Official uploads on YouTube, played in YouTube's own player. [video, title, artist]
const TUBE = [
  ['DAgdlvowrng', 'Main Vohe', 'Masoom Sharma'], ['TZnAkDTUE0Y', 'Sarpanch', 'Masoom Sharma'], ['2Pta29pxTbk', 'Madam Ji', 'Masoom Sharma'], ['djv0XCcB9QE', '60 Lakh', 'Masoom Sharma'], ['ixCItqPy52o', 'Kaun Marvana', 'Masoom Sharma'],
  ['DvdFsbJFBfA', 'Nothing Lasts', 'Karan Aujla, DIVINE'], ['Z8IRRphKFZA', 'Courtside', 'Karan Aujla'], ['aFWDOFg7X2A', 'On Top', 'Karan Aujla'],
  ['7pNo-geT_MA', 'Brand New', 'Seedhe Maut'], ['pJQVFwtzrZM', 'MMM / Yaad', 'Seedhe Maut'],
];
const LOOPS = [['haryanvi', 'Haryanvi dhol mix'], ['punjabi', 'Punjabi bhangra mix'], ['hiphop', 'Delhi hip-hop mix']];
const $ = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** The visitor's own songs, kept in this browser only. */
const shelf = {
  open: () => new Promise((ok, no) => { const r = indexedDB.open('jss-songs', 1); r.onupgradeneeded = () => r.result.createObjectStore('songs', { keyPath: 'name' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }),
  async run(mode, f) { const db = await this.open(); try { return await new Promise((ok, no) => { const t = db.transaction('songs', mode), q = f(t.objectStore('songs')); t.oncomplete = () => ok(q?.result); t.onerror = () => no(t.error); }); } finally { db.close(); } },
  all() { return this.run('readonly', (s) => s.getAll()); }, put(name, blob) { return this.run('readwrite', (s) => s.put({ name, blob })); }, drop(name) { return this.run('readwrite', (s) => s.delete(name)); },
};

/** Music in cars: the visitor's own stereo, and what comes out of the cars that drive past. */
export class Stereo {
  constructor(app) {
    this.app = app; this.loops = {}; this.own = []; this.cars = new Map(); this.now = null; this.n = 0; this.build(); shelf.all().then((L) => { for (const s of L || []) this.own.push({ name: s.name, url: URL.createObjectURL(s.blob) }); this.list(); }).catch(() => {});
    // which cars have their windows down
    let i = 0; for (const v of app.W.cars.list) if (v.busy && !app.W.cars.info[v.k].two) v.tune = i++; this.many = i;
  }
  loop(k) { return (this.loops[k] ??= beat(k)); }
  build() {
    const e = this.el = $(`<section id="stereo" hidden aria-label="Car stereo"><header><b>Car stereo</b><span class="on"></span><button class="x" aria-label="Close the stereo">${icon('close', 18)}</button></header><div class="tube" hidden></div><div class="songs"></div><footer><button class="btn soft add">Add your own songs</button><button class="btn soft off">Stop</button><input type="file" accept="audio/*" multiple hidden></footer></section>`); this.app.ui.root.append(e); this.q = (s) => e.querySelector(s); const f = this.q('input');
    this.q('.x').onclick = () => { if (e.classList.contains('small')) this.stop(); this.show(false); }; this.q('.off').onclick = () => this.stop(); this.q('.add').onclick = () => f.click(); f.onchange = async () => { for (const s of f.files) { const name = s.name.replace(/\.[^.]+$/, ''); if (!this.own.some((o) => o.name === name)) this.own.push({ name, url: URL.createObjectURL(s) }); try { await shelf.put(name, s); } catch { /* plays until the page is closed */ } } f.value = ''; this.list(); };
    this.q('.songs').onclick = (v) => { const b = v.target.closest('button'); if (!b) return; if (b.dataset.drop) { const o = this.own.find((s) => s.name === b.dataset.drop); this.own.splice(this.own.indexOf(o), 1); shelf.drop(o.name).catch(() => {}); if (this.now?.id === 'own:' + o.name) this.stop(); return this.list(); } this.play(b.dataset.id); }; for (const k of ['keydown', 'keyup']) e.addEventListener(k, (v) => { if (v.code !== 'Escape') v.stopPropagation(); }); this.list();
  }
  list() {
    const b = (id, t, s) => `<button data-id="${esc(id)}" class="${this.now?.id === id ? 'on' : ''}"><b>${esc(t)}</b><span>${esc(s)}</span></button>`;
    this.q('.songs').innerHTML = `<h3>On YouTube</h3>${TUBE.map(([v, t, a]) => b('yt:' + v, t, a)).join('')}<h3>Made for this campus</h3>${LOOPS.map(([k, t]) => b('loop:' + k, t, 'original beat')).join('')}${this.own.length ? `<h3>Your songs</h3>${this.own.map((s) => `<div class="own">${b('own:' + s.name, s.name, 'also heard from passing cars')}<button data-drop="${esc(s.name)}" aria-label="Remove ${esc(s.name)}">${icon('close', 14)}</button></div>`).join('')}` : ''}`; this.q('.on').textContent = this.now?.title || '';
  }
  show(on = this.el.hidden) { this.el.hidden = !on && !this.now?.tube; this.el.classList.toggle('small', !on); if (on) this.app.unlock(); }
  /** Close: a YouTube video stays in sight while it plays, anything else plays on by itself. */
  async play(id) {
    this.stop(true); this.app.audio.start(); const [kind, k] = [id.slice(0, id.indexOf(':')), id.slice(id.indexOf(':') + 1)], A = this.app.audio, c = A.ctx, me = (this.now = { id });
    if (kind === 'yt') { const t = TUBE.find((q) => q[0] === k); me.title = `${t[1]}, ${t[2]}`; me.tube = 1; const f = document.createElement('iframe'); f.width = 320; f.height = 200; f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.title = me.title; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.src = `https://www.youtube-nocookie.com/embed/${k}?autoplay=1&playsinline=1&rel=0`; this.q('.tube').replaceChildren(f); this.q('.tube').hidden = false; }
    else { const g = (me.g = c.createGain()), B = c.createBiquadFilter(); B.type = 'lowshelf'; B.frequency.value = 130; B.gain.value = 5; g.gain.value = 0.42; g.connect(B).connect(A.out); me.f = B; if (kind === 'loop') { me.title = LOOPS.find((q) => q[0] === k)[1]; const b = await this.loop(k); if (this.now !== me) return; me.s = c.createBufferSource(); me.s.buffer = b; me.s.loop = true; me.s.connect(g); me.s.start(); } else { const o = this.own.find((s) => s.name === k); me.title = o.name; me.a = new window.Audio(o.url); me.a.loop = true; c.createMediaElementSource(me.a).connect(g); me.a.play().catch(() => {}); } }
    this.app.task('music'); this.list();
  }
  stop(quiet) { const m = this.now; this.now = null; if (m) { try { m.s?.stop(); } catch { /* over */ } m.a?.pause(); m.g?.disconnect(); m.f?.disconnect(); } this.q('.tube').replaceChildren(); this.q('.tube').hidden = true; if (!quiet) { this.list(); if (this.el.classList.contains('small')) this.el.hidden = true; } }
  /** Turn the music of a car on or off as it comes and goes. */
  async start(v) {
    const A = this.app.audio, c = A.ctx, m = { v, on: 1 }; this.cars.set(v, m); const own = this.own.length && (v.tune % 2 === 0 || this.own.length > 1) ? this.own[(v.tune + (v.lap = (v.lap || 0) + 1)) % this.own.length] : null, b = own ? null : await this.loop(LOOPS[(v.tune + (v.lap || 0)) % 3][0]); if (!m.on) return;
    const pan = (m.pan = c.createPanner()), g = (m.g = c.createGain()), low = c.createBiquadFilter(), hi = c.createBiquadFilter(), hg = (m.hg = c.createGain()); pan.panningModel = 'equalpower'; pan.distanceModel = 'inverse'; pan.refDistance = 5; pan.rolloffFactor = 1.25; low.type = 'lowpass'; low.frequency.value = 240; low.Q.value = 1.1; hi.type = 'bandpass'; hi.frequency.value = 1500; hi.Q.value = 0.35; g.gain.value = 0; hg.gain.value = 0.5; g.connect(low).connect(pan); g.connect(hi).connect(hg).connect(pan); pan.connect(A.out);
    if (own) { m.a = new window.Audio(own.url); m.a.loop = true; m.a.addEventListener('loadedmetadata', () => { m.a.currentTime = Math.min(60, m.a.duration * 0.3); }); c.createMediaElementSource(m.a).connect(g); m.a.play().catch(() => {}); } else { m.s = c.createBufferSource(); m.s.buffer = b; m.s.loop = true; m.s.connect(g); m.s.start(0, Math.random() * b.duration); }
    g.gain.setTargetAtTime(1.5, c.currentTime, 0.5);
  }
  end(m) { this.cars.delete(m.v); m.on = 0; try { m.s?.stop(); } catch { /* over */ } m.a?.pause(); m.pan?.disconnect(); }
  update(dt) {
    const A = this.app.audio, a = this.app; if (this.now?.g) this.now.g.gain.setTargetAtTime(a.cart ? 0.42 : 0.16, A.ctx.currentTime, 0.3); if ((this.n = (this.n + 1) % 3)) return; dt *= 3; const c = a.camera.position, quiet = !A.ok() || a.inside || a.state === 'tour' || a.state === 'home' || this.now?.tube;
    for (const v of a.W.cars.list) {
      if (v.tune === undefined) continue; const dx = v.e - c.x, dz = -v.n - c.z, d = Math.hypot(dx, dz, c.y), m = this.cars.get(v); if (v === a.cart?.v || quiet || d > 95) { if (m) this.end(m); continue; } if (!m) { if (d < 80) this.start(v); continue; } if (!m.pan) continue;
      const P = m.pan.positionX, y = v.h + 1; if (P) { P.value = v.e; m.pan.positionY.value = y; m.pan.positionZ.value = -v.n; } else m.pan.setPosition(v.e, y, -v.n); const w = m.d === undefined ? 0 : (d - m.d) / Math.max(dt, 1e-3); m.d = d; m.r = (m.r ?? 1) + (clamp(1 - w / 340, 0.94, 1.06) - (m.r ?? 1)) * 0.2; if (m.s) m.s.playbackRate.value = m.r; m.hg.gain.value = 0.25 + 0.55 / (1 + d * 0.08); if (d < 9) a.social.music(v.e, v.n);
    }
  }
}
