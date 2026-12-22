import * as THREE from 'three';
import { Builder } from '../engine/geo.js';

const _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _y = new THREE.Vector3(0, 1, 0), _sp = new THREE.Sphere();
/** Matrix for map position (e, n), height h, heading in degrees anticlockwise from east. */
export const place = (e, n, h = 0, deg = 0, s = 1, sy = s) => new THREE.Matrix4().compose(_p.set(e, h, -n), _q.setFromAxisAngle(_y, deg * Math.PI / 180), _s.set(s, sy, s));

/**
 * One repeated object: geometry per material, drawn as InstancedMeshes whose instance list is
 * refilled with only what is near and roughly in view.
 */
export class InstSet {
  constructor(name, M, geos, list, o = {}) {
    this.list = list; this.range = o.range || 160; this.near = o.near || 0; this.r = o.radius || 2; this.group = new THREE.Group(); this.group.name = name; this.meshes = [];
    this.pos = list.map((l) => new THREE.Vector3().setFromMatrixPosition(l.m || l));
    for (const { geo, mat } of geos) {
      const m = new THREE.InstancedMesh(geo, mat, list.length || 1); m.frustumCulled = false; m.castShadow = o.cast !== false && !mat.userData.noCast; m.receiveShadow = true; m.count = 0; m.name = name;
      if (list.some((l) => l.c) && (!o.tint || o.tint.includes(mat))) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, list.length) * 3).fill(1), 3); }
      this.meshes.push(m); this.group.add(m);
    }
  }
  update(eye, frustum, k = 1, dir) {
    if (dir) { const L = this.last || (this.last = { p: new THREE.Vector3(1e9, 0, 0), d: new THREE.Vector3(), k: 0 }); if (L.k === k && eye.distanceToSquared(L.p) < 0.8 && dir.dot(L.d) > 0.9993) return this.n; L.p.copy(eye); L.d.copy(dir); L.k = k; }
    let n = 0; const R = this.range * k, R2 = R * R, N2 = (this.near * k) ** 2;
    for (let i = 0; i < this.list.length; i++) {
      const p = this.pos[i], d = (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2 + (p.y - eye.y) ** 2 * 0.25; if (d > R2 || d < N2) continue;
      _sp.center.set(p.x, p.y + this.r * 0.5, p.z); _sp.radius = this.r + (d < 3600 ? 14 : 3); if (!frustum.intersectsSphere(_sp)) continue;
      const l = this.list[i], e = (l.m || l).elements; for (const m of this.meshes) { m.instanceMatrix.array.set(e, n * 16); if (m.instanceColor && l.c) m.instanceColor.array.set(l.c, n * 3); } n++;
    }
    for (const m of this.meshes) { m.count = n; m.visible = n > 0; if (n) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
    return (this.n = n);
  }
}
/** Build a small model once and return its geometries for instancing. */
export function model(name, M, fn) { const b = new Builder(name); fn(b); const g = b.build(M), out = g.children.map((m) => ({ geo: m.geometry, mat: m.material })); out.builder = b; return out; }
