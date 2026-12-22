import * as THREE from 'three';
import { rng, clamp, lerp, smooth } from './util.js';

// All surface textures are generated at load time, so nothing is downloaded and
// no third-party photo is redistributed. Row 0 is v = 0 (bottom).

export function layer(size, cells, seed, cellsY = cells) {
  const r = rng(seed), g = new Float32Array(cells * cellsY);
  for (let i = 0; i < g.length; i++) g[i] = r();
  const out = new Float32Array(size * size);
  const i0 = new Int32Array(size), i1 = new Int32Array(size), t = new Float32Array(size);
  for (let x = 0; x < size; x++) { const f = x / size * cells, a = Math.floor(f), k = f - a; i0[x] = a; i1[x] = (a + 1) % cells; t[x] = k * k * (3 - 2 * k); }
  for (let y = 0; y < size; y++) {
    const f = y / size * cellsY, a = Math.floor(f), k0 = f - a, k = k0 * k0 * (3 - 2 * k0), A = a * cells, B = ((a + 1) % cellsY) * cells;
    for (let x = 0, o = y * size; x < size; x++, o++) {
      const p = g[A + i0[x]], q = g[A + i1[x]], u = g[B + i0[x]], v = g[B + i1[x]], tx = t[x];
      const m = p + (q - p) * tx, n = u + (v - u) * tx;
      out[o] = m + (n - m) * k;
    }
  }
  return out;
}
const memo = new Map();
export function fbm(size, cells, oct, seed, gain = 0.5) {
  const key = [size, cells, oct, seed, gain].join();
  if (memo.has(key)) return memo.get(key);
  const out = new Float32Array(size * size); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const c = cells << o; if (c > size) break;
    const l = layer(size, c, seed * 131 + o * 17); tot += amp;
    for (let i = 0; i < out.length; i++) out[i] += l[i] * amp;
    amp *= gain;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  memo.set(key, out);
  return out;
}
export const freeNoise = () => memo.clear();

let ANISO = 8;
export const setAniso = (a) => { ANISO = a; };

export function dataTex(data, w, h, srgb = true) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = ANISO; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true;
  return t;
}
export function paint(size, fn) {
  const d = new Uint8Array(size * size * 4), o = [0, 0, 0, 255];
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    o[3] = 255; fn(x, y, i, o);
    d[i * 4] = clamp(o[0], 0, 255); d[i * 4 + 1] = clamp(o[1], 0, 255); d[i * 4 + 2] = clamp(o[2], 0, 255); d[i * 4 + 3] = clamp(o[3], 0, 255);
  }
  return d;
}
export function normalFrom(H, size, k) {
  const m = size - 1;
  return dataTex(paint(size, (x, y, i, o) => {
    const l = H[y * size + ((x - 1) & m)], r = H[y * size + ((x + 1) & m)], d = H[((y - 1) & m) * size + x], u = H[((y + 1) & m) * size + x];
    let nx = (l - r) * k, ny = (d - u) * k; const L = 1 / Math.hypot(nx, ny, 1);
    o[0] = (nx * L * 0.5 + 0.5) * 255; o[1] = (ny * L * 0.5 + 0.5) * 255; o[2] = (L * 0.5 + 0.5) * 255;
  }), size, size, false);
}
export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: !!o.fix }); draw(g, w, h);
  if (o.fix) return fixAlpha(g, w, h, o);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = o.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = ANISO;
  if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** Give transparent texels the average opaque colour so mipmaps don't grow dark fringes. */
export function fixAlpha(g, w, h) {
  const im = g.getImageData(0, 0, w, h), s = im.data; let r = 0, gr = 0, b = 0, n = 0;
  for (let i = 0; i < s.length; i += 4) if (s[i + 3] > 200) { r += s[i]; gr += s[i + 1]; b += s[i + 2]; n++; }
  n = n || 1; r /= n; gr /= n; b /= n;
  const d = new Uint8Array(s.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, j = ((h - 1 - y) * w + x) * 4, a = s[i + 3] / 255;
    d[j] = s[i] * a + r * (1 - a); d[j + 1] = s[i + 1] * a + gr * (1 - a); d[j + 2] = s[i + 2] * a + b * (1 - a); d[j + 3] = s[i + 3];
  }
  return dataTex(d, w, h, true);
}

