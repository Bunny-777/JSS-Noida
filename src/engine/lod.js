import * as THREE from 'three';

const STEP = [1.6, 0.9, 0.55, 0.34, 0.21, 0.13, 0.08, 0.05, 0.03]; // triangle size in metres at each cut
/** Orders triangles from large to small, so a short draw range is the same object without its sub-pixel detail. */
export function sortBySize(geo) {
  const P = geo.attributes.position.array, I = geo.index.array, n = I.length / 3, B = STEP.map(() => []).concat([[]]);
  for (let t = 0; t < n; t++) {
    const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const s = Math.sqrt(Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx)); let k = 0; while (k < STEP.length && s < STEP[k]) k++; B[k].push(t);
  }
  const O = new I.constructor(I.length), cut = []; let i = 0; for (const L of B) { for (const t of L) { O[i++] = I[t * 3]; O[i++] = I[t * 3 + 1]; O[i++] = I[t * 3 + 2]; } cut.push(i); }
  geo.setIndex(new THREE.BufferAttribute(O, 1)); geo.userData.cut = cut; return geo;
}
/** Draw only triangles at least `size` metres across. */
export function cutTo(geo, size) { const c = geo.userData.cut; let k = 0; while (k < STEP.length && STEP[k] > size) k++; geo.setDrawRange(0, c[k]); }

const MAT = [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })];
/** One position-only stand-in per building for the shadow maps. It lives on layer 1, which only the sun's cameras see. */
export function casters(group) {
  group.updateMatrixWorld(true); const out = [];
  for (const side of [0, 1]) {
    const L = group.children.filter((m) => m.castShadow && !m.material.alphaTest && (m.material.side === THREE.DoubleSide ? 1 : 0) === side); if (!L.length) continue; let nv = 0, ni = 0; for (const m of L) { nv += m.geometry.attributes.position.count; ni += m.geometry.index.count; }
    const P = new Float32Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, i = 0; for (const m of L) { P.set(m.geometry.attributes.position.array, v * 3); const x = m.geometry.index.array; for (let j = 0; j < x.length; j++) I[i++] = x[j] + v; v += m.geometry.attributes.position.count; m.castShadow = false; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); sortBySize(g);
    const m = new THREE.Mesh(g, MAT[side]); m.name = group.name + ':shadow'; m.castShadow = true; m.layers.set(1); m.matrixAutoUpdate = false; m.onBeforeShadow = (r, o, c, cam, geo) => cutTo(geo, (cam.right - cam.left) / m.userData.px); m.userData.px = 2048; out.push(m);
  }
  return out;
}

/** Trims far buildings to the detail the screen can show. */
export class Detail {
  constructor(groups) { this.m = []; for (const g of groups) for (const m of g.children) if (m.geometry?.index && m.geometry.index.count > 900 && !m.layers.isEnabled(1)) { sortBySize(m.geometry); this.m.push(m); } }
  update(cam, height) { const k = 2 * Math.tan(cam.fov * Math.PI / 360) / height * 0.8, p = cam.position; for (const m of this.m) { const s = m.geometry.boundingSphere; cutTo(m.geometry, Math.max(0, p.distanceTo(s.center) - s.radius) * k); } }
}
