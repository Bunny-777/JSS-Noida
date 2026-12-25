import * as THREE from 'three';
import { Poser, NB, B, DO, BONES } from './pose.js';
import { Motion, mix } from './motion.js';

// The people themselves: bodies, clothes, hair and textures from public/people (made with MakeHuman, see README), drawn
// as instances. Each visible person owns one row of a texture that holds the matrices of their joints.
// Parts of a body: 0 skin, 1 top, 2 trousers, 3 shoes, 4 hair, 5 worn things, 6 eyes and teeth, 7 dupatta, 8 bag, 9 and up: things in the hand.
export const WHO = ['m0', 'm1', 'm2', 'm3', 'm4', 'sir', 'guard', 'f0', 'f1', 'f2', 'f3', 'maam', 'sm', 'sf'], IX = Object.fromEntries(WHO.map((w, i) => [w, i]));
export const DENIM = new Set(['m0', 'm1', 'm2', 'm4', 'sir', 'guard', 'f0']), KURTI = new Set(['f1', 'f3', 'maam']);
const _v = new THREE.Vector3(), ROWS = 320, HAND = { phone: 9, book: 10, bat: 11, umb: 12, cup: 13, laptop: 14, helmet: 15 };

/** Boxes and tubes for things people hold, already in the rest pose of `c`. */
function things(c) {
  const P = [], N = [], D = [], I = [], C = []; const J = (b) => [c.J[B[b] * 3], c.J[B[b] * 3 + 1], c.J[B[b] * 3 + 2]];
  const add = (g, part, bone, col) => { g = g.index ? g.toNonIndexed() : g; const a = g.attributes, k = P.length / 3; P.push(...a.position.array); N.push(...a.normal.array); for (let i = 0; i < a.position.count; i++) { D.push(part, B[bone]); C.push(...col); I.push(k + i); } };
  const box = (x, y, z, w, h, d, part, bone, col) => add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), part, bone, col), h = J('faR'), z = h[2] - 0.035;
  box(h[0], h[1] - 0.015, z, 0.074, 0.155, 0.009, 9, 'handR', [0.015, 0.016, 0.02]); box(h[0], h[1] - 0.015, z - 0.005, 0.067, 0.145, 0.001, 9, 'handR', [0.3, 0.5, 0.75]);
  box(h[0], h[1] - 0.02, z - 0.006, 0.17, 0.24, 0.018, 10, 'handR', [0.12, 0.25, 0.42]); box(h[0] + 0.004, h[1] - 0.02, z - 0.006, 0.168, 0.232, 0.013, 10, 'handR', [0.85, 0.83, 0.78]);
  { const g = new THREE.CylinderGeometry(0.016, 0.016, 0.3, 8).rotateZ(Math.PI / 2).translate(h[0] - 0.03, h[1] - 0.02, z); add(g, 11, 'handR', [0.05, 0.12, 0.35]); box(h[0] - 0.45, h[1] - 0.02, z, 0.56, 0.036, 0.106, 11, 'handR', [0.62, 0.44, 0.24]); box(h[0] - 0.44, h[1] - 0.04, z, 0.4, 0.022, 0.05, 11, 'handR', [0.58, 0.4, 0.21]); box(h[0] - 0.42, h[1] + 0.0, z, 0.24, 0.004, 0.08, 11, 'handR', [0.7, 0.06, 0.07]); }
  { const y = h[1] - 0.02, g = new THREE.CylinderGeometry(0.008, 0.008, 0.86, 6).rotateZ(Math.PI / 2).translate(h[0] + 0.38, y, z); add(g, 12, 'handR', [0.1, 0.1, 0.11]); const d = new THREE.SphereGeometry(0.62, 16, 5, 0, Math.PI * 2, 0, 0.95).scale(1, 0.62, 1).rotateZ(-Math.PI / 2).translate(h[0] + 0.45, y, z); add(d, 12, 'handR', [0.03, 0.035, 0.05]); }
  add(new THREE.CylinderGeometry(0.026, 0.036, 0.085, 12, 1).rotateZ(Math.PI / 2).translate(h[0] + 0.01, h[1] - 0.03, z - 0.01), 13, 'handR', [0.72, 0.5, 0.3]);
  { const s = J('hips'); box(s[0] + 0.36, s[1] + 0.16, 0, 0.23, 0.014, 0.33, 14, 'hips', [0.33, 0.34, 0.36]); box(s[0] + 0.52, s[1] + 0.27, 0, 0.01, 0.22, 0.33, 14, 'hips', [0.33, 0.34, 0.36]); box(s[0] + 0.514, s[1] + 0.27, 0, 0.002, 0.2, 0.31, 14, 'hips', [0.35, 0.55, 0.8]); }
  { const q = J('lid'), g = new THREE.SphereGeometry(0.152, 18, 12, 0, Math.PI * 2, 0, 2.05).scale(1.08, 1.02, 0.9).translate(q[0] - 0.075, q[1] + 0.045, 0); add(g, 15, 'head', [0.6, 0.04, 0.05]); }
  return { P, N, D, I, C };
}

