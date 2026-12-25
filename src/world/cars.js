import * as THREE from 'three';
import { Plates, seat } from './plates.js';

// Real vehicles (Sketchfab models, see README; made ready by scripts/cars/real.py) and a scooty of our own. Every
// vehicle is one instance; aD.x tells what a point belongs to: 4 paint, 5 plastic, 6 glass, 7 chrome, 8 lamp, 0 textured.
export const KINDS = ['swift', 'city', 'punch', 'thar', 'scorpio', 'fortuner'], ALL = [...KINDS, 'auto', 'bullet', 'scooty'];
export const NAMES = { swift: 'Drive the Swift', city: 'Drive the Honda City', punch: 'Drive the Punch', thar: 'Drive the Thar', scorpio: 'Drive the Scorpio', fortuner: 'Drive the Fortuner', auto: 'Drive the auto', bullet: 'Ride the Bullet', scooty: 'Ride the scooty' };
export const PAINTS = { swift: ['#b3151d', '#e9ecee', '#1c4fa0', '#8d9296', '#c8501e'], city: ['#e9ecee', '#8b9095', '#2a2c30', '#6a1420', '#bfc4c8'], punch: ['#c8451c', '#e9ecee', '#27384f', '#8d9296', '#3f7f8c'], thar: ['#8e1a1c', '#16171a', '#3d4a3c', '#c9a227', '#e6e3da'], scorpio: ['#16171a', '#e9ecee', '#5b6066', '#6a1a1c', '#23304a'], fortuner: ['#e9ecee', '#16171a', '#8a8d90', '#4a3a2e', '#cfd3d6'], auto: ['#ffffff'], bullet: ['#101113', '#101113', '#5a1216', '#2f3b2c', '#23304a'], scooty: ['#b3151d', '#e9ecee', '#1f5fa8', '#d98a1e', '#2a2c30', '#2e8c86', '#c95a7a'] };
const lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, _m = new THREE.Matrix4(), _w = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _o = new THREE.Vector3(1, 1, 1), _s = new THREE.Vector3(), _sp = new THREE.Sphere();

function read(d) { // three detail levels, one after the other
  const out = []; let o = 0; for (let l = 0; l < 3; l++) {
    const [nv, ni] = new Uint32Array(d, o, 2); o += 8; const g = new THREE.BufferGeometry(), A = (k, T, s, z) => { const a = new T(d, o, nv * s); o += a.byteLength; g.setAttribute(k, new THREE.BufferAttribute(a, s, z)); }; A('position', Float32Array, 3); A('normal', Int8Array, 4, true); A('uv', Uint16Array, 2, true); A('aD', Uint8Array, 4);
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(d, o, ni), 1)); o = (o + ni * 2 + 3) & ~3; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 3); out.push(g);
  } return out;
}

const HEAD = 'varying vec4 vD_; varying vec3 vI_;', FRAG = /* glsl */`
  vec4 t_=vec4(1.); float k_=vD_.x; if(k_<3.5){ t_=texture2D(map,vMapUv); if(t_.a<.12) discard; k_=t_.a>.9?0.:t_.a>.71?1.:t_.a>.51?2.:t_.a>.31?3.:4.; t_.rgb*=k_<.5?vI_:vec3(1.); } else { k_=floor(k_-3.5); t_.rgb=vD_.yzw*vD_.yzw; if(k_<.5) t_.rgb*=vI_; } diffuseColor.rgb*=t_.rgb;`;

