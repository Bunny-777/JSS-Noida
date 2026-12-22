import * as THREE from 'three';
import { TAU, clamp } from '../engine/util.js';

/** Warm pools of light under distant street lamps; the nearest lamps light the scene for real. */
export function lightPools(lamps) {
  const n = lamps.length, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); q.rotateX(-Math.PI / 2); g.index = q.index; g.attributes = { ...q.attributes }; const O = new Float32Array(n * 4); lamps.forEach(([x, y, z, s], i) => O.set([x, z, y > 5 ? 10 : 6, s], i * 4)); g.setAttribute('iO', new THREE.InstancedBufferAttribute(O, 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 }, uR: { value: 40 }, uE: { value: new THREE.Vector3() } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -20, toneMapped: false,
    vertexShader: 'attribute vec4 iO; uniform vec3 uE; uniform float uR; varying vec2 vP; varying float vK; void main(){ vP=position.xz; vec3 w=vec3(iO.x+position.x*iO.z,.16,iO.y+position.z*iO.z); float d=distance(uE.xz,iO.xy); vK=iO.w*smoothstep(uR*.72,uR,d)*exp(-d*.0028); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
    fragmentShader: 'uniform float uK; varying vec2 vP; varying float vK; void main(){ float r=length(vP); if(r>1.) discard; float a=pow(1.-r*r,2.); gl_FragColor=vec4(vec3(1.,.72,.42)*a*vK*uK*.2,0.); }' });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.visible = false; mesh.name = 'pools'; mesh.userData.noCast = true; return mesh;
}

