// Development helper only: step the app by hand and lay several views out on one sheet.
import { byId } from './data/places.js';
import { shotCam } from './play/tour.js';
const A = () => window.APP;
window.S = (keys, sec) => { const a = A(); a.hold = true; for (const k of keys) a.keys.add(k); const n = Math.round(sec * 60); for (let i = 0; i < n; i++) a.tick(1 / 60, false); for (const k of keys) a.keys.delete(k); a.tick(1 / 60); a.tick(1 / 60); const p = a.player.p; return [p.x.toFixed(1), (-p.z).toFixed(1), p.y.toFixed(2), a.ui.plateB.textContent, a.ui.pl || ''].join(' | '); };
window.AT = (e, n, d, h) => { const P = A().player; P.mode = 'walk'; P.place(e, n, d, h); P.eyeY = P.p.y + 1.62; A().cur = undefined; return window.S([], 0.2); };
const cam = (fn) => { const a = A(); a.hold = true; a.state = 'shot'; const o = a.play; a.play = fn; a.lampN = 0; a.W.forest.last.set(1e9, 0, 0); a.tick(1 / 60); a.lampN = 0; a.tick(1 / 60); a.play = o; a.state = 'play'; };
window.V = (e, n, h, te, tn, th, fov = 62) => { const c = A().camera; cam(() => { c.position.set(e, h, -n); c.up.set(0, 1, 0); c.lookAt(te, th, -tn); if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); } }); return 1; };
window.TIME = (t) => { A().setTime(t, true); A().sky.refreshEnv(); return t; };
/** items: ['ab1', 0.5] for a tour shot or [e, n, h, te, tn, th, fov?] for a free view. */
window.SHEET = (items, cols = 3, label = true) => {
  document.getElementById('sheet')?.remove(); const a = A(), src = a.renderer.domElement, c = document.createElement('canvas'), W = innerWidth, w = W / cols, h = w * innerHeight / innerWidth, d = devicePixelRatio || 1; c.id = 'sheet'; c.width = W * d; c.height = Math.ceil(items.length / cols) * h * d; c.style.cssText = `position:fixed;left:0;top:0;width:${W}px;z-index:99;background:#222`; const g = c.getContext('2d'); g.scale(d, d); g.imageSmoothingQuality = 'high';
  items.forEach((it, i) => { if (typeof it[0] === 'string') { const p = byId[it[0]]; if (a.inside !== !!p.inside) a.setInside(!!p.inside); cam(() => shotCam(a.camera, p, it[1])); } else { if (a.inside !== it[2] < -20) a.setInside(it[2] < -20); window.V(...it); } const x = (i % cols) * w, y = Math.floor(i / cols) * h; g.drawImage(src, x, y, w - 2, h - 2); if (label) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x, y, 130, 17); g.fillStyle = '#fff'; g.font = '12px sans-serif'; g.fillText(it.slice(0, 5).join(' '), x + 4, y + 13); } }); document.body.append(c); return items.length;
};
window.OFF = () => document.getElementById('sheet')?.remove();
// Finds camera spots with a clear view of a set of points: trees count as ellipsoids, walls come from the collision world.
const SIZE = { neem: [4.6, 2.8, 9.4], pilkhan: [5.4, 2.6, 9.6], gulmohar: [5.6, 3, 8.6], young: [2.2, 1.6, 4.8], champa: [2.4, 1.5, 4.2], ashoka: [1.4, 0.4, 9], palm: [2.6, 5, 9], cloud: [1.2, 0.4, 2.6], araucaria: [2, 0.6, 8], ball: [0.7, 0.2, 1.6], bamboo: [2.4, 0, 7], banana: [1.8, 0.8, 3.6] };
window.CLEAR = (pts, c, R, { hs = [1.9, 3, 4.6], step = 2, look, minD = 8, maxD = 60 } = {}) => {
  const V3 = APP.camera.position.constructor, col = APP.W.col, out = [], P = pts.map((p) => new V3(p[0], p[2], -p[1])), L = look || pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length, a[2] + p[2] / pts.length], [0, 0, 0]);
  const T = APP.W.trees.filter((t) => SIZE[t.sp] && Math.hypot(t.e - c[0], t.n - c[1]) < R + maxD).map((t) => { const [r, a, b] = SIZE[t.sp]; return { e: t.e, n: t.n, r: r * t.s, y: t.h + (a + b) / 2 * t.s, ry: (b - a) / 2 * t.s }; });
  const lamps = APP.W.X.lamps.map((l) => [l[0], -l[2], l[1]]);
  const hit = (o, d, D) => { for (const t of T) { const x = (o.x - t.e) / t.r, y = (o.y - t.y) / t.ry, z = (o.z + t.n) / t.r, a = d.x / t.r, b = d.y / t.ry, c0 = d.z / t.r, A0 = a * a + b * b + c0 * c0, B0 = x * a + y * b + z * c0, C0 = x * x + y * y + z * z - 1, q = B0 * B0 - A0 * C0; if (C0 < 0) return true; if (q > 0) { const s = (-B0 - Math.sqrt(q)) / A0; if (s > 0 && s < D) return true; } } for (const l of lamps) { const u = (l[0] - o.x) * d.x + (-l[1] - o.z) * d.z, dd = d.x * d.x + d.z * d.z, s = u / dd; if (s > 0 && s < D && Math.hypot(o.x + d.x * s - l[0], o.z + d.z * s + l[1]) < 0.35 && o.y + d.y * s < l[2] + 0.4) return true; } return false; };
  for (let e = c[0] - R; e <= c[0] + R; e += step) for (let n = c[1] - R; n <= c[1] + R; n += step) { if (Math.hypot(e - c[0], n - c[1]) > R) continue; const g = col.floor(e, 0.6, -n), d0 = Math.hypot(L[0] - e, L[1] - n); if (d0 < minD || d0 > maxD) continue;
    for (const h of hs) { const o = new V3(e, (isFinite(g) ? g : 0) + h, -n); let s = 0, near = Infinity; for (let a = 0; a < 8; a++) near = Math.min(near, col.ray(o, new V3(Math.cos(a * 0.785), 0, Math.sin(a * 0.785)), 3)); if (near < 1.2) continue; let ang = 0; P.forEach((p) => { const d = p.clone().sub(o), D = d.length(); d.divideScalar(D); const w = Math.atan2(d.x, d.z) - Math.atan2(L[0] - o.x, -L[1] - o.z), dw = Math.abs(Math.atan2(Math.sin(w), Math.cos(w))); ang = Math.max(ang, dw); if (dw < 0.66 && !hit(o, d, D - 0.6) && col.ray(o, d, D - 0.6) === Infinity) s++; }); out.push({ s: s / P.length, e: +e.toFixed(1), n: +n.toFixed(1), h, d: +d0.toFixed(1), ang: +ang.toFixed(2) }); } }
  out.sort((a, b) => b.s - a.s || b.ang - a.ang); return { L: L.map((v) => +v.toFixed(1)), top: out.slice(0, 400) };
};
/** Spread-out best spots for one subject. */
window.PICK = (r, k = 4, gap = 7) => { const o = []; for (const c of r.top) if (o.every((q) => Math.hypot(q.e - c.e, q.n - c.n) > gap)) { o.push(c); if (o.length === k) break; } return o; };