export class Cars {
  constructor() { this.group = new THREE.Group(); this.group.name = 'cars'; this.list = []; this.bays = []; this.k = 1; this.lamp = { value: 0 }; }
  mat(map, nrm) {
    const m = new THREE.MeshPhysicalMaterial({ map, normalMap: nrm, normalScale: new THREE.Vector2(1.2, 1.2), clearcoat: map ? 1 : 0.6, clearcoatRoughness: 0.05, envMapIntensity: 1, metalness: 0, roughness: 0.4 });
    if (!map) m.defines = { ...m.defines, USE_UV: '' };
    m.onBeforeCompile = (s) => {
      s.uniforms.uTail = this.lamp; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aD; attribute vec3 iC; ${HEAD}`).replace('#include <begin_vertex>', 'vec3 transformed=position; vD_=vec4(aD.x,aD.yzw/255.); vI_=iC;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD} uniform float uTail;`).replace('#include <map_fragment>', map ? FRAG : FRAG.replace(/if\(k_<3\.5\)\{.*?\} else /, '')).replace('#include <color_fragment>', '')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=k_<.5?.34:k_<1.5?.62:k_<2.5?.05:k_<3.5?.16:.12;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=k_<.5?.25:k_>2.5&&k_<3.5?.95:0.;')
        .replace('#include <emissivemap_fragment>', 'if(k_>3.5) totalEmissiveRadiance+=diffuseColor.rgb*(.06+uTail);').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat=k_<.5||k_>1.5?1.:0.;\n#endif');
    }; m.customProgramCacheKey = () => 'car' + (map ? 1 : 0); return m;
  }
  async load(low) {
    const base = import.meta.env.BASE_URL + 'cars/', get = (u) => fetch(base + u).then((r) => { if (!r.ok) throw new Error(`${u}: ${r.status}`); return r; }), bin = (u) => get(u + '.bin').then((r) => r.arrayBuffer()).then(read), pic = (u, srgb) => get(u + '.webp').then((r) => r.blob()).then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(low ? { resizeWidth: 1024, resizeHeight: 1024 } : {}) })).then((i) => { const t = new THREE.Texture(i); t.flipY = false; t.anisotropy = low ? 4 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; });
    this.info = await get('cars.json').then((r) => r.json()); this.plain = this.mat(null); this.sets = {}; const mk = (g, m) => g.map((q) => this.mesh(q, m, 16)), wheels = [...new Set(ALL.map((k) => this.info[k].wheel).filter(Boolean))];
    await Promise.all([...ALL.map(async (k) => { const [g, a] = await Promise.all([bin(k), this.info[k].map ? pic(k, 1) : null]), m = a ? this.mat(a) : this.plain; if (a) m.side = THREE.DoubleSide; this.sets[k] = mk(g, m); }), ...wheels.map(async (k) => { this.sets[k] = mk(await bin(k), this.plain); })]);
    this.plates = new Plates(); this.group.add(this.plates.mesh); for (const k of ALL) { const I = this.info[k], [f, r] = I.py, g = this.sets[k][0].geometry, w = I.two ? 0.09 : 0.24; I.plate = [f ? seat(g, f, true, w) : null, f, r ? seat(g, r, false, w) : null, r, I.two ? 0.42 : I.map ? 0.75 : 1]; } return this;
  }
  mesh(g, mat, cap) { const m = new THREE.InstancedMesh(g, mat, cap); g.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.visible = false; m.userData.cap = cap; this.group.add(m); return m; }
  push(m, M, c) {
    if (m.count >= m.userData.cap) { const n = m.userData.cap *= 2, a = m.instanceMatrix.array, b = m.geometry.attributes.iC.array; m.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16); m.instanceMatrix.array.set(a); const C = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); C.array.set(b); m.geometry.setAttribute('iC', C); }
    m.instanceMatrix.array.set(M.elements, m.count * 16); m.geometry.attributes.iC.array.set(c, m.count * 3); m.count++;
  }
  /** o: { k: kind, e, n, deg, col? }. Extra fields while driving: h, tilt, lean, steer, roll. */
  add(o) { const v = Object.assign({ h: 0, tilt: 0, lean: 0, steer: 0, roll: o.e * 3 }, o); v.yaw = (o.deg || 0) * Math.PI / 180; v.c = lin(o.col || PAINTS[o.k][Math.floor(Math.abs(o.e * 7.3 + o.n * 3.1)) % PAINTS[o.k].length]); v.no = (this.list.length * 5 + 1) % 32; this.list.push(v); return v; }
  /** Stand every car on the ground once collision data exists. */
  settle(col) { for (const v of this.list) v.h = Math.min(0.5, col.height(v.e, -v.n, 1.4)); }
  /** The vehicle that covers (e, n), grown by r on every side. */
  at(e, n, r = 0, not) { for (const v of this.list) { if (v === not) continue; const dx = e - v.e, dy = n - v.n; if (dx * dx + dy * dy > 16 + r * 8) continue; const I = this.info[v.k], c = Math.cos(v.yaw), s = Math.sin(v.yaw); if (Math.abs(dx * c + dy * s) < I.L / 2 + r && Math.abs(dy * c - dx * s) < I.W / 2 + r) return v; } return null; }
  /** Push somebody with radius r out of every vehicle. p: three.js position. */
  keepOut(p, r) { for (const v of this.list) { const dx = p.x - v.e, dy = -p.z - v.n; if (dx * dx + dy * dy > 16) continue; const I = this.info[v.k]; if (p.y > v.h + I.H * 0.8) continue; const c = Math.cos(v.yaw), s = Math.sin(v.yaw), x = dx * c + dy * s, y = dy * c - dx * s, a = I.L / 2 + r - Math.abs(x), b = I.W / 2 + r - Math.abs(y); if (a <= 0 || b <= 0) continue; const X = a < b ? x + Math.sign(x || 1) * a : x, Y = a < b ? y : y + Math.sign(y || 1) * b; p.x = v.e + X * c - Y * s; p.z = -(v.n + X * s + Y * c); } }
  /** Nearest vehicle one could get into, within `r` of its side. */
  near(p, r = 1) { let b = null, bd = r; for (const v of this.list) { if (v.busy) continue; const dx = p.x - v.e, dy = -p.z - v.n; if (dx * dx + dy * dy > 20) continue; const I = this.info[v.k], c = Math.cos(v.yaw), s = Math.sin(v.yaw), d = Math.hypot(Math.max(0, Math.abs(dx * c + dy * s) - I.L / 2), Math.max(0, Math.abs(dy * c - dx * s) - I.W / 2)); if (d < bd) { bd = d; b = v; } } return b; }
  update(eye, fr) {
    for (const k in this.sets) for (const m of this.sets[k]) m.count = 0; this.plates.begin(); const R = 300 * this.k;
    for (const v of this.list) {
      const I = this.info[v.k], D = Math.hypot(v.e - eye.x, v.n + eye.z), two = I.two; if (D > (two ? R * 0.5 : R)) continue; _sp.center.set(v.e, v.h + 0.8, -v.n); _sp.radius = 2.8 + (D < 60 ? 12 : 2); if (!fr.intersectsSphere(_sp)) continue;
      const l = D < (two ? 7 : 14) * this.k ? 0 : D < (two ? 24 : 48) * this.k ? 1 : 2; _m.compose(_p.set(v.e, v.h, -v.n), _q.setFromEuler(_e.set(v.lean, v.yaw, v.tilt, 'YXZ')), _o); this.push(this.sets[v.k][l], _m, v.c); if (D < 70) this.plates.put(_m, I.plate, v.no); if (v.hide || !I.wheel) continue;
      const W = this.sets[I.wheel][D < 6 ? l : Math.min(2, l + 1)], r = I.r, q = I.ws || 1; for (let i = 0; i < 2; i++) for (const s of two ? [1] : [1, -1]) { // the wheel model faces +z; the far side is turned round
        _w.compose(_p.set(I.ax[i], r, s * I.tz), _q.setFromEuler(_e.set(0, (i ? 0 : v.steer) + (s < 0 ? Math.PI : 0), s < 0 ? v.roll : -v.roll, 'YXZ')), v.k === 'scooty' ? _s.set(r, r, I.tw / 0.6) : _s.set(q, q, q)); _w.premultiply(_m); this.push(W, _w, v.c); }
    }
    this.plates.end(); for (const k in this.sets) for (const m of this.sets[k]) { m.visible = m.count > 0; if (m.visible) { m.instanceMatrix.needsUpdate = true; m.geometry.attributes.iC.needsUpdate = true; } }
  }
}
