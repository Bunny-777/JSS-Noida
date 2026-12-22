import * as THREE from 'three';
import { rng, inPoly, polyDist, segDist, clamp } from '../engine/util.js';
import { BOUNDARY, OUTER } from '../data/layout.js';

// The rest of Sector 62 on a loose street grid. Plots, buildings and trees are laid out together
// and painted into one map for the ground shader, so the view from the air reads as a real
// neighbourhood. Map channels: red = streets and paving, green = lawns, blue = height (for shadows).
export const CITY = 2400, TALL = 85;
const XW = [-905, -802, -702, -602, -508, -412, -318, -207], XE = [229, 326, 420, 520, 618, 715, 820, 915];
const YS = [-905, -790, -675, -560], YM = [-330, -233, -156, -79, 20, 120, 215, 310], YN = [413, 510, 612, 705, 800, 900];
const EXT = [ // the main roads carry on past the modelled part
  { w: 13, pts: [[-440, 419], [-1190, 446]] }, { w: 13, pts: [[500, 405], [1190, 384]] }, { w: 11, pts: [[-440, -368], [-1190, -410]] }, { w: 11, pts: [[480, -451], [1190, -528]] },
  { w: 10, pts: [[290, -108], [430, -228], [600, -395], [690, -475]] }, { w: 8.5, pts: [[107.6, -425], [107.6, -1190]] }, { w: 8.5, pts: [[122, -430], [121, -1190]] }, { w: 10, pts: [[-4, 411], [-8, 640], [-20, 1190]] },
];
const diag = (y) => (y < 22 ? 124 : y < 125 ? 139 - (y - 22) * 0.72 : y < 210 ? 64 - (y - 125) * 0.47 : 24 - (y - 210) * 0.13);

function streets() {
  const S = [], v = (x, a, b) => S.push([[x, a], [x, b]]), h = (y, a, b) => S.push([[a, y], [b, y]]);
  for (const x of XW.slice(0, -1)) v(x, -905, 900); v(-207, -905, -363); v(-207, 262, 900); for (const x of XE.slice(1)) v(x, -905, 900); v(229, -905, -30); v(229, 130, 413); v(229, 612, 900);
  v(-122, -905, -400); v(0, -905, -560); v(-108, 413, 900); v(118, 413, 900); v(118, 130, 413);
  for (const y of [...YS, ...YN.slice(1)]) h(y, -905, 915); for (const y of YM) { h(y, -905, -207); h(y, diag(y), 915); }
  return S;
}