const setRep = (t, m) => { t.repeat.set(1 / m, 1 / m); return t; };

function voronoi(size, n, seed, jitter = 0.9, sy = 1) {
  const r = rng(seed), px = new Float32Array(n * n), py = new Float32Array(n * n), id = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) { px[i] = 0.5 + (r() - 0.5) * jitter; py[i] = 0.5 + (r() - 0.5) * jitter; id[i] = r(); }
  const F = new Float32Array(size * size), I = new Float32Array(size * size);
  const wx = fbm(size, 8, 2, seed + 3), wy = fbm(size, 8, 2, seed + 4);
  for (let y = 0, k = 0; y < size; y++) for (let x = 0; x < size; x++, k++) {
    const fx = x / size * n + (wx[k] - 0.5) * 0.5, fy = y / size * n + (wy[k] - 0.5) * 0.5, cx = Math.floor(fx), cy = Math.floor(fy);
    let a = 9, b = 9, ii = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const q = ((cy + j + n) % n) * n + ((cx + i + n) % n), dx = cx + i + px[q] - fx, dy = (cy + j + py[q] - fy) * sy, d = Math.sqrt(dx * dx + dy * dy);
      if (d < a) { b = a; a = d; ii = id[q]; } else if (d < b) b = d;
    }
    F[k] = b - a; I[k] = ii;
  }
  return [F, I];
}

