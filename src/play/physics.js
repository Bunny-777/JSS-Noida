import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { LIB_STAIR as LS } from '../world/buildings/ab3.js';

const _v = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _b = new THREE.Box3(), _seg = new THREE.Line3(), _ray = new THREE.Ray();
export const INSIDE_Y = -40; // interiors live well below the campus

/** Merged static collision geometry with a BVH; the open ground is an analytic plane. */
export class Collision {
  constructor() { this.p = []; this.i = []; this.n = 0; }
  add(b, m) { // Builder-like {cp, ci}, optional Matrix4
    if (b.ri?.length) (this.rails ||= new Collision()).add({ cp: b.rp, ci: b.ri }, m);
    const s = this.n; for (let k = 0; k < b.cp.length; k += 3) { if (m) { _v.set(b.cp[k], b.cp[k + 1], b.cp[k + 2]).applyMatrix4(m); this.p.push(_v.x, _v.y, _v.z); } else this.p.push(b.cp[k], b.cp[k + 1], b.cp[k + 2]); } for (const i of b.ci) this.i.push(s + i); this.n += b.cp.length / 3; return this;
  }
  /** Tree trunks and other upright posts as slim boxes. */
  post(x, z, r, y0, y1) { const s = this.n, P = this.p; for (const y of [y0, y1]) for (const [a, c] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) P.push(x + a * r, y, z + c * r); for (let k = 0; k < 4; k++) { const q = (k + 1) % 4; this.i.push(s + k, s + q, s + 4 + q, s + k, s + 4 + q, s + 4 + k); } this.i.push(s + 4, s + 5, s + 6, s + 4, s + 6, s + 7); this.n += 8; }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.i), 1)); this.tris = this.i.length / 3; this.geo = g; this.bvh = new MeshBVH(g, { maxLeafTris: 8 }); this.p = this.i = null; this.rails?.build(); return this; }
  floor(x, y, z) { if (y < -20) return INSIDE_Y; if (y > 3 && this.solids) { const d = this.solids.deck(x, -z, y); if (d) return d.y; } return x > LS.x0 - 0.1 && x < LS.x1 && -z > LS.y0 && -z < LS.y1 ? -LS.depth : 0; }
  /** Push a vertical capsule (feet at p) out of the world. Returns {ground, wall: depth of the deepest sideways contact}. */
  capsule(p, r, h, out) {
    _seg.start.set(p.x, p.y + r, p.z); _seg.end.set(p.x, p.y + h - r, p.z); _b.makeEmpty().expandByPoint(_seg.start).expandByPoint(_seg.end); _b.min.addScalar(-r); _b.max.addScalar(r); const sx = _seg.start.x, sy = _seg.start.y, sz = _seg.start.z; out.ny = 0; out.wall = 0;
    this.bvh.shapecast({ intersectsBounds: (box) => box.intersectsBox(_b), intersectsTriangle: (t) => { const d = t.closestPointToSegment(_seg, _v, _c); if (d < r) { _d.copy(_c).sub(_v); if (d > 1e-6) _d.divideScalar(d); else t.getNormal(_d); const k = r - d; if (_d.y > 0.48) { const lift = k / Math.max(0.6, _d.y); _d.set(0, 1, 0); _seg.start.y += lift; _seg.end.y += lift; } else { _seg.start.addScaledVector(_d, k); _seg.end.addScaledVector(_d, k); } if (_d.y > out.ny) out.ny = _d.y; if (_d.y < 0.3 && _d.y > -0.5) out.wall = Math.max(out.wall, k); } } });
    out.dx = _seg.start.x - sx; out.dy = _seg.start.y - sy; out.dz = _seg.start.z - sz; p.x += out.dx; p.y += out.dy; p.z += out.dz; const f = this.floor(p.x, p.y, p.z); out.ground = out.ny > 0.5; if (p.y <= f) { p.y = f; out.ground = true; } return out;
  }
  /** Distance to the first surface along a ray, or Infinity. */
  ray(o, d, far = 100) { return this.hit(o, d, far)?.distance ?? Infinity; }
  hit(o, d, far = 100) { _ray.origin.copy(o); _ray.direction.copy(d); return this.bvh.raycastFirst(_ray, THREE.DoubleSide, 0, far); }
  /** Highest walkable surface under (x, z), searched downwards from y. */
  height(x, z, y = 2.2) { const d = this.ray(_v.set(x, y, z).clone(), new THREE.Vector3(0, -1, 0), y + 4), f = this.floor(x, y, z); return d === Infinity ? f : Math.max(f, y - d); }
}