export function planSector(mapped) {
  const r = rng(6262), ST = streets(), roads = [...OUTER, ...EXT], blocks = [], trees = [], lawns = [], yards = [], placed = mapped.map((m) => [m.x, m.y, m.r]);
  const roadD = (x, y) => { let d = 1e9; for (const o of roads) for (let i = 1; i < o.pts.length; i++) d = Math.min(d, segDist(x, y, ...o.pts[i - 1], ...o.pts[i]) - o.w / 2); return d; };
  const streetD = (x, y) => { let d = 1e9; for (const s of ST) d = Math.min(d, segDist(x, y, ...s[0], ...s[1]) - 4.2); return d; };
  const edge = (x, y) => (inPoly(x, y, BOUNDARY) ? 0 : polyDist(x, y, BOUNDARY));
  const build = (x, y, w, d, H, k, o = 0) => { // half sizes w, d
    const rad = Math.hypot(w, d), e = edge(x, y); if (e < rad + 26 || roadD(x, y) < rad + 3) return false; if (mapped.some((m) => Math.hypot(m.x - x, m.y - y) < m.r + rad + 3)) return false;
    if (e < 170) H = Math.min(H, 12 + r() * 10); blocks.push({ p: [[x - w, y - d], [x + w, y - d], [x + w, y + d], [x - w, y + d]], H, k, x, y, w, d, o }); placed.push([x, y, rad]); return true;
  };
  const free = (x, y, m) => !placed.some((p) => Math.abs(p[0] - x) < p[2] + m && Math.abs(p[1] - y) < p[2] + m && Math.hypot(p[0] - x, p[1] - y) < p[2] * 0.86 + m);
  const tree = (x, y, s = 1) => { if (edge(x, y) < 128 || roadD(x, y) < 2.5 || streetD(x, y) < 0.8 || !free(x, y, 2)) return; trees.push([x, y, s * (0.8 + r() * 0.5), r()]); };
  const cell = (x0, x1, y0, y1) => {
    x0 += 8; x1 -= 8; y0 += 8; y1 -= 8; const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = Math.hypot(cx * 1.1, cy); if (w < 24 || h < 24) return; const near = edge(cx, cy) < 150, q = r(), many = clamp(1.25 - R / 1100, 0.35, 1);
    const kind = near ? (q < 0.3 ? 'park' : 'office') : q < 0.1 ? 'park' : q < 0.42 ? 'office' : q < 0.76 ? 'flats' : 'houses';
    if (kind !== 'houses') lawns.push([x0, y0, x1, y1, kind === 'park' ? 1 : 0.8]);
    if (kind === 'office') { const n = w > 74 && r() < 0.6 ? 2 : 1, k = Math.floor(r() * 5), H = (R > 520 && r() < 0.35 ? 34 + r() * 26 : 13 + r() * 20); for (let i = 0; i < n; i++) { const a = w / n / 2 * (0.52 + r() * 0.2), b = Math.min(16, h * 0.24) * (0.8 + r() * 0.3), X = x0 + w * (i + 0.5) / n, Y = cy + h * 0.16; if (build(X, Y, a, b, H * (0.85 + r() * 0.3), r() < 0.7 ? k : Math.floor(r() * 5), 1) && r() < 0.5) build(X + a - 7, Y - b - 9, 7, 9, H * 0.6, k); } yards.push([x0 + w * 0.16, y0 + 5, x1 - w * 0.16, y0 + h * 0.24]); }
    else if (kind === 'flats') { const nx = Math.max(1, Math.floor(w / 37)), ny = Math.max(1, Math.floor(h / 36)), far = R > 430, k = [3, 4, 2, 1][Math.floor(r() * 4)], H = far ? (r() < 0.5 ? 36 + r() * 40 : 18 + r() * 12) : 13 + r() * 11; yards.push([cx - 2.5, y0, cx + 2.5, y1]); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) build(x0 + w * (i + 0.5) / nx, y0 + h * (j + 0.5) / ny, 9.5 + r() * 2.5, 7.5 + r() * 2, H * (0.9 + r() * 0.2), k); }
    else if (kind === 'houses') { yards.push([x0, cy - 2.6, x1, cy + 2.6]); const n = Math.floor(w / 12.5); for (const s of [-1, 1]) for (const d of h > 74 ? [0.18, 0.4] : [0.29]) for (let i = 0; i < n; i++) if (r() < 0.93) build(x0 + (i + 0.5) * w / n, cy + s * h * d, w / n / 2 - 0.35, h * (h > 74 ? 0.085 : 0.16), 8 + r() * 6.5, 2 + Math.floor(r() * 3), 2); }
    const rim = (n, f) => { for (let i = 0; i < n; i++) if (r() < 0.62 * many) { const p = f((i + 0.5) / n); tree(p[0] + (r() - 0.5) * 2, p[1] + (r() - 0.5) * 2); } }; rim(Math.round(w / 11), (t) => [x0 + w * t, y0]); rim(Math.round(w / 11), (t) => [x0 + w * t, y1]); rim(Math.round(h / 11), (t) => [x0, y0 + h * t]); rim(Math.round(h / 11), (t) => [x1, y0 + h * t]);
    for (let i = 0, n = w * h / (kind === 'park' ? 190 : kind === 'houses' ? 900 : 420) * many; i < n; i++) tree(x0 + r() * w, y0 + r() * h, kind === 'park' ? 1.1 : 0.9);
  };
  const span = (a) => a.slice(1).map((v, i) => [a[i], v]), rows = span([...YS, -420, ...YM, ...YN]);
  for (const [y0, y1] of rows) { for (const [x0, x1] of [...span(XW), ...span(XE)]) cell(x0, x1, y0, y1); if (y1 <= -420) for (const [a, b] of [[-207, -122], [-122, 0], [0, 103], [126, 229]]) cell(a, b, y0, y1); else if (y0 >= 413) for (const [a, b] of [[-207, -108], [-108, -10], [0, 118], [118, 229]]) cell(a, b, y0, y1); else { cell(-207, -103, y0, y1); if (y0 < 20) cell(128, 229, y0, y1); else { cell(118, 229, y0, y1); if (y0 >= 120) cell(20, 118, y0, y1); } } }
  return { blocks, trees, lawns, yards, streets: ST, roads, placed, clear: (x, y) => streetD(x, y) > 1.2 };
}