function ballTexture(kind) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); if (kind === 'basket') { g.fillStyle = '#c8682c'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#2a1a12'; g.lineWidth = 3; for (const x of [0, 64, 128, 192, 256]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 128); g.stroke(); } g.beginPath(); g.moveTo(0, 64); g.lineTo(256, 64); g.stroke(); }
  else { g.fillStyle = '#f6f5f0'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#1b1c1f'; for (let r = 0; r < 4; r++) for (let i = 0; i < [3, 5, 5, 3][r]; i++) { const m = [3, 5, 5, 3][r], x = (i + (r & 1) * 0.5) / m * 256, y = [14, 48, 82, 116][r], w = r === 0 || r === 3 ? 20 : 12; g.beginPath(); for (let k = 0; k < 5; k++) g.lineTo(x + Math.sin(k / 5 * TAU) * w, y - Math.cos(k / 5 * TAU) * 10); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const _o = {}, _q = new THREE.Quaternion(), _a = new THREE.Vector3();
/** A ball that can be kicked about: gravity, bounce, rolling friction and the campus colliders. */
export class Ball {
  constructor(kind, e, n, col) { this.R = kind === 'basket' ? 0.122 : 0.112; this.home = [e, n]; this.col = col; this.p = new THREE.Vector3(e, this.R + 0.12, -n); this.v = new THREE.Vector3(); this.mesh = new THREE.Mesh(new THREE.SphereGeometry(this.R, 24, 16), new THREE.MeshStandardMaterial({ map: ballTexture(kind), roughness: 0.55 })); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.position.copy(this.p); this.bounce = kind === 'basket' ? 0.74 : 0.56; }
  update(dt, pl, on) {
    const p = this.p, v = this.v; if (pl) { const dx = p.x - pl.p.x, dz = p.z - pl.p.z, d = Math.hypot(dx, dz); if (d < 0.46 && Math.abs(p.y - pl.p.y) < 0.9 && performance.now() - (this.t || 0) > 260) { const s = Math.hypot(pl.v.x, pl.v.z), k = 1.5 + s * 1.75, nx = s > 0.4 ? pl.v.x / s * 0.8 + dx / d * 0.2 : dx / (d || 1), nz = s > 0.4 ? pl.v.z / s * 0.8 + dz / d * 0.2 : dz / (d || 1); v.set(nx * k, 1 + s * 0.42, nz * k); this.t = performance.now(); on?.(s); } }
    if (v.lengthSq() < 0.002 && this.rest) return; this.rest = false; const N = Math.max(1, Math.ceil(v.length() * dt / 0.09)), h = dt / N; for (let i = 0; i < N; i++) { v.y -= 9.8 * h; p.addScaledVector(v, h); const fl = 0.03, feet = _a.set(p.x, p.y - this.R, p.z); this.col.capsule(feet, this.R, this.R * 2, _o); if (Math.hypot(_o.dx, _o.dz) > 1e-4) { const l = Math.hypot(_o.dx, _o.dz), nx = _o.dx / l, nz = _o.dz / l, vn = v.x * nx + v.z * nz; if (vn < 0) { v.x -= nx * vn * 1.6; v.z -= nz * vn * 1.6; } p.x = feet.x; p.z = feet.z; } const g = Math.max(fl, _o.ny > 0.5 ? feet.y : fl); if (p.y - this.R < g) { p.y = g + this.R; if (v.y < -0.9) v.y *= -this.bounce; else { v.y = 0; if (v.lengthSq() < 0.02) { v.set(0, 0, 0); this.rest = true; } } const f = Math.exp(-0.95 * h); v.x *= f; v.z *= f; } }
    const s = Math.hypot(v.x, v.z); if (s > 0.01) { this.mesh.quaternion.premultiply(_q.setFromAxisAngle(_a.set(v.z / s, 0, -v.x / s), s * dt / this.R)); } if (Math.abs(p.x - this.home[0]) > 90 || Math.abs(p.z + this.home[1]) > 90) { p.set(this.home[0], 0.6, -this.home[1]); v.set(0, 0, 0); } this.mesh.position.copy(p);
  }
}

/** Golden chevrons that lead to the chosen place. */
export class Trail {
  constructor() { const s = new THREE.Shape(); s.moveTo(0.5, 0); s.lineTo(-0.1, 0.5); s.lineTo(-0.4, 0.5); s.lineTo(0.18, 0); s.lineTo(-0.4, -0.5); s.lineTo(-0.1, -0.5); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); this.max = 60; this.mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 1.02, 0.05), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -30, toneMapped: false }); this.mesh = new THREE.InstancedMesh(g, this.mat, this.max); this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 3), 3); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 6; this.path = null; this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.up = new THREE.Vector3(0, 1, 0); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); }
  set(path) { this.path = path; this.i = 0; this.mesh.visible = !!path; } // path: [[e, n], ...] at even 1.5 m steps
  update(e, n, t, exposure) {
    const P = this.path; if (!P) return Infinity; let b = this.i, bd = 1e9; for (let i = Math.max(0, this.i - 12); i < Math.min(P.length, this.i + 40); i++) { const d = Math.hypot(P[i][0] - e, P[i][1] - n); if (d < bd) { bd = d; b = i; } } this.i = b; this.off = bd; let c = 0; const A = this.mesh.instanceColor.array, k = 0.8 / exposure;
    for (let i = b + 2; i < P.length - 1 && c < this.max; i++) { const p = P[i], q = P[i + 1], a = Math.atan2(q[1] - p[1], q[0] - p[0]), f = clamp((i - b - 1) / 2, 0, 1) * clamp((b + this.max - i) / 16, 0, 1), w = 0.55 + 0.45 * Math.pow(0.5 + 0.5 * Math.sin(i * 0.55 - t * 5), 3); this.m.compose(this.v.set(p[0], (p[2] || 0) + 0.05, -p[1]), this.q.setFromAxisAngle(this.up, a), this.s.setScalar(f)); this.m.toArray(this.mesh.instanceMatrix.array, c * 16); A[c * 3] = A[c * 3 + 1] = A[c * 3 + 2] = w * k; c++; }
    this.mesh.count = c; this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true; return (P.length - b) * 1.5;
  }
}