function geometry(c, f, first) {
  const { d, o } = f, [nv, ni] = new Uint32Array(d, o, 2); let q = o + 8; const pos = new Int16Array(d, q, nv * 4); q += nv * 8; const nor = new Int8Array(d, q, nv * 4); q += nv * 4; const uv = new Uint16Array(d, q, nv * 2); q += nv * 4; const jo = new Uint8Array(d, q, nv * 4); q += nv * 4; const we = new Uint8Array(d, q, nv * 4); q += nv * 4; const ix = new Uint16Array(d.slice(q, q + ni * 2)); f.o = (q + ni * 2 + 3) & ~3;
  const T = c.things, m = T.P.length / 3, n = nv + m, P = new Float32Array(n * 3), N = new Int8Array(n * 4), V = new Uint16Array(n * 2), Jn = new Uint8Array(n * 4), W = new Uint8Array(n * 4), D = new Uint8Array(n * 4);
  for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) P[i * 3 + k] = pos[i * 4 + k] / 32767 * 2.2; N.set(nor.subarray(i * 4, i * 4 + 3), i * 4); D[i * 4] = nor[i * 4 + 3]; } V.set(uv); Jn.set(jo); W.set(we);
  for (let i = 0; i < m; i++) { const k = nv + i; for (let j = 0; j < 3; j++) { P[k * 3 + j] = T.P[i * 3 + j]; N[k * 4 + j] = T.N[i * 3 + j] * 127; D[k * 4 + 1 + j] = Math.sqrt(T.C[i * 3 + j]) * 255; } D[k * 4] = T.D[i * 2]; Jn[k * 4] = T.D[i * 2 + 1]; W[k * 4] = 255; }
  const kur = KURTI.has(c.id) && first, keep = []; for (let i = 0; i < ni; i += 3) { const [a, b, e] = [ix[i], ix[i + 1], ix[i + 2]]; if (kur && D[a * 4] === 2 && P[a * 3 + 1] > 0.62 && P[b * 3 + 1] > 0.62 && P[e * 3 + 1] > 0.62) continue; keep.push(a, b, e); } // trousers under a kurti would show through it
  const I = new Uint16Array(keep.length + m); I.set(keep); for (let i = 0; i < m; i++) I[keep.length + i] = nv + i;
  const g = new THREE.BufferGeometry(), A = (k, a, s, z) => g.setAttribute(k, new THREE.BufferAttribute(a, s, z)); A('position', P, 3); A('normal', N, 4, true); A('uv', V, 2, true); A('aJ', Jn, 4); A('aW', W, 4, true); A('aD', D, 4); g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 2); return g;
}

