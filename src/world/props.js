import * as THREE from 'three';
import { InstSet, model, place } from './instances.js';
import { bike, bicycle, cart } from './vehicles.js';
import { PAINTS } from './cars.js';
import { canvasTex } from '../engine/textures.js';
import { rgb } from '../engine/geo.js';
import { U } from '../engine/materials.js';
import { rng, TAU, samplePath } from '../engine/util.js';
import { LAMPS_ARM, LAMPS_GLOBE, BENCHES, BINS, BAYS } from '../data/layout.js';
import { COURT } from './plants.js';
import { buildStreet } from './street.js';

const MIX = ['swift', 'swift', 'swift', 'city', 'city', 'punch', 'punch', 'thar', 'scorpio', 'fortuner'];
const TWO = ['#1c1d20', '#1c1d20', '#7c1519', '#23406e', '#5d6368', '#e9e7e1', '#2f5d4c', '#a9adb0', '#34363a'];

/** National flag, three by two, drawn to the usual proportions. */
function flagTexture() {
  return canvasTex(768, 512, (g, w, h) => {
    const s = h / 3; g.fillStyle = '#f7932f'; g.fillRect(0, 0, w, s + 1); g.fillStyle = '#fbfbf8'; g.fillRect(0, s, w, s + 1); g.fillStyle = '#1a8a33'; g.fillRect(0, s * 2, w, s + 1);
    const cx = w / 2, cy = h / 2, R = s * 0.46; g.strokeStyle = g.fillStyle = '#14287a'; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke(); g.beginPath(); g.arc(cx, cy, R * 0.17, 0, TAU); g.fill();
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, b = a + TAU / 48; g.beginPath(); g.moveTo(cx + Math.cos(a - 0.05) * R * 0.17, cy + Math.sin(a - 0.05) * R * 0.17); g.lineTo(cx + Math.cos(a) * R * 0.95, cy + Math.sin(a) * R * 0.95); g.lineTo(cx + Math.cos(a + 0.05) * R * 0.17, cy + Math.sin(a + 0.05) * R * 0.17); g.fill(); g.beginPath(); g.arc(cx + Math.cos(b) * R * 0.93, cy + Math.sin(b) * R * 0.93, 3.6, 0, TAU); g.fill(); }
  });
}
function flag(M) {
  const g = new THREE.PlaneGeometry(3.6, 2.4, 30, 14); g.translate(1.8, 0, 0); const m = new THREE.MeshStandardMaterial({ map: flagTexture(), side: THREE.DoubleSide, roughness: 0.8 });
  const wave = (s) => { s.uniforms.uT = U.time; s.uniforms.uW = U.wind; s.vertexShader = 'uniform float uT,uW;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', 'float fx=position.x/3.6; float ph=position.x*2.3-uT*5.2; float am=.26*fx*uW; vec3 objectNormal=normalize(vec3(-cos(ph+position.y*.5)*2.3*am-sin(ph)*.05,-.3*cos(ph)*am,1.));').replace('#include <begin_vertex>', 'float fx2=position.x/3.6, ph2=position.x*2.3-uT*5.2+position.y*.5; vec3 transformed=vec3(position.x*(1.-.05*uW*fx2),position.y-fx2*fx2*(.55-.2*uW),(sin(ph2)+.3*sin(ph2*2.1+1.))*.26*fx2*uW);'); };
  m.onBeforeCompile = wave; const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.onBeforeCompile = wave; const mesh = new THREE.Mesh(g, m); mesh.customDepthMaterial = d; mesh.castShadow = true; mesh.frustumCulled = false; M.flag = m; return mesh;
}