/** Paint the plan: one canvas covering CITY x CITY metres. */
export function paintSector(plan, mapped, px) {
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d'), k = px / CITY; g.fillStyle = '#000'; g.fillRect(0, 0, px, px); g.setTransform(k, 0, 0, -k, px / 2, px / 2); g.lineCap = 'round'; g.lineJoin = 'round';
  const line = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.stroke(); }, rect = (q, col, m = 0) => { g.fillStyle = col; g.fillRect(q[0] - m, q[1] - m, q[2] - q[0] + m * 2, q[3] - q[1] + m * 2); }, poly = (p, col) => { g.fillStyle = col; g.beginPath(); p.forEach((a, i) => (i ? g.lineTo(...a) : g.moveTo(...a))); g.closePath(); g.fill(); };
  for (const l of plan.lawns) rect(l, `rgb(0,${Math.round(l[4] * 255)},0)`); for (const y of plan.yards) rect(y, '#800000', 1.5); for (const y of plan.yards) rect(y, '#e00000');
  for (const s of plan.streets) line(s, 12.5, '#800000'); for (const e of EXT) line(e.pts, e.w + 5, '#800000'); for (const s of plan.streets) line(s, 7.6, '#ff0000'); for (const e of EXT) line(e.pts, e.w, '#ff0000');
  for (const m of mapped) rect([m.x0, m.y0, m.x1, m.y1], '#640000', 5); for (const b of plan.blocks) rect([b.x - b.w, b.y - b.d, b.x + b.w, b.y + b.d], '#780000', 2.2);
  poly(BOUNDARY, '#000'); g.globalCompositeOperation = 'lighter'; const blue = (h) => `rgb(0,0,${Math.round(clamp(h / TALL, 0, 1) * 255)})`;
  for (const t of plan.trees) { g.fillStyle = blue(8 * t[2]); g.beginPath(); g.arc(t[0], t[1], 3.5 * t[2], 0, 7); g.fill(); } for (const m of mapped) poly(m.p, blue(m.H)); for (const b of plan.blocks) poly(b.p, blue(b.H));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

/** Far tree cover: simple leafy domes, instanced in tiles so only what is in view is drawn. */
export function canopies(T, trees) {
  const r = rng(77), n = 7, P = [], N = [], U = [], C = [], I = [], ring = [[2.1, 2.5, 0.34], [4.1, 3.9, 0.72], [6.3, 3.0, 1.0]];
  ring.forEach(([y, R, k], j) => { for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, q = R * (i % n ? 0.86 + r() * 0.28 : 1); P.push(Math.cos(a) * q, y + (i % n ? (r() - 0.5) * 0.7 : 0), Math.sin(a) * q); const u = [-0.35, 0.25, 0.85][j], l = Math.hypot(1, u); N.push(Math.cos(a) / l, u / l, Math.sin(a) / l); U.push(i / n * 4, y / 5); C.push(k, k, k); } });
  P.push(0.2, 7.7, 0.1); N.push(0, 1, 0); U.push(2, 1.9); C.push(1.12, 1.12, 1.12); const w = n + 1, top = w * 3; for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const a = j * w + i, b = a + 1, c = a + w, d = c + 1; I.push(a, c, b, b, c, d); } for (let i = 0; i < n; i++) I.push(w * 2 + i, top, w * 2 + i + 1);
  const t0 = P.length / 3; for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; for (const y of [0, 2.9]) { P.push(Math.cos(a) * 0.28, y, Math.sin(a) * 0.28); N.push(Math.cos(a), 0, Math.sin(a)); U.push(0, 0); C.push(0.5, 0.3, 0.24); } } for (let i = 0; i < 3; i++) { const a = t0 + i * 2, b = t0 + (i + 1) % 3 * 2; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I);
  const mat = new THREE.MeshStandardMaterial({ map: T.hedge, vertexColors: true, roughness: 1, envMapIntensity: 0.7 }), group = new THREE.Group(), tiles = new Map(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color(); group.name = 'canopies';
  for (const t of trees) { const key = Math.floor(t[0] / 330) + ',' + Math.floor(t[1] / 330); if (!tiles.has(key)) tiles.set(key, []); tiles.get(key).push(t); }
  for (const L of tiles.values()) { const m = new THREE.InstancedMesh(geo, mat, L.length); L.forEach(([x, y, s, v], i) => { m.setMatrixAt(i, m4.compose(new THREE.Vector3(x, 0, -y), q.setFromAxisAngle(up, v * 40), new THREE.Vector3(s, s * (0.85 + (v * 7 % 1) * 0.4), s))); const k = 0.8 + (v * 13 % 1) * 0.5; m.setColorAt(i, v > 0.965 ? col.setRGB(2.3, 0.85, 0.4) : col.setRGB(k * (0.85 + (v * 5 % 1) * 0.3), k, k * 0.8)); }); m.castShadow = m.receiveShadow = false; m.computeBoundingSphere(); group.add(m); }
  return group;
}
