import * as THREE from 'three';

/** Used on many copies at once (scooters, benches, lamps) as well as on ordinary meshes. */
const COPIES = ['car', 'cloth', 'concrete', 'dark', 'lamp', 'marble', 'matte', 'metal', 'paint', 'plaster', 'stone', 'wood'], UNUSED = ['glass', 'glassLit'];

/**
 * On a first visit the browser needs several seconds to compile the drawing programs. It does so in the background,
 * so asking for each one as soon as its material exists hides most of that time behind the building of the campus.
 * Nothing depends on it: a program that was not asked for here is simply compiled later.
 */
export class Warm {
  constructor(renderer, scene, camera, samples) {
    this.r = renderer; this.scene = scene; this.camera = camera; this.env = null; this.rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples });
    this.g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) this.g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * 3), n));
  }
  /** Compile what `o` needs, as part of `scene`, for drawing into the HDR target. */
  add(o, scene = this.scene) {
    const r = this.r, old = r.getRenderTarget(), env = this.scene.environment;
    try { r.setRenderTarget(this.rt); if (!env) this.scene.environment = this.env; r.compile(o, this.camera, scene); } catch { /* later, then */ } finally { this.scene.environment = env; r.setRenderTarget(old); }
  }
  /** Sky dome and the light it casts. The filters are private to three.js, hence the careful look inside. */
  sky(s) {
    this.add(s.envScene, s.envScene);
    try {
      const p = s.pmrem, gen = p._cubeMapGenerator, found = new Set(); p._setSize(256); p._getSourceTarget(true); const t = p._allocateTarget(); this.env = t.texture;
      p._cubeMapGenerator = { render: (_, l, m) => found.add(m) }; try { p._applyPMREM(t); p._blur(t, 0.05); } finally { p._cubeMapGenerator = gen; }
      for (const m of found) { const o = new THREE.Mesh(this.g, m); this.add(o, o); }
    } catch { /* later, then */ }
    this.add(s.dome);
  }
  materials(M) {
    const o = new THREE.Group(); for (const [k, m] of Object.entries(M)) if (m.isMaterial && !UNUSED.includes(k)) o.add(new THREE.Mesh(this.g, m));
    for (const k of COPIES) o.add(new THREE.InstancedMesh(this.g, M[k], 1)); const c = new THREE.InstancedMesh(this.g, M.car, 1); c.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3); o.add(c);
    this.add(o);
  }
}
