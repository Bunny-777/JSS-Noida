import { clamp, lerp } from '../engine/util.js';

// Every sound is synthesised, so there is nothing to download and nothing to license.
export class Audio {
  constructor() { this.on = true; this.vol = 0.7; this.ctx = null; this.t = 0; this.next = { bird: 1, caw: 6, talk: 0 }; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const c = this.ctx = new AC(), out = this.out = c.createGain(); out.gain.value = 0; const comp = c.createDynamicsCompressor(); out.connect(comp).connect(c.destination);
    const len = c.sampleRate * 3, b = this.noise = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; l = l * 0.97 + w * 0.03; d[i] = w * 0.35 + l * 3; }
    const bed = (type, f, q, g) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; const F = c.createBiquadFilter(); F.type = type; F.frequency.value = f; F.Q.value = q; const G = c.createGain(); G.gain.value = g; s.connect(F).connect(G).connect(out); s.start(0, Math.random() * 2); return { F, G }; };
    this.wind = bed('bandpass', 420, 0.6, 0); this.city = bed('lowpass', 150, 0.4, 0); this.leaf = bed('bandpass', 3400, 0.7, 0); this.room = bed('lowpass', 260, 0.7, 0); this.roll = bed('bandpass', 240, 0.8, 0);
    const o = c.createOscillator(), o2 = c.createOscillator(), mg = this.motor = c.createGain(), mf = c.createBiquadFilter(); o.type = 'sawtooth'; o2.type = 'triangle'; mf.type = 'lowpass'; mf.frequency.value = 900; mg.gain.value = 0; o.connect(mf); o2.connect(mf); mf.connect(mg).connect(out); o.start(); o2.start(); this.mo = [o, o2];
    const k = c.createOscillator(), kg = this.crick = c.createGain(), am = c.createOscillator(), ag = c.createGain(), pre = c.createGain(); k.frequency.value = 4350; am.type = 'square'; am.frequency.value = 17; ag.gain.value = 0.5; pre.gain.value = 0.5; am.connect(ag).connect(pre.gain); k.connect(pre).connect(kg).connect(out); kg.gain.value = 0; k.start(); am.start(); this.mute();
  }
  mute() { if (this.ctx) this.out.gain.setTargetAtTime(this.on ? this.vol * 0.9 : 0, this.ctx.currentTime, 0.12); }
  set(on, vol) { this.on = on; this.vol = vol; this.mute(); }
  pan(p) { const n = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null; if (n) { n.pan.value = clamp(p, -1, 1); n.connect(this.out); } return n || this.out; }
  tone(f0, f1, t0, dur, g, type = 'sine', dst = this.out) { const c = this.ctx, o = c.createOscillator(), G = c.createGain(), t = c.currentTime + t0; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); G.gain.setValueAtTime(0.0001, t); G.gain.linearRampToValueAtTime(g, t + dur * 0.2); G.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(G).connect(dst); o.start(t); o.stop(t + dur + 0.05); }
  burst(f, q, dur, g, type = 'bandpass', dst = this.out) { const c = this.ctx, s = c.createBufferSource(), F = c.createBiquadFilter(), G = c.createGain(), t = c.currentTime; s.buffer = this.noise; F.type = type; F.frequency.value = f; F.Q.value = q; G.gain.setValueAtTime(g * 1.9, t); G.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(F).connect(G).connect(dst); s.start(t, Math.random() * 2.5, dur + 0.05); }
  ok() { return this.ctx && this.on && this.ctx.state === 'running'; }
  tick() { this.start(); if (this.ok()) this.tone(620, 520, 0, 0.07, 0.05, 'triangle'); }
  step(kind, run) { if (!this.ok()) return; const v = (run ? 0.3 : 0.17) * (0.8 + Math.random() * 0.4); if (kind === 'grass') this.burst(1100 + Math.random() * 500, 0.7, 0.13, v * 0.8); else if (kind === 'in') { this.burst(1900, 1.4, 0.06, v * 0.7); this.tone(150, 80, 0, 0.07, v * 0.4); } else { this.burst(700 + Math.random() * 260, 0.9, 0.09, v); this.tone(120, 65, 0, 0.07, v * 0.35); } }
  land(v = 1) { if (this.ok()) this.burst(420, 0.8, 0.16, 0.36 * v); }
  kick(v = 1) { if (this.ok() && v > 0.03) { this.burst(240, 0.9, 0.12, 0.5 * v); this.tone(130, 62, 0, 0.12, 0.16 * v); } }
  door() { if (this.ok()) { this.burst(300, 1.2, 0.35, 0.3); this.tone(240, 90, 0.05, 0.3, 0.06, 'sawtooth'); } }
  bell() { if (!this.ok()) return; const f = 523; for (const [r, g, d] of [[1, 0.2, 4.4], [2.01, 0.13, 3.2], [2.76, 0.1, 2.4], [4.07, 0.07, 1.7], [5.43, 0.05, 1.1], [0.5, 0.08, 4.8]]) { const c = this.ctx, o = c.createOscillator(), G = c.createGain(), t = c.currentTime; o.frequency.value = f * r; G.gain.setValueAtTime(g, t); G.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(G).connect(this.out); o.start(t); o.stop(t + d + 0.1); } }
  shutter() { if (this.ok()) { this.burst(2600, 0.8, 0.05, 0.4); setTimeout(() => this.ok() && this.burst(1700, 0.8, 0.07, 0.3), 90); } }
  chime() { if (this.ok()) [659, 880, 1109].forEach((f, i) => this.tone(f, f * 0.998, i * 0.09, 0.5, 0.07, 'triangle')); }
  bird(night) { const D = this.pan(Math.random() * 2 - 1), k = Math.random(), g = 0.015 + Math.random() * 0.03; if (night) return; if (k < 0.45) { const n = 2 + Math.floor(Math.random() * 5), f = 3000 + Math.random() * 1500; for (let i = 0; i < n; i++) this.tone(f * (1 + Math.random() * 0.12), f * 0.78, i * 0.11, 0.07, g, 'sine', D); } else if (k < 0.75) { const n = 3 + Math.floor(Math.random() * 3), f = 780 + Math.random() * 90; for (let i = 0; i < n; i++) { this.tone(f * (1 + i * 0.05), f * (1.12 + i * 0.05), i * 0.62, 0.17, g * 1.1, 'sine', D); this.tone(f * (1.2 + i * 0.06), f * (1.42 + i * 0.06), i * 0.62 + 0.18, 0.26, g * 1.3, 'sine', D); } } else { const f = 2100 + Math.random() * 600; this.tone(f, f * 1.5, 0, 0.12, g, 'triangle', D); this.tone(f * 1.5, f * 1.1, 0.13, 0.16, g, 'triangle', D); } }
  update(dt, s) { // s: {inside, night, road (0..1), high, cart speed or null, wind}
    if (!this.ctx || this.ctx.state !== 'running') return; const T = this.ctx.currentTime, set = (g, v) => g.gain.setTargetAtTime(v, T, 0.4), out = s.inside ? 0 : 1; this.t += dt; const gust = 0.6 + 0.4 * Math.sin(this.t * 0.31) * Math.sin(this.t * 0.13 + 1);
    set(this.wind.G, out * (0.05 + s.high * 0.16) * gust); set(this.leaf.G, out * 0.012 * gust * (1 - s.high)); set(this.city.G, out * (0.1 + 0.16 * s.road) * (1 - 0.4 * s.night)); set(this.room.G, s.inside ? 0.12 : 0); set(this.crick, out * s.night * 0.006 * (1 - s.high));
    const v = s.cart ?? 0, a = Math.abs(v); this.motor.gain.setTargetAtTime(s.cart === null ? 0 : 0.012 + a * 0.004, T, 0.1); this.mo[0].frequency.setTargetAtTime(62 + a * 34, T, 0.08); this.mo[1].frequency.setTargetAtTime(248 + a * 92, T, 0.08); this.roll.G.gain.setTargetAtTime(s.cart === null ? 0 : Math.min(0.22, a * 0.03), T, 0.12);
    if (out && this.on && (this.next.bird -= dt) < 0) { this.next.bird = lerp(1.6, 7, Math.random()); if (s.high < 0.6) this.bird(s.night > 0.4); }
  }
  /** Optional read-aloud for the tour, using whatever English voice the device has. */
  say(text, on) { const S = window.speechSynthesis; if (!S) return; S.cancel(); if (!on || !text) return; const u = new SpeechSynthesisUtterance(text), V = S.getVoices(); u.voice = V.find((v) => /en[-_]IN/i.test(v.lang)) || V.find((v) => /en[-_]GB/i.test(v.lang)) || V.find((v) => /^en/i.test(v.lang)) || null; u.rate = 0.98; u.volume = Math.min(1, this.vol + 0.2); S.speak(u); }
}
