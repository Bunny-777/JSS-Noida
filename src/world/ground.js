import * as THREE from 'three';
import ClipperLib from 'clipper-lib';
import { Builder } from '../engine/geo.js';
import { dataTex } from '../engine/textures.js';
import { NOISE, U } from '../engine/materials.js';
import { samplePath, inPoly, pathLen } from '../engine/util.js';
import * as L from '../data/layout.js';
import { LIB_STAIR as LS } from './buildings/ab3.js';

const S = 1000, J = ClipperLib.JoinType, E = ClipperLib.EndType, C = ClipperLib.ClipType, F = ClipperLib.PolyFillType.pftNonZero;
const inP = (pts) => pts.map((p) => ({ X: Math.round(p[0] * S), Y: Math.round(p[1] * S) }));
const outP = (p) => p.map((q) => [q.X / S, q.Y / S]);
export function ribbon(pts, w, end = E.etOpenButt) { const o = new ClipperLib.ClipperOffset(2, 25), r = new ClipperLib.Paths(); o.AddPath(inP(pts), J.jtRound, end); o.Execute(r, w * S / 2); return r; }
function clip(type, a, b) { const c = new ClipperLib.Clipper(), t = new ClipperLib.PolyTree(); c.StrictlySimple = true; c.AddPaths(a, ClipperLib.PolyType.ptSubject, true); if (b && b.length) c.AddPaths(b, ClipperLib.PolyType.ptClip, true); c.Execute(type, t, F, F); return t; }
const flatT = (t) => ClipperLib.Clipper.PolyTreeToPaths(t);
const union = (a) => flatT(clip(C.ctUnion, a, null));
const grow = (paths, d) => { const o = new ClipperLib.ClipperOffset(2, 25), r = new ClipperLib.Paths(); o.AddPaths(paths, J.jtRound, E.etClosedPolygon); o.Execute(r, d * S); return r; };
const orient = (p) => { const q = inP(p); if (!ClipperLib.Clipper.Orientation(q)) q.reverse(); return q; };
const ex = (tree) => ClipperLib.JS.PolyTreeToExPolygons(tree).map((e) => ({ outer: outP(e.outer), holes: e.holes.map(outP) }));