/** Milliseconds per frame at a few fixed spots: median of several short runs, waiting for the GPU each frame. */
globalThis.TIMEIT = (spots = { avenue: [60, -101, 180], court: [-22, -139, 215], field: [-2, -44, 90], temple: [59, 72, 183] }, runs = 5, n = 8) => {
  const a = globalThis.APP, gl = a.renderer.getContext(), px = new Uint8Array(4), ad = a.adapt, o = { size: a.renderer.domElement.width + 'x' + a.renderer.domElement.height, tier: a.q === undefined ? '' : a.s.quality }; a.adapt = () => {}; a.hold = true;
  for (const [k, v] of Object.entries(spots)) { globalThis.AT(...v); const R = []; for (let i = 0; i < runs; i++) { let t = 0; for (let j = 0; j < n + 2; j++) { if (j === 2) t = performance.now(); a.tick(1 / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } R.push((performance.now() - t) / n); } R.sort((x, y) => x - y); o[k] = [+R[runs >> 1].toFixed(1), a.post.calls, Math.round(a.post.tris / 1000) + 'k']; }
  a.adapt = ad; return o;
};
/** Everyone side by side, for looking at bodies and poses. */
window.WHOS = ['m0', 'm1', 'm2', 'm3', 'm4', 'sir', 'guard', 'f0', 'f1', 'f2', 'f3', 'maam', 'sm', 'sf'];
window.LINE = async (poses = [0], deg = -90, ids = window.WHOS, o = {}) => { for (let i = 0; i < 80 && !window.APP; i++) await new Promise((r) => setTimeout(r, 400)); const a = A(), P = a.W.people; a.hold = true; a.state = 'play'; a.ui.home(false); P.a = P.a.filter((p) => !p.test); ids.forEach((who, i) => { const q = P.add({ x: -9 + i * 0.95, y: -100, deg, pose: poses[i % poses.length], who, test: 1, ...o }); q.rank = 0; q.h = 0.1; q.bag = o.bag ?? i % 2; q.at = o.at ?? 0; q.talk = 1; q.pt = 1; }); return ids.length; };
