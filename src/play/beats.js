// Original loops in the style of what comes out of car windows in western UP: a Haryanvi ragni beat, a Punjabi bhangra
// beat and Delhi hip-hop. Composed here note by note and rendered once, so nothing is copied and nothing is downloaded.
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

/** A tiny drum and synth kit that writes into an OfflineAudioContext. */
function kit(c, out) {
  const len = c.sampleRate, nb = c.createBuffer(1, len, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const env = (g, t, a, peak, dur) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); };
  const osc = (type, f, t, dur, g, a = 0.003, to = null, sweep = dur, dst = out) => { const o = c.createOscillator(), G = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + sweep); env(G, t, a, g, dur); o.connect(G).connect(dst); o.start(t); o.stop(t + dur + 0.02); return o; };
  const noise = (type, f, q, t, dur, g, dst = out) => { const s = c.createBufferSource(), F = c.createBiquadFilter(), G = c.createGain(); s.buffer = nb; F.type = type; F.frequency.value = f; F.Q.value = q; env(G, t, 0.002, g, dur); s.connect(F).connect(G).connect(dst); s.start(t, (t * 7.3) % 0.6, dur + 0.05); };
  return {
    osc, noise,
    kick: (t, g = 1) => { osc('sine', 150, t, 0.34, 0.9 * g, 0.002, 44, 0.11); noise('lowpass', 1800, 0.5, t, 0.012, 0.35 * g); },
    sub: (t, m, dur, g = 0.8) => { osc('sine', hz(m) * 1.6, t, dur, g, 0.004, hz(m), 0.05); osc('triangle', hz(m) * 2, t, dur * 0.7, g * 0.12, 0.004); },
    dha: (t, g = 1) => { osc('sine', 118, t, 0.3, 0.75 * g, 0.002, 66, 0.12); noise('bandpass', 420, 1.2, t, 0.08, 0.4 * g); noise('bandpass', 2400, 1.4, t, 0.05, 0.3 * g); }, // both heads of the dhol
    na: (t, g = 1) => { noise('bandpass', 2700, 2.2, t, 0.055, 0.6 * g); osc('triangle', 410, t, 0.06, 0.25 * g, 0.001, 330, 0.05); }, // the thin head
    ghe: (t, g = 1) => osc('sine', 84, t, 0.36, 0.7 * g, 0.004, 128, 0.22), // the bent bass stroke
    matka: (t, g = 1, hi = 0) => { osc('sine', hi ? 520 : 300, t, 0.12, 0.35 * g, 0.001, hi ? 470 : 250, 0.09); noise('bandpass', hi ? 3200 : 1500, 3, t, 0.03, 0.25 * g); },
    clap: (t, g = 1) => { for (const k of [0, 0.011, 0.023]) noise('bandpass', 1500, 1.1, t + k, k > 0.02 ? 0.16 : 0.02, 0.6 * g); },
    snare: (t, g = 1) => { noise('highpass', 1500, 0.6, t, 0.17, 0.5 * g); osc('triangle', 210, t, 0.1, 0.45 * g, 0.001, 160, 0.07); },
    hat: (t, g = 1, open) => noise('highpass', 7800, 0.8, t, open ? 0.2 : 0.04, 0.24 * g),
    tumbi: (t, m, g = 1) => { const f = hz(m); osc('sawtooth', f, t, 0.16, 0.16 * g, 0.001, f * 0.995); osc('square', f * 2, t, 0.09, 0.07 * g, 0.001); noise('bandpass', 3600, 3, t, 0.012, 0.18 * g); },
    reed: (t, m, dur, g = 1) => { const f = hz(m), F = c.createBiquadFilter(), v = c.createOscillator(), vg = c.createGain(); F.type = 'bandpass'; F.frequency.value = 1500; F.Q.value = 0.9; F.connect(out); v.frequency.value = 5.6; vg.gain.value = f * 0.011; v.connect(vg); for (const [k, q] of [[1, 0.16], [1.006, 0.12], [2, 0.05]]) { const o = c.createOscillator(), G = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * k * 0.94, t); o.frequency.exponentialRampToValueAtTime(f * k, t + 0.05); vg.connect(o.frequency); G.gain.setValueAtTime(0.0001, t); G.gain.linearRampToValueAtTime(q * g * 2, t + 0.03); G.gain.setValueAtTime(q * g * 1.8, t + dur * 0.75); G.gain.linearRampToValueAtTime(0.0001, t + dur); o.connect(G).connect(F); o.start(t); o.stop(t + dur + 0.02); } v.start(t); v.stop(t + dur); },
    bell: (t, m, dur, g = 1) => { const f = hz(m); osc('sine', f, t, dur, 0.2 * g, 0.004); osc('sine', f * 2.76, t, dur * 0.4, 0.05 * g, 0.002); osc('triangle', f * 0.5, t, dur * 0.8, 0.09 * g, 0.01); },
  };
}