export function buildGround(M, T, q) {
  const b = new Builder('ground'), marks = new Builder('marks');
  // ---- union of all campus roads, with rounded junction corners -----------------
  let road = []; for (const r of L.ROADS) road.push(...ribbon(r.pts, r.w, r.id === 'circle2' ? E.etOpenRound : E.etOpenButt));
  for (const p of L.BAYS) { const dx = p.b[0] - p.a[0], dy = p.b[1] - p.a[1], l = Math.hypot(dx, dy), nx = -dy / l * p.side * p.d, ny = dx / l * p.side * p.d; road.push(orient([p.a, p.b, [p.b[0] + nx, p.b[1] + ny], [p.a[0] + nx, p.a[1] + ny]])); }
  road = union(road); road = grow(grow(road, 2.6), -2.6);
  const foot = Object.values(L.FOOT).map(orient);
  const roads = ex(clip(C.ctUnion, road, null));
  for (const p of roads) b.flat('asphalt', p.outer, 0.03, '#c9c6c2', p.holes);

  // ---- sidewalks hug the roads that really have them ------------------------------
  let side = []; for (const r of L.ROADS) if (r.side) side.push(...ribbon(r.pts, r.w + r.side * 2));
  side = flatT(clip(C.ctDifference, union(side), road.concat(foot)));
  const cut = []; for (const p of L.PAVES) if (p.m !== 'zig') cut.push(...(p.poly ? [orient(p.poly)] : ribbon(p.path, p.w)));
  const westCut = [orient([[-120, -130], [-86, -130], [-86, 60], [-120, 60]]), orient([[96.6, -400], [140, -400], [140, 40], [96.6, 40]])];
  const sideT = clip(C.ctDifference, side, cut.concat(westCut));
  for (const p of ex(sideT)) { b.flat('zig', p.outer, 0.13, '#ffffff', p.holes); b.cflat(p.outer, 0.13, p.holes); }

  // ---- other paved areas ------------------------------------------------------------
  const order = ['concrete', 'zigRed', 'tileRed', 'zig', 'hex', 'marble'];
  for (const m of order) {
    let a = []; for (const p of L.PAVES) if (p.m === m) a.push(...(p.poly ? [orient(p.poly)] : ribbon(p.path, p.w, E.etOpenRound)));
    if (!a.length) continue;
    const t = clip(C.ctDifference, union(a), road.concat([orient([[LS.x0, LS.y0], [LS.x1, LS.y0], [LS.x1, LS.y1], [LS.x0, LS.y1]])]));
    for (const p of ex(t)) { b.flat(m, p.outer, 0.1, m === 'concrete' ? '#b9b2a6' : '#ffffff', p.holes); b.cflat(p.outer, 0.1, p.holes); }
  }
  // ---- kerbs: red/white blocks on the main campus, plain concrete up north ------------
  const skip = (x, y) => L.NO_KERB.some((k) => Math.hypot(x - k[0], y - k[1]) < k[2]) || (x < -84 && y > 128 && y < 300 && x < -93);
  for (const p of roads) for (const ring of [p.outer, ...p.holes]) {
    const cl = [...ring, ring[0]], per = pathLen(cl), n = Math.max(8, Math.round(per / 0.55)), st = per / n;
    const s = samplePath(cl, st).slice(0, n);
    const N = s.length, nor = s.map((a, i) => { const p0 = s[(i + N - 1) % N], p1 = s[(i + 1) % N], dx = p1.x - p0.x, dy = p1.y - p0.y, l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
    for (let i = 0; i < N; i++) {
      const a = s[i], c = s[(i + 1) % N]; if (skip(a.x, a.y)) continue;
      const north = a.y > 60 || (a.x > 34 && a.y > -60), w = north ? 0.16 : 0.2, h = north ? 0.13 : 0.18, na = nor[i], nc = nor[(i + 1) % N];
      const col = north ? (i % 5 === 0 ? '#a7a196' : '#b5afa3') : (i & 1 ? '#dcd6cc' : '#a85247');
      const A = [a.x, 0, -a.y], B = [c.x, 0, -c.y], A2 = [a.x + na[0] * w, 0, -(a.y + na[1] * w)], B2 = [c.x + nc[0] * w, 0, -(c.y + nc[1] * w)], up = (p, y) => [p[0], y, p[2]];
      b.quad('concrete', up(B, 0), up(A, 0), up(A, h), up(B, h), col); b.quad('concrete', up(B, h), up(A, h), up(A2, h), up(B2, h), col); b.quad('concrete', up(A2, 0), up(B2, 0), up(B2, h), up(A2, h), col);
    }
  }
  // ---- line markings -------------------------------------------------------------------
  const W = '#e6e3da', Y = 0.036;
  const strip = (x, y, ang, l, w, col = W, h = Y) => { const c = Math.cos(ang), s = Math.sin(ang), P = (u, v) => [x + c * u - s * v, h, -(y + s * u + c * v)]; marks.quad('mark', P(-l / 2, -w / 2), P(l / 2, -w / 2), P(l / 2, w / 2), P(-l / 2, w / 2), col); };
  const near = (x, y, r) => L.ROADS.some((o) => o !== r && o.pts.some((p, i) => i && Math.min(Math.hypot(p[0] - x, p[1] - y), Math.hypot(o.pts[i - 1][0] - x, o.pts[i - 1][1] - y)) < 7));
  for (const r of L.ROADS) {
    if (r.line) for (const p of samplePath(r.pts, 5.2, 4)) if (!near(p.x, p.y, r)) strip(p.x, p.y, p.ang, 1.9, 0.11);
    if (r.edge || r.line) for (const sgn of [-1, 1]) for (const p of samplePath(r.pts, 1.5, 1)) { const o = (r.w / 2 - 0.34) * sgn, x = p.x - Math.sin(p.ang) * o, y = p.y + Math.cos(p.ang) * o; if (!near(p.x, p.y, r) && !(r.id === 'temple' && sgn > 0 && y > 162 && y < 201)) strip(x, y, p.ang, 1.56, 0.1); }
  }
  for (const [x, y, deg, w] of [[79, -102, 0, 8.2], [-28, -102.3, 0, 8.2], [70, -247.5, 0, 6.4], [89.6, -236, 90, 8.2], [90.9, -150, 90, 8.2], [-39, -90, 90, 6], [33.6, 46, 122, 6.8], [80, -34.8, 120, 6.8], [22.6, 104, 97, 6.8], [-82, -247, 0, 6.4], [-39.2, -30, 90, 6]]) {
    const a = deg * Math.PI / 180; for (let i = 0; i < Math.floor(w / 0.62); i++) { const v = -w / 2 + 0.4 + i * 0.62; strip(x - Math.sin(a) * v, y + Math.cos(a) * v, a + 0.12, 2.5, 0.26, W, Y + 0.004); }
    for (const e of [-1.45, 1.45]) strip(x + Math.cos(a) * e, y + Math.sin(a) * e, a + Math.PI / 2, w, 0.12);
  }
  for (const p of L.BAYS) for (let i = 0; i <= p.n; i++) { const t = i / p.n, dx = p.b[0] - p.a[0], dy = p.b[1] - p.a[1], l = Math.hypot(dx, dy), nx = -dy / l * p.side, ny = dx / l * p.side; strip(p.a[0] + dx * t + nx * p.d / 2, p.a[1] + dy * t + ny * p.d / 2, Math.atan2(ny, nx), p.d, 0.11); }

  // ---- public roads around the campus ----------------------------------------------------
  let out = []; for (const r of L.OUTER) out.push(...ribbon(r.pts, r.w)); out = union(out); out = flatT(clip(C.ctDifference, grow(grow(out, 3), -3), grow(road, -0.4)));
  const o2 = new Builder('outer'); for (const p of ex(clip(C.ctUnion, out, null))) o2.flat('asphalt', p.outer, 0.02, '#bdbab6', p.holes);
  for (const r of L.OUTER.slice(0, 5)) for (const p of samplePath(r.pts, 6, 2)) if (Math.abs(p.x) < 260) { const c = Math.cos(p.ang), s = Math.sin(p.ang), P = (u, v) => [p.x + c * u - s * v, 0.028, -(p.y + s * u + c * v)]; o2.quad('mark', P(-1.2, -0.07), P(1.2, -0.07), P(1.2, 0.07), P(-1.2, 0.07), W); }

  // ---- lawn / soil mask -----------------------------------------------------------------------
  const X0 = -130, Y0 = -420, MW = 270, MH = 840, k = q.low ? 3 : 4, w = MW * k, h = MH * k;
  const chan = (draw, blur) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(k, 0, 0, -k, -X0 * k, (Y0 + MH) * k); draw(g); if (blur) { const d = document.createElement('canvas'); d.width = w; d.height = h; const e = d.getContext('2d', { willReadFrequently: true }); e.filter = `blur(${blur}px)`; e.drawImage(c, 0, 0); return e.getImageData(0, 0, w, h).data; } return g.getImageData(0, 0, w, h).data; };
  const poly = (g, p) => { g.beginPath(); p.forEach((a, i) => (i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1]))); g.closePath(); g.fill(); };
  const grey = (v) => { const n = Math.round(v * 255); return `rgb(${n},${n},${n})`; };
  const soil = chan((g) => { g.fillStyle = grey(0.62); g.fillRect(X0, Y0, MW, MH); g.fillStyle = grey(0.3); poly(g, L.BOUNDARY); for (const z of L.ZONES) { g.fillStyle = grey(z.d); poly(g, z.poly); } }, 3.5);
  const blade = chan((g) => {
    g.fillStyle = grey(0.4); g.fillRect(X0, Y0, MW, MH); g.fillStyle = grey(0.62); poly(g, L.BOUNDARY); for (const z of L.ZONES) { g.fillStyle = grey(z.g); poly(g, z.poly); }
    g.fillStyle = '#000'; const fill = (ps, e = 0.3) => { for (const p of ps) { poly(g, p); g.lineWidth = e; g.strokeStyle = '#000'; g.stroke(); } };
    const evenFill = (list) => { for (const p of list) { g.beginPath(); for (const r of [p.outer, ...p.holes]) { r.forEach((a, i) => (i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1]))); g.closePath(); } g.fill('evenodd'); g.lineWidth = 0.7; g.strokeStyle = '#000'; g.stroke(); } };
    evenFill(roads); evenFill(ex(sideT)); evenFill(ex(clip(C.ctUnion, out, null))); fill(Object.values(L.FOOT), 1);
    for (const p of L.PAVES) if (p.poly) fill([p.poly]); else { g.lineWidth = p.w + 0.3; g.strokeStyle = '#000'; g.lineCap = 'round'; g.beginPath(); p.path.forEach((a, i) => (i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1]))); g.stroke(); }
    fill([[[72.6, 12], [82, 15.4], [94.6, -17], [84.8, -22]], [[-31.8, -58], [-23, -58], [-23, -75], [-31.8, -75]]], 0.6);
  }, 0.6);
  const d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, j = ((h - 1 - y) * w + x) * 4; d[j] = soil[i]; d[j + 1] = blade[i]; d[j + 2] = 0; d[j + 3] = 255; }
  const mask = dataTex(d, w, h, false); mask.wrapS = mask.wrapT = THREE.ClampToEdgeWrapping; mask.generateMipmaps = false; mask.minFilter = THREE.LinearFilter;
  const rect = new THREE.Vector4(X0, Y0, MW, MH);
  U.mask = { value: mask }; U.maskRect = { value: rect }; U.city = { value: dataTex(new Uint8Array([0, 0, 0, 255]), 1, 1, false) };

  const gm = new THREE.MeshStandardMaterial({ map: T.grass, normalMap: T.grassN, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.97, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 12 });
  gm.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tDirt: { value: T.dirt }, tMask: U.mask, uRect: U.maskRect, tCity: U.city, uSunD: U.sunDir, uDay: U.day });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; uniform sampler2D tDirt,tMask,tCity; uniform vec4 uRect; uniform vec3 uSunD; uniform float uDay;\n' + NOISE).replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\n' + GROUND_FN + CITY_FN).replace('#include <map_fragment>', `{ vec2 g_=vec2(vWp.x,-vWp.z); if(g_.x>${LS.x0.toFixed(2)}&&g_.x<${LS.x1.toFixed(2)}&&g_.y>${LS.y0.toFixed(2)}&&g_.y<${LS.y1.toFixed(2)}) discard; diffuseColor.rgb=cityCol(g_); }`);
  };
  const g = new THREE.PlaneGeometry(5200, 5200, 1, 1); g.rotateX(-Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, g.attributes.position.getX(i) / 2.6, -g.attributes.position.getZ(i) / 2.6);
  const plane = new THREE.Mesh(g, gm); plane.receiveShadow = true; plane.name = 'terrain';
  const group = new THREE.Group(); group.add(plane, b.build(M, { cast: false }), marks.build(M, { cast: false }), o2.build(M, { cast: false }));
  return { group, colliders: [b], roads, sidewalks: ex(sideT), outer: ex(clip(C.ctUnion, out, null)), mask, onRoad: (x, y, m = 0) => roads.some((p) => inPoly(x, y, p.outer) && !p.holes.some((h2) => inPoly(x, y, h2))) };
}

