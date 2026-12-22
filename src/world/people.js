import * as THREE from 'three';
import { U } from '../engine/materials.js';
import { rng, samplePath, pathLen, lerp, clamp, TAU } from '../engine/util.js';
import { BENCHES } from '../data/layout.js';

// Students and staff: one low-poly body per variant, posed entirely in the vertex shader.
// Parts: 0 skin, 1 top, 2 trousers, 3 shoes, 4 hair, 5 bag. Bones: 0 trunk, 1/2 left leg, 3/4 right leg, 5/6 left arm, 7/8 right arm, 9 head.
class Body {
  constructor() { this.p = []; this.n = []; this.d = []; this.i = []; this.k = 0; }
  loft(rings, part, bone, seg = 9, cap = 3) { // ring: [x, y, z, rx, rz] stacked mostly along y
    const G = rings.map(([x, y, z, rx, rz]) => Array.from({ length: seg }, (_, j) => { const a = j / seg * TAU; return [x + Math.cos(a) * rx, y, z + Math.sin(a) * rz]; })), n = G.length, id = [], P = typeof part === 'function' ? part : () => part;
    for (let i = 0; i < n; i++) { const R = []; for (let j = 0; j < seg; j++) { const a = G[Math.min(n - 1, i + 1)][j], b = G[Math.max(0, i - 1)][j], c = G[i][(j + 1) % seg], d = G[i][(j + seg - 1) % seg], u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]]; let N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const s = Math.sign(rings[n - 1][1] - rings[0][1]) || 1, l = Math.hypot(...N) || 1; N = N.map((q) => q / l * s); R.push(this.v(G[i][j], N, P(i, j), bone)); } id.push(R); }
    const up = rings[n - 1][1] > rings[0][1]; for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const k = (j + 1) % seg, a = id[i][j], b = id[i + 1][j], c = id[i + 1][k], d = id[i][k]; up ? this.i.push(a, b, c, a, c, d) : this.i.push(a, c, b, a, d, c); }
    for (const [e, on] of [[0, cap & 1], [n - 1, cap & 2]]) if (on) { const r = rings[e], ny = (e === 0) === up ? -1 : 1, c = this.v([r[0], r[1] + ny * 0.008, r[2]], [0, ny, 0], P(e, 0), bone); for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; ny > 0 ? this.i.push(c, id[e][k], id[e][j]) : this.i.push(c, id[e][j], id[e][k]); } }
    return this;
  }
  v(p, n, part, bone) { this.p.push(...p); this.n.push(...n); this.d.push(part, bone); return this.k++; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.n), 3)); g.setAttribute('aD', new THREE.BufferAttribute(new Float32Array(this.d), 2)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
function person(o, S = 9) {
  const b = new Body(), f = o.f, w = f ? 0.9 : 1;
  if (o.kurta) b.loft([[0, 0.6, 0, 0.155, 0.19], [0, 0.78, 0, 0.14, 0.175], [0, 0.94, 0, 0.12, 0.158], [0, 1.08, 0, 0.1, 0.132], [0.012, 1.24, 0, 0.118, 0.152], [0.005, 1.34, 0, 0.1, 0.168], [0, 1.4, 0, 0.076, 0.14], [0, 1.44, 0, 0.05, 0.062]], 1, 0, S);
  else b.loft([[0, 0.79, 0, 0.126 * w, 0.18], [0, 0.88, 0, 0.123 * w, 0.175], [0, 0.98, 0, 0.115 * w, 0.158 * w], [0.004, 1.12, 0, 0.11 * w, 0.152 * w], [0.012, 1.26, 0, 0.123 * w, 0.18 * w], [0.004, 1.35, 0, 0.108 * w, 0.19 * w], [0, 1.41, 0, 0.078, 0.145 * w], [0, 1.45, 0, 0.055, 0.066]], 1, 0, S);
  b.loft([[0, 0.78, 0, 0.1, 0.15], [0, 0.9, 0, 0.1 * w, 0.14]], 2, 0, S);
  b.loft([[0, 1.42, 0, 0.046, 0.05], [0.006, 1.52, 0, 0.043, 0.046]], 0, 9, 7, 0);
  b.loft([[0.02, 1.488, 0, 0.034, 0.036], [0.022, 1.512, 0, 0.062, 0.054], [0.016, 1.555, 0, 0.082, 0.068], [0.008, 1.61, 0, 0.09, 0.075], [0, 1.665, 0, 0.082, 0.07], [-0.004, 1.705, 0, 0.05, 0.045]], 0, 9, S);
  b.loft([[-0.03, f ? 1.5 : 1.548, 0, 0.066, 0.074], [-0.03, 1.59, 0, 0.082, 0.083], [-0.012, 1.655, 0, 0.099, 0.084], [-0.008, 1.7, 0, 0.078, 0.068], [-0.01, 1.733, 0, 0.035, 0.034]], 4, 9, S); // hair cap sits back so the face shows
  if (f) b.loft([[-0.11, o.long ? 1.12 : 1.26, 0, 0.018, 0.045], [-0.105, 1.3, 0, 0.033, 0.075], [-0.082, 1.46, 0, 0.042, 0.08], [-0.05, 1.62, 0, 0.06, 0.08]], 4, 9, 7);
  for (const s of [-1, 1]) b.loft([[0.096, 1.602, s * 0.03, 0.006, 0.011], [0.096, 1.616, s * 0.03, 0.006, 0.011]], 4, 9, 5); b.loft([[0.1, 1.562, 0, 0.012, 0.012], [0.098, 1.6, 0, 0.007, 0.008]], 0, 9, 5);
  for (const [s, t] of [[-1, 1], [1, 3]]) { const z = s * 0.086 * w, lw = o.kurta ? 0.82 : f ? 0.88 : 1; b.loft([[0, 0.86, z, 0.08 * lw, 0.072 * lw], [0, 0.7, z, 0.08 * lw, 0.074 * lw], [0, 0.46, z, 0.062 * lw, 0.06 * lw]], 2, t, S - 1, 2); b.loft([[0, 0.5, z, 0.062 * lw, 0.06 * lw], [-0.006, 0.34, z, 0.062 * lw, 0.057 * lw], [0, 0.09, z, 0.058 * lw, 0.055 * lw]], 2, t + 1, S - 1, 1); b.loft([[0.035, 0, z, 0.128, 0.048], [0.035, 0.035, z, 0.13, 0.05], [0.015, 0.075, z, 0.092, 0.044], [0, 0.11, z, 0.05, 0.042]], 3, t + 1, S); }
  for (const [s, t] of [[-1, 5], [1, 7]]) { const z = s * (f ? 0.185 : 0.208); b.loft([[0, 1.395, z - s * 0.012, 0.05, 0.043], [0, 1.33, z, 0.054 * w, 0.05 * w], [0, 1.2, z + s * 0.006, 0.05 * w, 0.047 * w], [0, 1.195, z + s * 0.006, 0.037, 0.036], [0, 1.08, z + s * 0.008, 0.036, 0.035]], (i) => (i < 3 || o.full ? 1 : 0), t, 8); b.loft([[0, 1.11, z + s * 0.008, 0.037, 0.036], [0, 0.98, z + s * 0.008, 0.033, 0.031], [0, 0.86, z + s * 0.008, 0.024, 0.022], [0.008, 0.81, z + s * 0.008, 0.03, 0.018], [0.014, 0.74, z + s * 0.004, 0.02, 0.013]], (i) => (o.full && i < 2 ? 1 : 0), t + 1, 7); }
  { const z = (f ? 0.185 : 0.208) + 0.008; b.loft([[0.036, 0.7, z, 0.007, 0.042], [0.036, 0.85, z, 0.007, 0.042]], 3.4, 8, 6); b.loft([[0.03, 0.72, 0, 0.02, 0.13], [0.03, 0.9, 0, 0.02, 0.13]], 5.4, 8, 4); } // phone and book, only shown in the poses that use them
  if (o.bag) { b.loft([[-0.2, 1.0, 0, 0.075, 0.13], [-0.215, 1.05, 0, 0.1, 0.15], [-0.205, 1.24, 0, 0.095, 0.15], [-0.18, 1.38, 0, 0.065, 0.12], [-0.16, 1.41, 0, 0.03, 0.07]], 5, 0, S); for (const s of [-1, 1]) b.loft([[0.112, 1.06, s * 0.1, 0.012, 0.02], [0.13, 1.22, s * 0.105, 0.012, 0.022], [0.115, 1.34, s * 0.1, 0.014, 0.022], [0.02, 1.435, s * 0.09, 0.05, 0.022]], 5, 0, 6); }
  return b.geo();
}

const POSE = /* glsl */`
void bend_(inout vec3 p,inout vec3 n,vec2 o,float a){ float c=cos(a),s=sin(a); vec2 d=p.xy-o; p.xy=o+vec2(c*d.x-s*d.y,s*d.x+c*d.y); n.xy=vec2(c*n.x-s*n.y,s*n.x+c*n.y); }
void swing_(inout vec3 p,inout vec3 n,float z0,float a){ float c=cos(a),s=sin(a); vec2 o=vec2(1.39,z0),d=vec2(p.y,p.z)-o; p.yz=o+vec2(c*d.x-s*d.y,s*d.x+c*d.y); n.yz=vec2(c*n.y-s*n.z,s*n.y+c*n.z); }
void yaw_(inout vec3 p,inout vec3 n,vec2 o,float a){ float c=cos(a),s=sin(a); vec2 d=p.xz-o; p.xz=o+vec2(c*d.x-s*d.y,s*d.x+c*d.y); n.xz=vec2(c*n.x-s*n.z,s*n.x+c*n.z); }
void pose_(inout vec3 p,inout vec3 n){
  float b=aD.y, ph=iA.x, w=iA.y, k=iA.z, id=sin(uT*1.1+iA.x*3.);
  bool left=b<3.||(b>4.5&&b<6.5); float f=left?ph:ph+3.14159, run=max(0.,w-1.);
  if((aD.x>3.2&&aD.x<3.5&&(k<1.5||k>2.5))||(aD.x>5.2&&k<4.5)){ p=vec3(0.,1.,0.); return; }
  if(b>.5&&b<4.5){ // legs
    float th=sin(f)*(.44+.3*run)*min(w,1.)+.05*w, kn=-(max(0.,sin(f+2.35))*(.95+.7*run)+.06)*min(w,1.);
    if(k>.5&&k<1.5){ th=1.5; kn=-1.5+.08*sin(iA.x*5.+b); }
    if(b==2.||b==4.) bend_(p,n,vec2(0.,.48),kn); bend_(p,n,vec2(0.,.9),th);
  } else if(b>4.5&&b<8.5){ // arms
    float up=-sin(f)*(.42+.5*run)*min(w,1.)+.03*id, el=.16+.22*w*max(0.,-sin(f))+run*1.1; float sd=left?-1.:1., out_=.06;
    if(k>.5&&k<1.5){ up=.55; el=.75; }
    if(k>1.5&&k<2.5&&!left){ up=.42; el=1.72+.04*id; }                    // on the phone
    if(k>2.5&&k<3.5){ up=.5+.28*sin(uT*1.7+iA.x+sd); el=1.05+.3*sin(uT*2.3+iA.x*2.+sd); } // talking
    bool fold=k>3.5&&k<4.5; if(fold){ up=.38; el=2.; out_=.16; }            // folded hands
    if(k>4.5){ up=.32; el=1.55; out_=-.12; }                              // holding a book
    if(fold&&(b==6.||b==8.)){ // forearms turn inwards, hands stay upright and the palms meet in front of the chest
      bool hand=p.y<.85; float t=clamp((1.1-p.y)/.24,0.,1.); vec3 wr=vec3(0.,.86,sd*.21), wn=vec3(0.), d=p-wr;
      if(hand) bend_(d,n,vec2(0.),2.55); else { bend_(p,n,vec2(0.,1.1),el); yaw_(p,n,vec2(0.,sd*.21),-sd*.9); }
      bend_(wr,wn,vec2(0.,1.1),el); yaw_(wr,wn,vec2(0.,sd*.21),-sd*.9); if(hand) p=wr+d;
      swing_(wr,wn,sd*.2,-sd*out_); bend_(wr,wn,vec2(0.,1.39),up); swing_(p,n,sd*.2,-sd*out_); bend_(p,n,vec2(0.,1.39),up); p.z+=t*(sd*.02-wr.z);
    } else { if(b==6.||b==8.) bend_(p,n,vec2(0.,1.1),el); if(b==8.&&k>1.5&&k<2.5) yaw_(p,n,vec2(0.,.21),-.55); swing_(p,n,sd*.2,-sd*out_); bend_(p,n,vec2(0.,1.39),up); }
  } else if(b>8.5){ float a=.5*sin(uT*.35+iA.x*7.)*(1.-.6*min(w,1.)), c=cos(a), s=sin(a); p.xz=vec2(c*p.x-s*p.z,s*p.x+c*p.z); n.xz=vec2(c*n.x-s*n.z,s*n.x+c*n.z); if(k==2.||k==5.||k==4.) bend_(p,n,vec2(0.,1.46),-.3); }
  if(b<.5||b>4.5) bend_(p,n,vec2(0.,.92),-.05*w-.16*run);
  p.y+=.022*w*abs(cos(ph))-.01*w; if(k>.5&&k<1.5) p.y-=.415; if(w<.05&&k!=1.) p.y+=.004*id*step(.8,p.y);
}`;
function patch(m, depth) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 aD; attribute vec4 iA; attribute vec3 iS,iT,iK,iB; uniform float uT; ${depth ? '' : 'varying vec3 vC_;'}\n${POSE}`);
    if (depth) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position,n_=normal; pose_(transformed,n_);');
    else { s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 tp_=position, objectNormal=normal; pose_(tp_,objectNormal); vC_=aD.x<.5?iK:aD.x<1.5?iS:aD.x<2.5?iT:aD.x<3.5?vec3(.05,.045,.045):aD.x<4.5?vec3(.018,.014,.012):iB; vC_*=.82+.18*smoothstep(0.,1.1,position.y);').replace('#include <begin_vertex>', 'vec3 transformed=tp_;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC_;').replace('#include <color_fragment>', 'diffuseColor.rgb*=vC_;'); }
  }; m.customProgramCacheKey = () => 'ppl' + (depth ? 1 : 0); return m;
}

const SKIN = ['#8d5a3c', '#a06a48', '#7a4b31', '#b57f5c', '#94603f', '#c08d6b'], BLUE = ['#5f8fc4', '#6b9ace', '#5584ba', '#7aa5d4'], CAS = ['#e9e6df', '#2d2f36', '#8c2f33', '#2e5d4a', '#c9a23c', '#5a4a72', '#d8d2c6', '#33507c', '#a85a3c', '#6d7278'], PANT = ['#1d2330', '#22242a', '#2f3b52', '#3a3d42', '#4a4238', '#1b1d22'], KUR = ['#b23a52', '#2f6f7a', '#c98a2e', '#6a3d78', '#3c7a4e', '#d9d2c4', '#a8483a', '#34508a'], BAG = ['#1c1d20', '#273a5a', '#5a2226', '#30443a', '#4a4d52'];
const col = new THREE.Color(), hex = (h) => { col.set(h); return [col.r, col.g, col.b]; };
const VARS = [{ bag: 1 }, { full: 1 }, { f: 1, bag: 1, long: 1 }, { f: 1, kurta: 1, full: 1, long: 1 }, { f: 1, kurta: 1, bag: 1 }];

// Walking routes in map metres: [path, walkers, run?]
export const ROUTES = [
  [[[84, -96.6], [40, -96.8], [6, -96.9], [-30, -97]], 9], [[[84, -107.4], [40, -107.6], [8, -107.7], [-0.5, -107.6], [-0.5, -119]], 8], [[[-0.5, -119], [-0.5, -107.8], [-30, -107.7], [-35.4, -108], [-35.4, -124], [-39.5, -133], [-46, -141], [-56, -157]], 7],
  [[[1.2, -181], [1.2, -210], [1.2, -240]], 6], [[[37, -108], [37, -124], [18, -144], [17, -156], [11, -163], [1.2, -168], [1.2, -190]], 6], [[[-58, -160], [-60, -168], [-70, -178], [-87, -180]], 3], [[[-20, -146], [-17.5, -157], [-10, -163.6], [0, -167], [1.2, -181]], 5], [[[-22, -146], [-32, -152], [-44, -156], [-50, -168]], 4],
  [[[97.6, -240], [96.4, -180], [97.2, -112]], 4], [[[85, -112], [83.8, -160], [83, -238]], 4], [[[82, -242], [30, -242.2], [2, -242.4]], 5], [[[30.5, -250.8], [-14, -276], [-33, -290], [-52, -303]], 4], [[[-24, -250.8], [-24, -288]], 2], [[[-2, -242.6], [-50, -242.4], [-88, -242]], 3],
  [[[-36, -90], [-36.4, -40], [-36.4, 6], [-34, 20], [-22, 41], [-10, 49.4]], 6], [[[-42.4, -88], [-42.6, -20], [-42.2, 8], [-41, 24]], 4], [[[-41, 37.6], [-30, 40], [-20, 53], [-17.6, 68]], 3], [[[-52, -94], [-66, -93.6], [-80, -94]], 5], [[[88.4, -58], [82, -47], [56, -3], [34, 34], [25, 50]], 5], [[[33, 62], [55, 63.4], [59, 71], [54, 81.6], [33, 80.6]], 2],
  [[[13, 142], [3, 148], [-7, 163], [-12, 176], [-22, 203]], 4], [[[-44.4, 149], [-44.2, 181]], 3], [[[-54, 200], [-53, 214], [-53, 236]], 3], [[[-50, 242], [-50, 270], [-50.2, 296]], 5], [[[-41, 236], [-40.9, 296]], 2], [[[-46, 300], [-70, 302.6], [-90, 302.4]], 2], [[[-46, 330], [-49, 350], [-60, 361], [-88, 361]], 2], [[[20, 116], [24, 88], [27.6, 60], [31, 52]], 4],
  [[[-20, -80], [10, -84], [40, -78], [66, -80], [58, -52], [40, -46], [-20, -46], [-26, -66], [-20, -80]], 3, 1.7],
];

export class People {
  constructor(X = null, count = 1) {
    this.group = new THREE.Group(); this.group.name = 'people'; this.r = rng(1998); this.a = []; const r = this.r; this.mat = patch(new THREE.MeshStandardMaterial({ roughness: 0.82, envMapIntensity: 0.9 }), 0); this.dep = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), 1);
    for (const [pts, n, sp] of ROUTES) { const L = pathLen(pts), S = samplePath(pts, 0.8, 0); for (let i = 0; i < n; i++) this.add({ S, L, s: r() * L, dir: r() < 0.5 ? -1 : 1, v: sp ? 2.9 + r() * 0.9 : 1.05 + r() * 0.42, off: (r() - 0.5) * 1.3, run: sp ? 1 : 0, solo: sp }); }
    // pairs walk together
    for (let i = 1; i < this.a.length; i++) { const p = this.a[i - 1], q = this.a[i]; if (p.S && p.S === q.S && !p.pair && !q.solo && r() < 0.4) { q.pair = p; q.s = p.s; q.dir = p.dir; q.v = p.v; p.off = -0.38; q.off = 0.38; } }
    for (const [e, n, d] of BENCHES) { const k = r(); if (k < 0.42) this.add({ x: e, y: n, deg: d, pose: 1, h: 0.0, lat: r() < 0.5 ? 0.3 : -0.3 }); if (k < 0.2) this.add({ x: e, y: n, deg: d, pose: 1, lat: k < 0.1 ? 0 : 0.62 }); }
    const ring = (e, n, m, R = 0.8, o = {}) => { const a0 = r() * TAU; for (let i = 0; i < m; i++) { const a = a0 + i / m * TAU; this.add({ x: e + Math.cos(a) * R, y: n + Math.sin(a) * R, deg: a * 180 / Math.PI + 180 + (r() - 0.5) * 24, pose: r() < 0.45 ? 3 : r() < 0.3 ? 5 : 0, ...o }); } };
    for (const [e, n, m] of [[6, -115.2, 3], [-14, -119, 2], [-33, -146, 4], [-43.6, -161, 3], [9.4, -160, 3], [-3.6, -186, 3], [4.4, -214, 2], [-58, -91.6, 4], [-73, -92.4, 3], [70, -250, 3], [79, -255.4, 2], [-49.8, 200, 3], [-51, 258, 4], [-51, 283, 3], [-46.8, 32, 3], [40, -118, 2], [-55.6, 12, 3], [58, 64.2, 2], [-20, -88.4, 3], [24, -99, 2], [-26, 45.5, 3], [-52, 330, 2]]) ring(e, n, m);
    for (const [e, n, d, p] of [[53.3, 71.3, 184, 4], [57.4, 70.5, 172, 4], [57.7, 74.1, 190, 4], [2.6, -122.6, 90, 2], [-39, -109, 90, 2], [30.4, -200, 0, 2], [64, -108, 100, 2], [12, -245.6, 90, 0]]) this.add({ x: e, y: n, deg: d, pose: p });
    for (const [e, n, d] of [[93.4, -95.6, 20], [93.8, -106.4, 0], [95.2, -243, 10], [0.6, 220.6, 0]]) this.add({ x: e, y: n, deg: d, pose: 0, guard: 1 });
    for (const [e, n, d] of X?.libSeats || []) this.add({ x: e, y: n, deg: d, pose: 1, h: -40, zone: 1 }); for (const [e, n, d] of X?.libStaff || []) this.add({ x: e, y: n, deg: d, pose: 0, h: -40, zone: 1 });
    const team = (n, o, shirts, legs) => Array.from({ length: n }, (_, i) => Object.assign(this.add({ x: 0, y: 0, deg: 0, pose: 0, ctl: 1, run: 1, h: 0.03, w: 0 }), { rank: 0, S1: hex(shirts[i % shirts.length]), T1: hex(legs[i % legs.length]), ...o }));
    this.eleven = [...team(5, {}, ['#1f56b8'], ['#16181d', '#1c2440']), ...team(5, {}, ['#f0c419'], ['#16181d', '#23262c'])]; this.eleven[0].S1 = hex('#d9572c'); this.eleven[5].S1 = hex('#3fae5a'); this.hoops = team(4, {}, ['#b5362e', '#e8e6df', '#22262e', '#2f7d8c'], ['#1b1d22', '#2f3b52']);
    this.me = this.add({ x: 0, y: 0, deg: 0, pose: 0, me: 1 }); Object.assign(this.me, { t: 0, hs: 1, rank: 0, S1: hex('#c0604b'), T1: hex('#2f3b52'), K1: hex('#a06a48'), B1: hex('#0d5b44') }); this.self = null; this.inside = false;
    this.sets = VARS.map((v, i) => { const n = this.a.filter((q) => q.t === i).length, mk = (S) => { const g = person(v, S), m = new THREE.InstancedMesh(g, this.mat, n + 1); for (const [k, s] of [['iA', 4], ['iS', 3], ['iT', 3], ['iK', 3], ['iB', 3]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array((n + 1) * s), s)); m.customDepthMaterial = this.dep; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; this.group.add(m); return m; }; return [mk(10), mk(6)]; });
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); this.up = new THREE.Vector3(0, 1, 0); this.sp = new THREE.Sphere(); this.k = count; this.range = 150;
  }
  add(o) { const r = this.r, girl = r() < 0.42 && !o.guard, t = o.pose === 1 ? (girl ? 3 : 1) : girl ? 2 + Math.floor(r() * 3) : r() < 0.62 || o.run ? 0 : 1, uni = r() < 0.55, v = VARS[t]; this.a.push(Object.assign(o, { t: o.guard ? 1 : o.run ? 1 : t, ph: r() * 9, rank: r() * (o.guard ? 0 : 1), hs: girl ? 0.91 + r() * 0.06 : 0.97 + r() * 0.08, S1: hex(o.guard ? '#3f5f8f' : v.kurta ? r.pick(KUR) : uni ? r.pick(BLUE) : r.pick(CAS)), T1: hex(o.guard ? '#1b2333' : v.kurta ? r.pick(['#e8e2d6', '#23252b', '#c9bda8']) : r.pick(PANT)), K1: hex(r.pick(SKIN)), B1: hex(r.pick(BAG)), walk: 0 })); return o; }
  /** Where a walker is: route position s, moved sideways by the walker's own offsets. Returns [east, north, heading, height]. */
  at(p) { const S = p.S, f = clamp(p.s / 0.8, 0, S.length - 1.001), i = Math.floor(f), t = f - i, j = Math.min(S.length - 1, i + 1), a = S[i], b = S[j], O = p.O, o = O ? lerp(O[i], O[j], t) : p.off, sn = Math.sin(a.ang), cs = Math.cos(a.ang); return [lerp(a.x, b.x, t) - sn * o, lerp(a.y, b.y, t) + cs * o, a.ang + (O ? Math.atan((O[j] - O[i]) / 0.8) : 0), p.G ? lerp(p.G[i], p.G[j], t) : 0.1]; }
  update(dt, eye, fr, player) {
    const n = this.sets.map(() => [0, 0]), R = this.range; this.near = null; let nd = 9; if (this.todo?.length) this.lead(this.todo.pop());
    for (const p of this.a) {
      if (p.rank > this.k || (!p.me && !!p.zone !== this.inside)) continue;
      let x = p.x, y = p.y, deg = p.deg, w = 0;
      if (p.me) { const s = this.self; if (!s) continue; x = s.e; y = s.n; deg = s.deg; p.h = s.h; p.pose = s.pose; p.t = s.pose === 1 ? 1 : 0; w = s.w; p.ph += s.v * dt * (s.w > 1.2 ? 3.4 : 4.5); }
      else if (p.S) {
        const [px, py, ang, gy] = this.at(p), d = p.dir, h = ang + (d < 0 ? Math.PI : 0); x = px; y = py; p.gy = gy; let go = 1;
        if (player) { const dx = player.x - x, dy = -player.z - y, dd = Math.hypot(dx, dy), ah = dx * Math.cos(h) + dy * Math.sin(h); if (dd < 1.5 && ah > 0.1 && Math.abs(player.y) < 3) go = 0; }
        p.go = lerp(p.go ?? 1, go, Math.min(1, dt * 6)); w = p.go * (1 + p.run * 0.9); if (p.pair) { p.s = p.pair.s; p.dir = p.pair.dir; } else { p.s += p.v * d * p.go * dt; if (p.s < 0.2 || p.s > p.L - 0.4) { p.dir = p.s < 0.2 ? 1 : -1; p.s = clamp(p.s, 0.2, p.L - 0.4); } }
        p.ph += p.v * p.go * dt * (p.run ? 3.4 : 4.5); let dh = h - (p.hd ?? h); dh = Math.atan2(Math.sin(dh), Math.cos(dh)); p.hd = (p.hd ?? h) + dh * Math.min(1, dt * 5); deg = p.hd * 180 / Math.PI;
      } else if (p.ctl) w = p.w; else if (p.lat !== undefined) { const a = p.deg * Math.PI / 180; x = p.x - Math.sin(a) * p.lat - Math.cos(a) * 0.02; y = p.y + Math.cos(a) * p.lat; }
      const D = Math.hypot(x - eye.x, -y - eye.z); if (D > R) continue; this.sp.center.set(x, (p.h || 0) + 0.9, -y); this.sp.radius = 1.2 + (D < 40 ? 4 : 0); if (!fr.intersectsSphere(this.sp)) continue;
      const l = D < 26 ? 0 : 1, m = this.sets[p.t][l], i = n[p.t][l]++, g = m.geometry.attributes; this.m.compose(this.v.set(x, p.h || 0.0, -y), this.q.setFromAxisAngle(this.up, deg * Math.PI / 180), this.s.setScalar(p.hs)); m.instanceMatrix.array.set(this.m.elements, i * 16);
      if (p.S) m.instanceMatrix.array[i * 16 + 13] = p.gy ?? 0.1; const A = g.iA.array; A[i * 4] = p.ph; A[i * 4 + 1] = w; A[i * 4 + 2] = p.pose || 0; g.iS.array.set(p.S1, i * 3); g.iT.array.set(p.T1, i * 3); g.iK.array.set(p.K1, i * 3); g.iB.array.set(p.B1, i * 3); if (D < nd && !p.me) { nd = D; this.near = p; p.wx = x; p.wy = y; p.D = D; }
    }
    this.sets.forEach((L, t) => L.forEach((m, l) => { const c = n[t][l]; m.count = c; m.visible = c > 0; if (c) { m.instanceMatrix.needsUpdate = true; for (const k of ['iA', 'iS', 'iT', 'iK', 'iB']) m.geometry.attributes[k].needsUpdate = true; } }));
  }
  /** Once collision data exists: move anyone standing inside something, and queue the walking routes for lead(). */
  settle(col, floor) {
    const o = {}, v = new THREE.Vector3(), hit = this.hit = (x, y, r, g = 0.1) => { v.set(x, g + Math.max(0.5, r + 0.12), -y); col.capsule(v, r, 1.1, o); return o.wall > 0.02 || o.dy > 0.02; };
    for (const p of this.a) {
      if (p.zone || p.me || p.ctl || p.S || p.pose === 1 || !hit(p.x, p.y, 0.26, floor(p.x, p.y))) continue;
      search: for (let r = 0.25; r < 2.6; r += 0.25) for (let k = 0; k < 12; k++) { const x = p.x + Math.cos(k * TAU / 12) * r, y = p.y + Math.sin(k * TAU / 12) * r; if (!hit(x, y, 0.3, floor(x, y)) && !this.a.some((q) => q !== p && !q.S && Math.hypot(q.x - x, q.y - y) < 0.5)) { p.x = x; p.y = y; break search; } }
    }
    this.col = col; this.todo = [...new Set(this.a.filter((p) => p.S).map((p) => p.S))];
  }
  /** Give everyone on route S a line of their own that goes round trees, posts and hedges. One route per frame, so loading isn't held up. */
  lead(S) {
    const W = 6, K = 2 * W + 1, D = 0.3, n = S.length, B = new Uint8Array(n * K);
    S.forEach((a, i) => { const sn = Math.sin(a.ang), cs = Math.cos(a.ang); if (this.hit(a.x, a.y, W * D + 0.42)) for (let k = 0; k < K; k++) { const f = (k - W) * D; if (this.hit(a.x - sn * f, a.y + cs * f, 0.42)) B[i * K + k] = 1; } });
    for (const p of this.a) if (p.S === S) { // cheapest line: near one's own side, changing sides gently, never through anything solid
      let C = new Float32Array(K); const F = new Int8Array(n * K), O = new Float32Array(n); for (let i = 0; i < n; i++) { const N = new Float32Array(K); for (let k = 0; k < K; k++) { let b = 1e9, w = 0; if (!i) b = 0; else for (let q = -1; q <= 1; q++) if (k + q >= 0 && k + q < K && C[k + q] + Math.abs(q) * 0.35 < b) { b = C[k + q] + Math.abs(q) * 0.35; w = q; } N[k] = b + Math.abs((k - W) * D - p.off) * 0.5 + B[i * K + k] * 40; F[i * K + k] = w; } C = N; }
      let k = C.indexOf(Math.min(...C)); for (let i = n - 1; i >= 0; i--) { O[i] = (k - W) * D; k += F[i * K + k]; } for (let i = 1; i < n - 1; i++) O[i] = (O[i - 1] + O[i] * 2 + O[i + 1]) / 4;
      p.O = O; p.G = Float32Array.from(S, (a, i) => clamp(this.col.height(a.x - Math.sin(a.ang) * O[i], -(a.y + Math.cos(a.ang) * O[i]), 1.2), 0, 0.6));
    }
  }
  /** Sample standing height once collision data exists. */
  ground(fn) { for (const p of this.a) { if (p.zone || p.me || p.ctl) continue; if (p.S) continue; const a = (p.deg || 0) * Math.PI / 180, f = p.lat === undefined ? 0 : 0.55; p.h = fn(p.x + Math.cos(a) * f, p.y + Math.sin(a) * f) ?? 0; } }
}

/** Black kites wheeling over the campus. */
export function birds(n = 16) {
  const g = new THREE.BufferGeometry(), P = [-0.32, 0, 0, 0.3, 0, 0, 0, 0.02, 0.09, -0.32, 0, 0, 0, 0.02, -0.09, 0.3, 0, 0, 0.14, 0, 0.05, -0.12, 0, 0.05, -0.1, 0.03, 0.78, 0.14, 0, -0.05, -0.1, 0.03, -0.78, -0.12, 0, -0.05, -0.28, 0, 0, -0.52, 0, 0.1, -0.52, 0, -0.1]; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.computeVertexNormals();
  const r = rng(71), O = new Float32Array(n * 4), Q = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const c = [[-10, 120], [40, 40], [-60, -140], [0, 260]][i % 4]; O.set([c[0] + (r() - 0.5) * 60, 26 + r() * 34, c[1] + (r() - 0.5) * 60, 14 + r() * 34], i * 4); Q.set([r() * TAU, (0.11 + r() * 0.12) * (r() < 0.5 ? -1 : 1), 0.8 + r() * 0.6, r() * 9], i * 4); }
  const ig = new THREE.InstancedBufferGeometry(); ig.attributes = g.attributes; ig.setAttribute('iO', new THREE.InstancedBufferAttribute(O, 4)); ig.setAttribute('iQ', new THREE.InstancedBufferAttribute(Q, 4)); ig.instanceCount = n;
  const m = new THREE.MeshBasicMaterial({ color: '#2b2520', side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.uniforms.uT = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iO,iQ; uniform float uT;').replace('#include <begin_vertex>', `float a=iQ.x+uT*iQ.y, sg=sign(iQ.y), fl=smoothstep(.55,.9,sin(uT*.23+iQ.w)); vec3 p=position*iQ.z; p.y+=abs(p.z)*(.12+sin(uT*9.+iQ.w)*.5*fl); float bk=.32*sg; p.yz=mat2(cos(bk),sin(bk),-sin(bk),cos(bk))*p.yz; vec2 f=vec2(-sin(a),cos(a))*sg; vec3 transformed=iO.xyz+vec3(cos(a)*iO.w,sin(uT*.17+iQ.w)*3.,sin(a)*iO.w)+vec3(f.x*p.x-f.y*p.z,p.y,f.y*p.x+f.x*p.z);`); };
  const mesh = new THREE.Mesh(ig, m); mesh.frustumCulled = false; return mesh;
}