const STYLES = {
  // Haryanvi: matka and dholak swing, a been-like reed lead, heavy bass on one and the off-beat
  haryanvi: { bpm: 98, bars: 8, play(k, T, bar, B) {
    const L = [[62, 0, 1], [65, 1, 0.5], [67, 1.5, 0.5], [69, 2, 1.5], [67, 3.5, 0.5]], M = [[69, 0, 0.5], [70, 0.5, 0.5], [69, 1, 0.5], [67, 1.5, 0.5], [65, 2, 0.5], [67, 2.5, 0.5], [62, 3, 1]], N = [[74, 0, 1.5], [72, 1.5, 0.5], [70, 2, 0.5], [69, 2.5, 0.5], [67, 3, 1]], O = [[65, 0, 0.5], [67, 0.5, 0.5], [65, 1, 0.5], [63, 1.5, 0.5], [62, 2, 2]];
    k.kick(T(0)); k.kick(T(1.5), 0.7); k.kick(T(2)); k.clap(T(1), 0.8); k.clap(T(3), 0.8); for (let i = 0; i < 8; i++) { k.matka(T(i / 2), i % 2 ? 0.7 : 1, i % 4 === 3); k.hat(T(i / 2 + 0.25), 0.5); } for (const q of [0, 0.75, 1.5, 2.25, 2.75, 3.5]) k.dha(T(q), 0.55); if (B % 4 === 3) for (const q of [3, 3.25, 3.5, 3.75]) k.na(T(q), 0.9);
    const r = [38, 38, 36, 38][B % 4]; k.sub(T(0), r, 0.55); k.sub(T(1.5), r, 0.3); k.sub(T(2), r + (B % 2 ? 3 : 0), 0.6); for (const [m, q, d] of [L, M, N, O][B % 4]) k.reed(T(q), m, d * bar / 4 * 0.95, B > 3 ? 1 : 0.8); if (B > 3) for (let i = 0; i < 4; i++) k.tumbi(T(i + 0.5), 74, 0.8);
  } },
  // Punjabi: the chaal beat of the dhol, a tumbi riff, long sliding sub bass
  punjabi: { bpm: 94, bars: 8, play(k, T, bar, B) {
    const s = 1 / 6; for (const h of [0, 2]) { k.dha(T(h)); k.na(T(h + 0.5 + s * 0.5), 0.8); k.na(T(h + 0.75 + s * 0.5), 0.6); k.dha(T(h + 1), 0.8); k.na(T(h + 1.5 + s * 0.5), 0.8); k.ghe(T(h + 1.75), 0.7); } k.kick(T(0)); k.kick(T(1.75), 0.6); k.kick(T(2.5), 0.8); k.snare(T(1), 0.7); k.snare(T(3), 0.7); for (let i = 0; i < 16; i++) k.hat(T(i / 4), i % 4 === 2 ? 0.8 : 0.35);
    const R = [[0, 76], [0.5, 76], [0.75, 79], [1, 76], [1.5, 74], [2, 76], [2.5, 71], [2.75, 72], [3, 74], [3.5, 72]], Q = [[0, 79], [0.5, 79], [0.75, 81], [1, 79], [1.5, 76], [2, 74], [2.5, 76], [3, 72], [3.5, 71]]; for (const [q, m] of B % 2 ? Q : R) k.tumbi(T(q), m - (B % 4 === 3 ? 2 : 0), 1); const r = [40, 40, 36, 38][B % 4]; k.sub(T(0), r, 1.1); k.sub(T(2.5), r, 0.6); if (B > 3) k.reed(T(0), [64, 67, 64, 62][B % 4], bar * 0.9, 0.5);
  } },
  // Delhi hip-hop: half-time 808s, rolling hats, a dark bell figure
  hiphop: { bpm: 142, bars: 8, play(k, T, bar, B) {
    k.kick(T(0)); k.kick(T(1.25), 0.8); if (B % 2) k.kick(T(3.25), 0.8); k.snare(T(2), 1.1); k.clap(T(2), 0.7); for (let i = 0; i < 8; i++) k.hat(T(i / 2), i % 2 ? 0.6 : 0.9); if (B % 4 === 1) for (let i = 0; i < 6; i++) k.hat(T(3 + i / 6), 0.4 + i * 0.08); if (B % 4 === 3) for (let i = 0; i < 8; i++) k.hat(T(2 + i / 8), 0.5); k.hat(T(1.5), 0.7, 1);
    const r = [33, 33, 29, 28][B >> 1 & 3]; k.sub(T(0), r, 0.8, 0.95); k.sub(T(1.25), r, 0.45, 0.8); if (B % 2) k.sub(T(3.25), r + 12, 0.3, 0.7); const b = [[69, 0], [72, 0.5], [76, 1], [75, 2], [72, 3]], d = [[69, 0], [72, 0.5], [77, 1], [76, 2], [68, 3]]; for (const [m, q] of (B >> 1) % 2 ? d : b) k.bell(T(q), m, 0.9, B % 2 ? 0.6 : 1);
  } },
};

/** One seamless loop of a style as an AudioBuffer. */
export async function beat(style, rate = 32000) {
  const S = STYLES[style], bar = 240 / S.bpm, len = bar * S.bars, c = new OfflineAudioContext(1, Math.ceil((len + 1.2) * rate), rate), comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(c.destination); const k = kit(c, comp);
  for (let B = 0; B < S.bars; B++) S.play(k, (q) => B * bar + q * bar / 4, bar, B); const r = await c.startRendering(), n = Math.round(len * rate), o = new AudioBuffer({ length: n, numberOfChannels: 1, sampleRate: rate }), a = r.getChannelData(0), b = o.getChannelData(0); let m = 0; for (let i = 0; i < n; i++) { b[i] = a[i] + (n + i < a.length ? a[n + i] : 0); m = Math.max(m, Math.abs(b[i])); } for (let i = 0; i < n; i++) b[i] *= 0.9 / m; return o; // the ringing end is laid over the start
}