export const GROUND_FN = /* glsl */`
vec3 groundMix(vec2 w,float soil){
  float n1=fb(w*.42), n2=fb(w*.055+11.), n3=fb(w*.16+2.);
  vec3 g=texture2D(map,w/3.3).rgb*.62+texture2D(map,w.yx/9.7+.31).rgb*.38;
  g*=mix(vec3(.74,.9,.62),vec3(1.24,1.12,1.02),n2); g=mix(g,g*vec3(1.32,1.14,.86),smoothstep(.5,.85,n3)*.55);
  vec3 e=texture2D(tDirt,w/4.6).rgb*.6+texture2D(tDirt,w.yx/13.+.2).rgb*.4; e*=mix(.72,1.12,n2);
  float s=smoothstep(.36,.66,soil+(n1-.5)*.62+(n3-.5)*.22);
  return mix(g,e,s);
}
float soilAt(vec2 w){ vec2 m=(w-uRect.xy)/uRect.zw; return (m.x>0.&&m.y>0.&&m.x<1.&&m.y<1.)?texture2D(tMask,m).r:.6; }
vec3 groundCol(vec2 w){ return groundMix(w,soilAt(w)); }`;

/** Streets, lawns and building shadows of the surrounding city, read from the map painted in sector.js. */
const CITY_FN = /* glsl */`
vec3 cityCol(vec2 w){
  vec2 q=abs(w-uRect.xy-uRect.zw*.5)-uRect.zw*.5; float o=smoothstep(0.,14.,max(q.x,q.y)); vec4 y=texture2D(tCity,w/2400.+.5);
  vec3 c=groundMix(w,mix(soilAt(w),.2,y.g)); float r=y.r;
  if(r>.02){ float n=fb(w*.23); c=mix(c,vec3(.36,.31,.26)*(.8+.4*n),smoothstep(.12,.36,r)); c=mix(c,vec3(.085,.087,.092)*(.8+.45*n),smoothstep(.62,.86,r)); }
  if(o>0.&&uDay>0.){ vec2 s=vec2(uSunD.x,-uSunD.z)/max(uSunD.y,.1); s*=min(1.,2.6/length(s)); float k=0.; for(int i=0;i<9;i++){ float t=(float(i)+.5)/9.; t*=t*85.; k=max(k,smoothstep(0.,2.5,texture2D(tCity,(w+s*t)/2400.+.5).b*85.-t)); } c*=1.-.62*k*o*uDay; }
  return c;
}`;