export function buildProps(M, X, trees, cars) {
  const group = new THREE.Group(), sets = [], cols = [], r = rng(4242); group.name = 'props';
  const add = (name, fn, list, o = {}) => { if (!list.length) return null; const g = model(name, M, fn), s = new InstSet(name, M, g, list, { ...o, tint: o.tint?.map((k) => M[k]) }); sets.push(s); group.add(s.group); if (o.solid !== false) for (const l of list) cols.push([g.builder, l.m || l]); return s; };
  const at = (e, n, deg = 0, h = 0, s = 1) => place(e, n, h, deg, s);

  // --- street furniture ------------------------------------------------------------------
  const armList = LAMPS_ARM.map(([e, n, d]) => at(e, n, d)); for (const [e, n, d] of LAMPS_ARM) { const a = d * Math.PI / 180; X.lamps.push([e + Math.cos(a) * 1.7, 6.75, -(n + Math.sin(a) * 1.7), 1.5]); }
  add('armlamp', (b) => {
    b.box('concrete', -0.2, 0, -0.2, 0.2, 0.16, 0.2, '#b7b0a4'); b.box('metal', -0.13, 0.16, -0.13, 0.13, 0.19, 0.13, '#8f9599'); b.lathe('metal', 0, 0, [[0.085, 0.18], [0.08, 1.0], [0.05, 6.5]], 10, '#aab0b3'); b.box('metal', -0.05, 0.7, 0.07, 0.05, 1.05, 0.1, '#7b8185');
    b.tube('metal', [[0, 6.4, 0], [0.12, 6.72, 0], [0.5, 6.92, 0], [1.2, 6.98, 0]], [0.045, 0.04, 0.035, 0.03], 7, '#aab0b3'); b.box('paint', 1.12, 6.9, -0.12, 1.82, 7.0, 0.12, '#5b6166'); b.quad('lamp', [1.2, 6.895, -0.09], [1.78, 6.895, -0.09], [1.78, 6.895, 0.09], [1.2, 6.895, 0.09], '#fff3dc'); b.cbox(-0.12, 0, -0.12, 0.12, 4, 0.12);
  }, armList, { range: 340, radius: 5 });
  for (const [e, n] of LAMPS_GLOBE) X.lamps.push([e, 3.15, -n, 0.8]);
  add('globelamp', (b) => { b.lathe('paint', 0, 0, [[0.17, 0], [0.17, 0.1], [0.1, 0.2], [0.075, 0.55], [0.09, 0.6], [0.05, 0.68], [0.042, 2.7], [0.075, 2.76], [0.1, 2.86], [0.06, 2.92]], 12, '#2d3a33'); b.sphere('lamp', 0, 3.12, 0, 0.225, 14, '#f7f4ea'); b.lathe('paint', 0, 0, [[0.07, 3.32], [0.03, 3.38], [0, 3.44]], 10, '#2d3a33'); b.cbox(-0.1, 0, -0.1, 0.1, 3, 0.1); }, LAMPS_GLOBE.map(([e, n]) => at(e, n)), { range: 190, radius: 3 });
  const benches = BENCHES.map(([e, n, d]) => at(e, n, d)), slat = benches.filter((_, i) => i % 3 !== 2), stone = benches.filter((_, i) => i % 3 === 2);
  add('bench', (b) => { for (const z of [-0.72, 0.72]) { b.tube('paint', [[0.24, 0, z], [0.2, 0.42, z], [-0.22, 0.4, z], [-0.32, 0.88, z]], 0.022, 6, '#1f2224'); b.tube('paint', [[-0.27, 0, z], [-0.16, 0.4, z]], 0.022, 6, '#1f2224'); b.tube('paint', [[0.2, 0.42, z], [0.2, 0.64, z], [-0.26, 0.66, z]], 0.016, 6, '#1f2224'); } for (let i = 0; i < 4; i++) b.box('wood', -0.2 + i * 0.115, 0.43, -0.86, -0.1 + i * 0.115, 0.462, 0.86, '#c4574b'); for (let i = 0; i < 3; i++) { const y = 0.55 + i * 0.125, x = -0.245 - i * 0.027; b.box('wood', x - 0.016, y, -0.86, x + 0.016, y + 0.095, 0.86, '#c4574b'); } b.cbox(-0.36, 0, -0.86, 0.26, 0.45, 0.86); }, slat, { range: 110 });
  add('stonebench', (b) => { b.box('stone', -0.2, 0, -0.62, 0.2, 0.38, -0.42, '#cbbfb0'); b.box('stone', -0.2, 0, 0.42, 0.2, 0.38, 0.62, '#cbbfb0'); b.box('marble', -0.26, 0.38, -0.82, 0.26, 0.47, 0.82, '#c9b2a3'); b.cbox(-0.26, 0, -0.82, 0.26, 0.47, 0.82); }, stone, { range: 110 });
  const BC = ['#1f5fa8', '#1f8a4c', '#c4a02c'];
  add('bin', (b) => { const p = [[0.21, 0.09], [0.225, 0.12], [0.29, 0.92]]; for (let i = 0; i < 2; i++) { const [w0, y0] = p[i], [w1, y1] = p[i + 1]; for (let s = 0; s < 4; s++) { b.move(0, 0, 0, s * 90); b.quad('car', [-w0, y0, w0], [w0, y0, w0], [w1, y1, w1], [-w1, y1, w1], '#fff'); b.pop(); } } b.box('car', -0.32, 0.92, -0.32, 0.32, 0.98, 0.32, '#ddd'); b.quad('car', [-0.32, 0.98, 0.32], [0.32, 0.98, 0.32], [0.28, 1.05, 0], [-0.28, 1.05, 0], '#eee'); b.quad('car', [0.32, 0.98, -0.32], [-0.32, 0.98, -0.32], [-0.28, 1.05, 0], [0.28, 1.05, 0], '#eee'); for (const x of [-0.2, 0.2]) b.cyl('matte', x, -0.24, 0.02, 0.0, 0.16, 8, '#17181a'); b.box('matte', -0.24, 0, -0.29, -0.17, 0.17, -0.14, '#17181a'); b.box('matte', 0.17, 0, -0.29, 0.24, 0.17, -0.14, '#17181a'); b.quad('matte', [-0.12, 0.45, 0.255], [0.12, 0.45, 0.255], [0.12, 0.7, 0.275], [-0.12, 0.7, 0.275], '#f2f2ee'); b.cbox(-0.3, 0, -0.3, 0.3, 1, 0.3); }, BINS.map(([e, n, c], i) => ({ m: at(e, n, i * 37 % 20 - 10), c: rgb(BC[c]) })), { range: 120, tint: ['car'] });
  const bol = []; for (const [a, c, st] of [[[44, -111.2], [81.4, -111.2], 2.4], [[-6, -119.4], [5, -119.4], 1.6], [[-22, -139], [-31, -131], 1.9], [[74.6, -251.6], [64.6, -251.6], 2]]) for (const p of samplePath([a, c], st)) bol.push(at(p.x, p.y));
  add('bollard', (b) => { b.lathe('paint', 0, 0, [[0.085, 0], [0.08, 0.62], [0.08, 0.63]], 12, '#efece4'); b.lathe('paint', 0, 0, [[0.082, 0.63], [0.08, 0.78], [0.05, 0.84], [0, 0.86]], 12, '#b43a30'); b.cbox(-0.08, 0, -0.08, 0.08, 0.86, 0.08); }, bol, { range: 90 });
  add('planter', (b) => { b.lathe('plaster', 0, 0, [[1.5, 0], [1.5, 0.36], [1.56, 0.38], [1.56, 0.47], [1.2, 0.47], [1.2, 0.42]], 28, '#b4544a'); b.lathe('matte', 0, 0, [[1.21, 0.41], [0, 0.44]], 28, '#8d7256'); b.cprism(Array.from({ length: 12 }, (_, i) => [Math.cos(i / 12 * TAU) * 1.55, Math.sin(i / 12 * TAU) * 1.55]), 0, 0.46); }, COURT.map(([e, n]) => at(e, n)), { range: 160 });

  // --- flag before Block I ------------------------------------------------------------------
  add('flagpole', (b) => { for (let i = 0; i < 3; i++) b.lathe('paint', 0, 0, [[2.1 - i * 0.55, i * 0.17], [2.1 - i * 0.55, i * 0.17 + 0.17], [1.5 - i * 0.55, i * 0.17 + 0.17]], 32, i & 1 ? '#efece4' : '#b43a35'); b.lathe('paint', 0, 0, [[0.55, 0.51], [0.4, 0.62], [0.16, 0.7], [0.095, 0.9], [0.05, 13.6], [0.05, 13.62], [0.11, 13.68], [0.12, 13.76], [0.06, 13.88], [0, 13.92]], 14, '#f1efe9'); b.beam('matte', [0.09, 1.2, 0.05], [0.06, 13.4, 0.04], 0.012, 0.012, '#d9d6cc'); for (let i = 0; i < 3; i++) b.cprism(Array.from({ length: 14 }, (_, j) => [Math.cos(j / 14 * TAU) * (2.1 - i * 0.55), Math.sin(j / 14 * TAU) * (2.1 - i * 0.55)]), 0, i * 0.17 + 0.17); b.cbox(-0.15, 0, -0.15, 0.15, 4, 0.15); }, [at(-0.5, -113)], { range: 900, radius: 14 });
  const fl = flag(M); fl.position.set(-0.44, 12.25, 113); fl.rotation.y = -0.35; group.add(fl);

  // --- parked vehicles ------------------------------------------------------------------------
  const B = [], Y = [], clear = (e, n, m) => !trees.some((t) => Math.hypot(t.e - e, t.n - n) < m), pc = (e, n, deg, row) => { const k = r.pick(MIX), v = cars.add({ k, e: e + (r() - 0.5) * 0.25, n: n + (r() - 0.5) * 0.3, deg: deg + (r() < 0.2 && !row ? 180 : 0) + (r() - 0.5) * 3, col: r.pick(PAINTS[k]) }); return v; };
  for (let n = -111.4; n < -92; n += 2.75) if (r() < 0.82) pc(-95.6, n, 180);
  for (const [n, d] of [[-119.5, 90], [-131.5, -90], [-137, 90], [-149.6, -90]]) for (let e = 35; e < 80; e += 2.75) if (clear(e, n, 2.35)) { const b = { e, n, d, v: r() < 0.62 ? pc(e, n, d, 1) : null }; cars.bays.push(b); }
  for (const p of BAYS) { const dx = p.b[0] - p.a[0], dy = p.b[1] - p.a[1], l = Math.hypot(dx, dy), nx = -dy / l * p.side, ny = dx / l * p.side, a = Math.atan2(ny, nx) * 180 / Math.PI; for (let i = 0; i < p.n; i++) if (r() < 0.6) { const t = (i + 0.5) / p.n; pc(p.a[0] + dx * t + nx * p.d * 0.52, p.a[1] + dy * t + ny * p.d * 0.52, a); } }
  for (const [e, n, d] of [[-86.8, -170, 90], [80.4, -108.6 - 4.4, 0], [57, -245, 180], [-60, -244.9, 180]]) if (clear(e, n, 2)) pc(e, n, d);
  const two = (e, n, d) => { const w = r(), a = d + (r() - 0.5) * 8, k = w < 0.24 ? 'bullet' : 'scooty'; if (w < 0.72) cars.add({ k, e, n, deg: a, lean: -0.15, col: r.pick(PAINTS[k]) }); else B.push({ m: at(e, n, a), c: rgb(r.pick(TWO)) }); };
  for (let n = -79.6; n > -80 && n < -44.5; n += 0.82) if (r() < 0.84) two(-95.2, n, 180); for (let i = 0; i < 40; i++) { const e = 30 + i * 0.86; if (r() < 0.8 && clear(e, -116.2, 1.5)) two(e, -116.2, 90); } for (let i = 0; i < 9; i++) if (r() < 0.85) two(-50.6 + i * 0.9, 30.6 + i * 0.55, 150); for (let i = 0; i < 7; i++) two(-56, 299.6 - i * 0.0 + i * 0.01, 90);
  for (const [e0, n0, de, dn, cnt, d] of [[-21, -165.4, 0.42, 0.42, 9, 135], [-47.6, 29.6, 0.5, 0.28, 10, 120], [-34, -250.4, -0.55, 0, 9, 90], [66, -273.8, 0.55, 0, 8, 90], [-50.4, 303.9, 0, 0.55, 0, 0]]) for (let i = 0; i < cnt; i++) if (r() < 0.85) Y.push({ m: at(e0 + de * i, n0 + dn * i, d + (r() - 0.5) * 10), c: rgb(r.pick(['#1f3f7a', '#7a1a1f', '#1a1b1d', '#1e6a4a', '#6b6f73'])) });
  add('bike', bike, B, { range: 130, radius: 1.2, tint: ['car'] }); add('bicycle', bicycle, Y, { range: 100, radius: 1.2, tint: ['car'], solid: false });
  add('cartP', (b) => cart(b), [at(10.4, -119.6, 135)], { range: 160 });
  const street = buildStreet(M, add); group.add(street.group);
  return { group, sets, cols, street, update(eye, fr, k = 1, dir) { for (const s of sets) s.update(eye, fr, k, dir); } };
}
