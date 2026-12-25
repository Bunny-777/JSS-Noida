import * as THREE from 'three';

// Number plates the way one sees them around Noida, with the owner's community written on many of them. The letter pairs
// contain I or O, which the transport office never gives out, so none of these can be the number of a real car.
const WORDS = [['जाट', 'JAT'], ['गुर्जर', 'GUJJAR'], ['ब्राह्मण', 'BRAHMAN'], ['JAT', 'JAT'], ['GUJJAR', 'GUJJAR'], ['BRAHMAN', 'BRAHMAN'], ['जाट', 'JAT BOY'], ['', '']];
const PAIRS = ['JO', 'GO', 'BO', 'IO', 'OI', 'JI', 'IG', 'OB'], NUMS = ['0007', '7070', '0001', '9099', '1100', '5911', '0786', '4141', '8055', '2323', '0009', '3600'];
const COLS = 4, ROWS = 8, W = 512, H = 128, _m = new THREE.Matrix4(), _l = new THREE.Matrix4();

function draw() {
  const c = document.createElement('canvas'); c.width = COLS * W; c.height = ROWS * H; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < COLS * ROWS; i++) {
    const x = (i % COLS) * W, y = Math.floor(i / COLS) * H, [word] = WORDS[i % 8], num = `UP 16 ${PAIRS[(i * 5 + 3) % 8]} ${NUMS[(i * 7 + 2) % 12]}`, yellow = i % 16 === 15; g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.translate(x, y); g.fillStyle = yellow ? '#f2c21a' : '#f4f4f0'; g.fillRect(0, 0, W, H); g.strokeStyle = '#1b1b1c'; g.lineWidth = 5; g.beginPath(); g.roundRect(6, 6, W - 12, H - 12, 10); g.stroke();
    if (word) { const big = i % 3 === 0; g.fillStyle = ['#b3121a', '#131416', '#c2410c'][(i >> 3) % 3]; g.font = `700 ${big ? 86 : 66}px Mukta`; g.fillText(word, W / 2, big ? 48 : 38); g.fillStyle = '#131416'; g.font = `700 ${big ? 46 : 66}px Mukta`; g.fillText(num, W / 2, big ? 101 : 91); }
    else { g.fillStyle = '#1d3f94'; g.font = '700 22px Mukta'; g.fillText('IND', 38, 92); g.fillStyle = '#131416'; g.font = '700 78px Mukta'; g.fillText(num, W / 2 + 22, 68); }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Where a plate fits on a body: just in front of the outermost point of a strip at height y. */
export function seat(g, y, front, half = 0.24, tall = 0.05) {
  const P = g.attributes.position, I = g.index, s = front ? 1 : -1, v = [0, 0, 0].map(() => new THREE.Vector3()); let b = -9;
  for (let i = 0; i < I.count; i += 3) { let lo = 9, hi = -9, zl = 9, zh = -9; for (let k = 0; k < 3; k++) { v[k].fromBufferAttribute(P, I.getX(i + k)); lo = Math.min(lo, v[k].y); hi = Math.max(hi, v[k].y); zl = Math.min(zl, v[k].z); zh = Math.max(zh, v[k].z); } if (hi < y - tall || lo > y + tall || zh < -half || zl > half) continue; for (let a = 0; a <= 4; a++) for (let c = 0; c <= 4 - a; c++) { const q = a / 4, r = c / 4, o = 1 - q - r, py = v[0].y * q + v[1].y * r + v[2].y * o, pz = v[0].z * q + v[1].z * r + v[2].z * o; if (Math.abs(py - y) <= tall && Math.abs(pz) <= half) b = Math.max(b, (v[0].x * q + v[1].x * r + v[2].x * o) * s); } }
  return b > 0 ? s * (b + 0.012) : null;
}

/** One instanced mesh for the plates of all vehicles. */
export class Plates {
  constructor(cap = 160) {
    const g = new THREE.BoxGeometry(0.012, 0.135, 0.52), uv = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < uv.count; i++) if (Math.abs(n.getX(i)) < 0.5) uv.setXY(i, 0.5, 0.97); g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2));
    const m = new THREE.MeshStandardMaterial({ map: draw(), roughness: 0.42 }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 iP;').replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv=(iP+uv)*vec2(${(1 / COLS).toFixed(4)},${(1 / ROWS).toFixed(4)});`); }; m.customProgramCacheKey = () => 'plate';
    const M = (this.mesh = new THREE.InstancedMesh(g, m, cap)); M.frustumCulled = false; M.count = 0; M.receiveShadow = true; this.cap = cap;
  }
  begin() { this.mesh.count = 0; }
  /** A: [x front, y, x rear, y, width] of the vehicle; V: its matrix. */
  put(V, A, i) { for (const f of [1, 0]) { const x = A[f ? 0 : 2]; if (x === null || this.mesh.count >= this.cap) continue; const k = A[4] || 1; _l.makeRotationY(f ? 0 : Math.PI); _l.scale(new THREE.Vector3(1, k < 1 ? 0.8 : 1, k)); _l.setPosition(x, A[f ? 1 : 3], 0); _m.multiplyMatrices(V, _l); this.mesh.setMatrixAt(this.mesh.count, _m); const u = this.mesh.geometry.attributes.iP; u.setXY(this.mesh.count, i % COLS, ROWS - 1 - Math.floor(i / COLS)); this.mesh.count++; } }
  end() { const M = this.mesh; M.visible = M.count > 0; if (M.visible) { M.instanceMatrix.needsUpdate = true; M.geometry.attributes.iP.needsUpdate = true; } }
}