export function makeTextures() {
  const T = {};
  const S = 1024, s5 = 512;

  // --- grit-wash plaster, with and without the campus' grooved panel joints -------
  {
    const grit = fbm(S, 256, 2, 5), blot = fbm(S, 4, 4, 9), mid = fbm(S, 32, 3, 12);
    const H = new Float32Array(S * S), Hp = new Float32Array(S * S), groove = new Float32Array(S * S);
    const gw = 4;
    for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
      const dx = Math.min(x, S - x), dy = Math.min(y % (S / 2), S / 2 - y % (S / 2)), d = Math.min(dx, dy) + (mid[i] - 0.5) * 1.2;
      groove[i] = 1 - smooth(gw * 0.45, gw, d);
      Hp[i] = grit[i] * 0.55 + mid[i] * 0.3; H[i] = Hp[i] - groove[i] * 1.6;
    }
    const col = (withG) => paint(S, (x, y, i, o) => {
      const sp = grit[i]; let v = 226 + (sp - 0.5) * 78 + (blot[i] - 0.5) * 34 + (mid[i] - 0.5) * 22;
      if (withG) v *= 1 - groove[i] * 0.5;
      o[0] = v; o[1] = v * (0.985 + (blot[i] - 0.5) * 0.03); o[2] = v * (0.965 + (mid[i] - 0.5) * 0.05);
    });
    T.panel = setRep(dataTex(col(true), S, S), 3.6); T.panelN = setRep(normalFrom(H, S, 1.5), 3.6);
    T.plaster = setRep(dataTex(col(false), S, S), 3.6); T.plasterN = setRep(normalFrom(Hp, S, 1.3), 3.6);
  }
  // --- asphalt --------------------------------------------------------------------
  {
    const a = fbm(s5, 128, 2, 21), b = fbm(s5, 4, 4, 22), c = fbm(s5, 48, 3, 23);
    T.asphalt = setRep(dataTex(paint(s5, (x, y, i, o) => {
      let v = 122 + (a[i] - 0.5) * 52 + (b[i] - 0.5) * 30 + (a[i] > 0.76 ? 22 : 0);
      const crack = Math.abs(c[i] - 0.5) < 0.006 && b[i] > 0.52 ? 0.72 : 1;
      v *= crack; o[0] = v; o[1] = v; o[2] = v * 0.99;
    }), s5, s5), 3);
    T.asphaltN = setRep(normalFrom(a, s5, 1.7), 3);
  }
  // --- interlocking zig-zag pavers -------------------------------------------------
  {
    const rows = 8, cols = 4, g = fbm(s5, 64, 3, 31), st = fbm(s5, 6, 4, 32), H = new Float32Array(s5 * s5), two = new Float32Array(s5 * s5), id = new Float32Array(s5 * s5);
    const r = rng(33), rid = Array.from({ length: rows * cols * 2 }, () => r());
    for (let y = 0, i = 0; y < s5; y++) for (let x = 0; x < s5; x++, i++) {
      const u = x / s5 * cols, tri = Math.abs(((u * 2) % 2) - 1), w = smooth(0.2, 0.8, tri) * 0.62;
      const vy = y / s5 * rows + w, row = Math.floor(vy), fy = vy - row;
      const ux = u + (row & 1) * 0.5, col = Math.floor(ux), fx = ux - col;
      const e = Math.min(Math.min(fy, 1 - fy) * (s5 / rows), Math.min(fx, 1 - fx) * (s5 / cols));
      const gap = 1 - smooth(1.2, 3.4, e);
      two[i] = ((row % rows) + rows) % rows & 1; id[i] = rid[(((row % rows) + rows) % rows) * cols + ((col % cols) + cols) % cols];
      H[i] = -gap * 1.5 + g[i] * 0.4;
    }
    const mk = (A, B) => dataTex(paint(s5, (x, y, i, o) => {
      const C = two[i] ? A : B, v = 0.8 + g[i] * 0.3 + (id[i] - 0.5) * 0.16 - Math.max(0, st[i] - 0.52) * 1.1, gap = H[i] < -0.7 ? 0.5 : 1;
      o[0] = C[0] * v * gap; o[1] = C[1] * v * gap; o[2] = C[2] * v * gap;
    }), s5, s5);
    T.zig = setRep(mk([172, 104, 94], [184, 176, 164]), 1.7);
    T.zigRed = setRep(mk([156, 92, 82], [144, 84, 75]), 1.7);
    T.zigN = setRep(normalFrom(H, s5, 1.5), 1.7);
  }
  // --- red chequered tiles with scattered ochre blocks (AB-III forecourt) ------------
  {
    const g = fbm(s5, 64, 3, 41), st = fbm(s5, 5, 4, 42), H = new Float32Array(s5 * s5), r = rng(44), n = 8, k = Array.from({ length: n * n }, () => r());
    const C = paint(s5, (x, y, i, o) => {
      const u = x / s5 * n, v = y / s5 * n, cx = Math.floor(u), cy = Math.floor(v), fx = u - cx, fy = v - cy, e = Math.min(fx, 1 - fx, fy, 1 - fy), q = k[(cy >> 1) * n + (cx >> 1)] > 0.92 ? 1 : 0;
      const sx = (fx * 5) % 1 - 0.5, sy = (fy * 5) % 1 - 0.5, stud = smooth(0.42, 0.25, Math.hypot(sx, sy)), gap = 1 - smooth(0.02, 0.05, e);
      H[i] = stud * 0.9 - gap * 1.6 + g[i] * 0.3;
      const m = (0.8 + g[i] * 0.3 + stud * 0.09 - Math.max(0, st[i] - 0.5) * 0.9 + (k[cy * n + cx] - 0.5) * 0.12) * (1 - gap * 0.4);
      if (q) { o[0] = 194 * m; o[1] = 122 * m; o[2] = 78 * m; } else { o[0] = 158 * m; o[1] = 86 * m; o[2] = 74 * m; }
    });
    T.tileRed = setRep(dataTex(C, s5, s5), 2.4); T.tileRedN = setRep(normalFrom(H, s5, 1.2), 2.4);
  }
  // --- grey hexagon pavers (temple court) --------------------------------------------
  {
    const g = fbm(s5, 64, 3, 51), st = fbm(s5, 5, 4, 52), H = new Float32Array(s5 * s5), nx = 8, ny = 8;
    const C = paint(s5, (x, y, i, o) => {
      const v = y / s5 * ny, row0 = Math.floor(v); let best = 9, sec = 9, id = 0;
      for (let j = -1; j <= 1; j++) { const rr = row0 + j; for (let k = -1; k <= 1; k++) { const off = (rr & 1) * 0.5, u = x / s5 * nx, cx = Math.floor(u - off) + k + 0.5 + off, dx = u - cx, dy = (v - rr - 0.5) * 0.87, d = Math.hypot(dx, dy); if (d < best) { sec = best; best = d; id = ((rr + ny) % ny) * 31 + ((Math.floor(cx) + nx) % nx) * 17; } else if (d < sec) sec = d; } }
      const gap = 1 - smooth(0.03, 0.1, sec - best); H[i] = -gap * 1.4 + g[i] * 0.4;
      const m = (0.8 + g[i] * 0.3 + ((id * 7919 % 97) / 97 - 0.5) * 0.12 - Math.max(0, st[i] - 0.5) * 0.9) * (1 - gap * 0.5);
      o[0] = 198 * m; o[1] = 192 * m; o[2] = 182 * m;
    });
    T.hex = setRep(dataTex(C, s5, s5), 1.7); T.hexN = setRep(normalFrom(H, s5, 1.4), 1.7);
  }
  // --- ground covers -------------------------------------------------------------------
  {
    const a = fbm(S, 128, 3, 61), b = fbm(S, 8, 4, 62), c = fbm(S, 256, 2, 63), st = layer(S, 420, 64, 90);
    T.grass = dataTex(paint(S, (x, y, i, o) => {
      const v = 0.5 + (a[i] - 0.5) * 0.9 + (c[i] - 0.5) * 0.8 + (st[i] - 0.5) * 0.5, d = b[i];
      o[0] = lerp(74, 142, v) + (d - 0.5) * 46; o[1] = lerp(92, 158, v) + (d - 0.5) * 26; o[2] = lerp(40, 78, v) + (d - 0.5) * 16;
    }), S, S);
    T.grassN = normalFrom(a.map((v, i) => v * 0.7 + c[i] * 0.6), S, 2.2);
    const d1 = fbm(s5, 6, 5, 71), d2 = fbm(s5, 128, 2, 72), d3 = fbm(s5, 40, 3, 73);
    T.dirt = dataTex(paint(s5, (x, y, i, o) => {
      const v = 0.72 + (d1[i] - 0.5) * 0.4 + (d2[i] - 0.5) * 0.36 + (d3[i] > 0.7 ? 0.1 : 0);
      o[0] = 186 * v; o[1] = 158 * v; o[2] = 124 * v;
    }), s5, s5);
    T.dirtN = normalFrom(d1.map((v, i) => v * 0.8 + d2[i] * 0.35 + d3[i] * 0.4), s5, 2.2);
  }
  // --- random-rubble stone wall -----------------------------------------------------------
  {
    const [F, I] = voronoi(s5, 7, 81, 0.85, 1.25), g = fbm(s5, 48, 4, 82);
    const H = F.map((f, i) => smooth(0.02, 0.2, f) * 1.6 + g[i] * 0.5);
    T.stone = setRep(dataTex(paint(s5, (x, y, i, o) => {
      const k = I[i], m = 0.62 + g[i] * 0.62, mort = 1 - smooth(0.03, 0.09, F[i]);
      const c = k < 0.3 ? [138, 118, 104] : k < 0.55 ? [118, 112, 108] : k < 0.8 ? [150, 136, 122] : [102, 94, 90];
      for (let j = 0; j < 3; j++) o[j] = lerp(c[j] * m, [150, 142, 130][j] * (0.7 + g[i] * 0.4), mort);
    }), s5, s5), 2.1);
    T.stoneN = setRep(normalFrom(H, s5, 2.4), 2.1);
  }
  // --- marble steps, corrugated sheet, roof screed, bark ------------------------------------
  {
    const a = fbm(s5, 5, 5, 91), b = fbm(s5, 90, 2, 92);
    T.marble = setRep(dataTex(paint(s5, (x, y, i, o) => { const v = 0.84 + (a[i] - 0.5) * 0.3 + (b[i] - 0.5) * 0.12, vein = Math.abs(a[i] - 0.5) < 0.012 ? 0.86 : 1; o[0] = 214 * v * vein; o[1] = 220 * v * vein; o[2] = 208 * v * vein; }), s5, s5), 2.4);
    // screed laid in 1.5 m bays, fine enough to walk on; the noise is shared with the grass
    const g = fbm(S, 128, 3, 61), f = fbm(S, 256, 2, 63), w = fbm(S, 8, 4, 62), q = S / 4, H0 = new Float32Array(S * S);
    T.roof = setRep(dataTex(paint(S, (x, y, i, o) => {
      const e = Math.min(x % q, q - x % q, y % q, q - y % q) * 6 / S, j = smooth(0.016, 0.006, e), grit = smooth(0.62, 0.78, f[i]), bay = ((Math.floor(x / q) * 5 + Math.floor(y / q) * 3) % 7) / 7 - 0.43, wet = smooth(0.56, 0.7, w[i]);
      const v = 0.765 + (w[i] - 0.5) * 0.2 + (g[i] - 0.5) * 0.22 + (f[i] - 0.5) * 0.16 + bay * 0.05 - wet * 0.05 - grit * 0.09 - j * 0.26; H0[i] = g[i] * 0.55 + f[i] * 0.4 - grit * 0.25 - j * 1.1;
      o[0] = 196 * v; o[1] = 188 * v; o[2] = 176 * v;
    }), S, S), 6); T.roofN = setRep(normalFrom(H0, S, 1.5), 6);
    const rib = new Float32Array(256 * 256); for (let y = 0, i = 0; y < 256; y++) for (let x = 0; x < 256; x++, i++) rib[i] = Math.sin(x / 256 * Math.PI * 2 * 8) * 0.5 + 0.5;
    T.ribN = setRep(normalFrom(rib, 256, 3.2), 1.2);
    const k1 = fbm(s5, 6, 4, 97), H = new Float32Array(s5 * s5), rl = layer(s5, 26, 98, 5), rl2 = layer(s5, 60, 99, 9);
    for (let i = 0; i < H.length; i++) H[i] = Math.abs(rl[i] - 0.5) * 1.6 + rl2[i] * 0.6 + k1[i] * 0.4;
    T.bark = dataTex(paint(s5, (x, y, i, o) => { const v = 0.35 + H[i] * 0.5; o[0] = 178 * v; o[1] = 158 * v; o[2] = 134 * v; }), s5, s5); T.barkN = normalFrom(H, s5, 3.4);
  }
  // --- timber and interior tiles ----------------------------------------------------------------
  {
    const w1 = layer(s5, 4, 101, 60), w2 = layer(s5, 12, 102, 220), w3 = fbm(s5, 4, 4, 103);
    T.wood = setRep(dataTex(paint(s5, (x, y, i, o) => { const v = 0.78 + (w1[i] - 0.5) * 0.35 + (w2[i] - 0.5) * 0.24 + (w3[i] - 0.5) * 0.12; o[0] = 214 * v; o[1] = 206 * v; o[2] = 200 * v; }), s5, s5), 1.4);
    const n = 4; T.tile = setRep(dataTex(paint(s5, (x, y, i, o) => { const c = s5 / n, e = Math.min(x % c, c - x % c, y % c, c - y % c), g = e < 1.6 ? 0.8 : 1, v = (0.95 + (w3[i] - 0.5) * 0.08) * g; o[0] = 240 * v; o[1] = 236 * v; o[2] = 224 * v; }), s5, s5), 2.4);
  }
  // --- clipped hedge -----------------------------------------------------------------------------
  T.hedge = canvasTex(512, 512, (g, w, h) => {
    const r = rng(111); g.fillStyle = '#1f3312'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) {
      const t = i / 5200, x = r() * w, y = r() * h, s = 5 + r() * 7, hue = 82 + r() * 26, l = 14 + t * 26 + r() * 9;
      g.fillStyle = `hsl(${hue} ${46 + r() * 20}% ${l}%)`;
      for (const [ox, oy] of [[0, 0], [x < 20 ? w : x > w - 20 ? -w : 0, y < 20 ? h : y > h - 20 ? -h : 0]]) { g.save(); g.translate(x + ox, y + oy); g.rotate(r() * 6.28); g.beginPath(); g.ellipse(0, 0, s, s * 0.45, 0, 0, 7); g.fill(); g.restore(); }
    }
  }, { repeat: true });
  setRep(T.hedge, 1.1);
  // --- laser-cut banana-leaf jali (cafeteria façade) ------------------------------------------------
  T.jali = canvasTex(1024, 1024, (g, w, h) => {
    const r = rng(121); g.lineCap = 'round'; g.strokeStyle = '#fff'; g.fillStyle = '#fff';
    const leaf = (x, y, a, L, W) => {
      g.save(); g.translate(x, y); g.rotate(a);
      g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * 0.2, -W, L * 0.75, -W, L, 0); g.bezierCurveTo(L * 0.75, W, L * 0.2, W, 0, 0); g.fill();
      g.globalCompositeOperation = 'source-over'; g.lineWidth = 9; g.stroke(); g.lineWidth = 10; g.beginPath(); g.moveTo(-10, 0); g.lineTo(L, 0); g.stroke(); g.lineWidth = 7;
      for (let i = 1; i < 13; i++) { const f = i / 13, ww = W * 1.0 * Math.pow(Math.sin(Math.PI * Math.pow(f, 0.85)), 0.8) * 0.78, k = L * 0.11; g.beginPath(); g.moveTo(f * L - k * 0.5, 0); g.lineTo(f * L + k * 0.55, -ww); g.moveTo(f * L - k * 0.5, 0); g.lineTo(f * L + k * 0.55, ww); g.stroke(); }
      g.restore();
    };
    for (let i = 0; i < 46; i++) leaf(r() * w * 1.1 - 50, r() * h * 1.1 - 50, -Math.PI / 2 + (r() - 0.5) * 2.4, 300 + r() * 220, 75 + r() * 50);
    g.lineWidth = 34; g.strokeRect(0, 0, w, h);
  }, { fix: true });
  T.jali.wrapS = T.jali.wrapT = THREE.RepeatWrapping;
  // --- chain-link mesh and safety net ----------------------------------------------------------------
  T.mesh = canvasTex(128, 128, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 9; for (const o of [-128, 0, 128]) { g.beginPath(); g.moveTo(o, 0); g.lineTo(o + 128, 128); g.moveTo(o + 128, 0); g.lineTo(o, 128); g.stroke(); } }, { fix: true });
  T.mesh.repeat.set(6, 6);
  // --- spear-topped palisade railing: 1 m wide, 0.95 m tall per tile -------------------------------------
  T.rails = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#fff'; g.strokeStyle = '#fff';
    for (let i = 0; i < 8; i++) { const x = 16 + i * 32; g.fillRect(x - 4, 34, 8, h); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 10, 22); g.lineTo(x + 4, 38); g.lineTo(x - 4, 38); g.lineTo(x - 10, 22); g.fill(); g.lineWidth = 5; if (i % 2 === 0) { g.beginPath(); g.arc(x + 16, 78, 11, 0, 7); g.stroke(); } }
    g.fillRect(0, 56, w, 10); g.fillRect(0, 92, w, 8); g.fillRect(0, h - 40, w, 10);
  }, { fix: true });
  // --- rain streaks below sills and copings: 4 variants side by side ------------------------------------
  T.stain = canvasTex(512, 256, (g, w, h) => {
    const r = rng(141);
    for (let v = 0; v < 4; v++) for (let i = 0; i < 46; i++) {
      const x = v * 128 + 6 + r() * 116, L = h * (0.2 + r() * r() * 0.8), ww = 1.5 + r() * 9, gr = g.createLinearGradient(0, 0, 0, L); gr.addColorStop(0, `rgba(34,24,20,${0.12 + r() * 0.2})`); gr.addColorStop(1, 'rgba(34,24,20,0)');
      g.fillStyle = gr; g.fillRect(Math.max(v * 128 + 2, x - ww / 2), 0, Math.min(ww, 124), L);
    }
  });
  // --- glazing: a strip of sky-dark panes with curtains and blinds behind them ---------------------------
  T.pane = canvasTex(1024, 256, (g, w, h) => {
    const r = rng(131);
    for (let i = 0; i < 8; i++) {
      const x = i * 128, gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2b353b'); gr.addColorStop(0.5, '#1b2226'); gr.addColorStop(1, '#12171a'); g.fillStyle = gr; g.fillRect(x, 0, 128, h);
      if (i === 1 || i === 4 || i === 6) { const c = ['#b9a88a', '#c4b79c', '#a99c8c'][i % 3]; for (let k = 0; k < 16; k++) { if (i === 4 && k > 6) break; g.fillStyle = c; g.globalAlpha = 0.45 + 0.35 * Math.abs(Math.sin(k * 1.4)); g.fillRect(x + k * 8, 6, 8, h - 6); } g.globalAlpha = 1; }
      if (i === 2 || i === 7) for (let k = 0; k < 26; k++) { g.fillStyle = k & 1 ? '#6f7471' : '#4c5250'; g.fillRect(x, k * 10, 128, 9 * (i === 2 ? 1 : 0.7)); if (i === 7 && k > 12) break; }
      if (i === 3) { g.fillStyle = '#d8dde0'; g.globalAlpha = 0.25; for (let k = 0; k < 3; k++) g.fillRect(x + 10, 20 + k * 26, 108, 5); g.globalAlpha = 1; }
      for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(255,255,255,${r() * 0.03})`; g.fillRect(x + r() * 128, r() * h, 10, 2); }
    }
  });
  freeNoise();
  return T;
}

// ---------------------------------------------------------------------------
// Sign atlas: every board, letterset and poster shares one texture/material.
// ---------------------------------------------------------------------------
export class SignAtlas {
  constructor(size = 4096) {
    this.size = size; this.c = document.createElement('canvas'); this.c.width = this.c.height = size; this.g = this.c.getContext('2d');
    this.x = 4; this.y = 4; this.rowH = 0; this.map = new Map();
  }
  add(key, w, h, draw) {
    if (this.map.has(key)) return this.map.get(key);
    if (this.x + w + 8 > this.size) { this.x = 4; this.y += this.rowH + 8; this.rowH = 0; }
    if (this.y + h > this.size) { console.warn('sign atlas full', key); return { u0: 0, v0: 0, u1: 0.001, v1: 0.001, w, h }; }
    const g = this.g; g.save(); g.beginPath(); g.rect(this.x, this.y, w, h); g.clip(); g.translate(this.x, this.y); draw(g, w, h); g.restore();
    const s = this.size, r = { u0: this.x / s, v0: 1 - (this.y + h) / s, u1: (this.x + w) / s, v1: 1 - this.y / s, w, h };
    this.x += w + 8; this.rowH = Math.max(this.rowH, h); this.map.set(key, r);
    return r;
  }
  texture() { const t = new THREE.CanvasTexture(this.c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; this.tex = t; return t; }
}