const SKIN = /* glsl */`
void skin_(inout vec3 p,inout vec3 n){ int y=int(iA.x+.5); vec4 a=vec4(0.),b=vec4(0.),c=vec4(0.);
  for(int i=0;i<4;i++){ float w=aW[i]; if(w<=0.) continue; int x=int(aJ[i]+.5)*3; a+=w*texelFetch(uBones,ivec2(x,y),0); b+=w*texelFetch(uBones,ivec2(x+1,y),0); c+=w*texelFetch(uBones,ivec2(x+2,y),0); }
  vec4 q=vec4(p,1.); p=vec3(dot(a,q),dot(b,q),dot(c,q)); n=vec3(dot(a.xyz,n),dot(b.xyz,n),dot(c.xyz,n));
  float d=aD.x; if((d>7.5&&d<8.5&&mod(iA.y,2.)<.5)||(d>8.5&&mod(floor(iA.y/exp2(d-8.)+.01),2.)<.5)) p=vec3(0.,-50.,0.); }`;

export class Crew {
  constructor() { this.group = new THREE.Group(); this.group.name = 'people'; this.poser = new Poser(); this.data = new Float32Array(NB * 3 * 4 * ROWS); this.tex = new THREE.DataTexture(this.data, NB * 3, ROWS, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true; this.uB = { value: this.tex }; this.n = 0; this.ch = []; this.K = ['iA', 'iS', 'iT', 'iK', 'iB']; }
  patch(m, depth) {
    m.onBeforeCompile = (s) => {
      s.uniforms.uBones = this.uB; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aJ,aW,aD; attribute vec2 iA; attribute vec3 iS,iT,iK,iB; uniform highp sampler2D uBones; ${depth ? '' : 'varying vec3 vC_; flat varying float vP_;'}\n${SKIN}`);
      if (depth) { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position,n_=normal; skin_(transformed,n_);'); return; }
      s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 tp_=position, objectNormal=normal; skin_(tp_,objectNormal); vP_=aD.x; vC_=aD.x<.5?iK:aD.x<1.5?iS:aD.x<2.5?iT:aD.x>8.5?aD.yzw*aD.yzw/65025.:aD.x>7.5?iB:aD.x>6.5?iT:vec3(1.);').replace('#include <begin_vertex>', 'vec3 transformed=tp_;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vC_; flat varying float vP_;')
        .replace('#include <map_fragment>', 'if(vP_<8.5){ vec4 t_=texture2D(map,vMapUv); if(vP_>3.5&&vP_<4.5){ if(t_.a<.38) discard; } diffuseColor.rgb*=t_.rgb; }').replace('#include <color_fragment>', 'diffuseColor.rgb*=vC_; if((vP_>.5&&vP_<2.5)||(vP_>6.5&&vP_<8.5)){ vec2 w_=vMapUv*820.; float k_=1.-smoothstep(.25,.7,fwidth(w_.x)+fwidth(w_.y)); diffuseColor.rgb*=1.+k_*.16*(sin(w_.x*6.283)*sin(w_.y*6.283)); }')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vP_<.5?.56:vP_<2.5?.92:vP_<3.5?.6:vP_<4.5?.5:vP_<5.5?.45:vP_<6.5?.14:vP_<8.5?.8:.4;');
    }; m.customProgramCacheKey = () => 'crew' + (depth ? 1 : 0); return m;
  }
  /** Fetch every body. `low` halves the textures for phones and weak graphics chips. */
  async load(low, tick = () => {}) {
    const base = import.meta.env.BASE_URL + 'people/', get = (u) => fetch(base + u).then((r) => { if (!r.ok) throw new Error(`${u}: ${r.status}`); return r; }), meta = await get('people.json').then((r) => r.json()); let done = 0;
    if (meta.bones.join() !== BONES.join()) throw new Error('people.json does not fit pose.js'); this.dep = this.patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), true);
    new Motion().load(BONES, base).then((m) => { this.poser.motion = m; }).catch((e) => console.warn('No recorded movements', e));
    this.ch = await Promise.all(WHO.map(async (id) => {
      const w = meta.who[id] || meta.who.m3, f = meta.who[id] ? id : 'm3', [bin, img] = await Promise.all([get(f + '.bin').then((r) => r.arrayBuffer()), get(f + '.webp').then((r) => r.blob()).then((b) => createImageBitmap(b, low ? { resizeWidth: 1024, resizeHeight: 1024, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' } : { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))]);
      const c = { id, J: new Float32Array(w.joints.flat()), parent: meta.parent, height: w.height }; c.seat = 0.5 - c.J[1]; c.things = things(c); const t = new THREE.Texture(img); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true;
      const mat = this.patch(new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, envMapIntensity: 0.9 }), false), file = { d: bin, o: 0 }; c.lod = [0, 1, 2].map((l) => this.mesh(geometry(c, file, true), mat, l === 0 ? 10 : 24)); tick(++done / WHO.length); return c;
    })); return this;
  }
  mesh(g, mat, cap) { const m = new THREE.InstancedMesh(g, mat, cap); this.room(m, cap); m.customDepthMaterial = this.dep; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.visible = false; this.group.add(m); return m; }
  room(m, cap) { m.cap = cap; const old = m.instanceMatrix; m.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(cap * 16), 16); m.instanceMatrix.array.set(old.array.subarray(0, Math.min(old.array.length, cap * 16))); for (const [i, k] of this.K.entries()) { const s = i ? 3 : 2, a = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s), b = m.geometry.attributes[k]; if (b) a.array.set(b.array); m.geometry.setAttribute(k, a); } }
  begin() { this.n = 0; for (const c of this.ch) for (const m of c.lod) m.count = 0; }
  /** Draw one person. M: matrix, l: detail level, w: gait, k: what they do. */
  put(p, M, l, w, k, T, dt) {
    if (this.n >= ROWS) return; const c = this.ch[p.t], P = this.poser, a = p.rag ? P.q : P.pose(p, w, k, T), row = this.n++; let m = c.lod[l]; if (p.rag) { a.set(p.rag.q); P.o.fill(0); }
    if (p.rag) (p.pa ||= new Float32Array(a.length)).set(a); else if (p.pk !== k || p.fade) { if (p.pa && l < 2) { (p.pf ||= new Float32Array(a.length)).set(p.pa); p.po = p.oo; p.pt = 0; } p.pk = k; p.fade = 0; } if (l < 2 && !p.rag) { if (p.pt < 1) { p.pt = Math.min(1, p.pt + dt / 0.4); const e = p.pt * p.pt * (3 - 2 * p.pt); mix(a, p.pf, 1 - e); if (p.po) { P.o[0] += (p.po[0] - P.o[0]) * (1 - e); P.o[2] += (p.po[1] - P.o[2]) * (1 - e); } } p.oo = [P.o[0], P.o[2]]; (p.pa ||= new Float32Array(a.length)).set(a); }
    P.solve(c, k, w > 1 ? 0.05 * (w - 1) * Math.abs(Math.sin(p.ph + 0.6)) + (p.up || 0) : p.up || 0, this.data, row * NB * 12, p.rag ? _v.copy(p.rag.root).sub(p.rag.base).divideScalar(p.hs) : null); if (m.count >= m.cap) this.room(m, m.cap * 2);
    const i = m.count++, g = m.geometry.attributes; m.instanceMatrix.array.set(M.elements, i * 16); g.iA.array[i * 2] = row; g.iA.array[i * 2 + 1] = (p.bag ? 1 : 0) | (k === DO.phone || k === DO.call ? 2 : 0) | (k === DO.book ? 4 : 0) | (k === DO.bat ? 8 : 0) | (p.umb ? 16 : 0) | (k === DO.eat ? 32 : 0) | (k === DO.laptop ? 64 : 0) | (p.helmet ? 128 : 0);
    g.iS.array.set(p.S1, i * 3); g.iT.array.set(p.T1, i * 3); g.iK.array.set(p.K1, i * 3); g.iB.array.set(p.B1, i * 3);
  }
  end() { this.tex.needsUpdate = this.n > 0; for (const c of this.ch) for (const m of c.lod) { m.visible = m.count > 0; if (m.visible) { m.instanceMatrix.needsUpdate = true; for (const k of this.K) m.geometry.attributes[k].needsUpdate = true; } } }
  /** Where a joint of someone drawn this frame is, in their own space. */
  joint(b) { const G = this.poser.G, i = B[b] * 12; return [G[i + 3], G[i + 7], G[i + 11]]; }
}
