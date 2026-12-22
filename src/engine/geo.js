import * as THREE from 'three';
import { ccw } from './util.js';

// ---------------------------------------------------------------------------
// Builder: accumulates hand-modelled geometry per material, with a transform
// stack and a parallel, much simpler collision mesh.
// UVs are in metres so textures tile at real-world scale.
// ---------------------------------------------------------------------------

const _c = new THREE.Color();
const cache = new Map();
export function rgb(hex) {
  if (Array.isArray(hex)) return hex;
  let v = cache.get(hex);
  if (!v) { _c.set(hex); v = [_c.r, _c.g, _c.b]; cache.set(hex, v); }
  return v;
}
export const shade = (hex, k) => { const c = rgb(hex); return [c[0] * k, c[1] * k, c[2] * k]; };
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]; };

class Buf {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.count = 0; }
}

const _m = new THREE.Matrix4();

export class Builder {
  constructor(name = '') {
    this.name = name;
    this.bufs = new Map();
    this.m = new THREE.Matrix4();
    this.stack = [];
    this.cp = []; this.ci = []; this.rp = []; this.ri = []; // collision for everybody, and barriers for people on foot only
    this.lights = [];
  }

  // -- transforms ----------------------------------------------------------
  push(m4) { this.stack.push(this.m.clone()); this.m.multiply(m4); return this; }
  pop() { this.m = this.stack.pop(); return this; }
  /** Local origin at map (e, n, h); local +x points `deg` anticlockwise from east. */
  at(e, n, h = 0, deg = 0) {
    this.stack.push(this.m.clone());
    this.m.multiply(_m.makeRotationY(deg * Math.PI / 180).setPosition(e, h, -n));
    return this;
  }
  move(x, y, z, deg = 0) {
    this.stack.push(this.m.clone());
    this.m.multiply(_m.makeRotationY(deg * Math.PI / 180).setPosition(x, y, z));
    return this;
  }
  tilt(x, y, z, rx = 0, ry = 0, rz = 0) {
    this.stack.push(this.m.clone());
    this.m.multiply(_m.makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
    return this;
  }
  /** Wall frame: x runs A->B, y up, z points outwards (right-hand side of A->B). Returns length. */
  wall(A, B, h = 0) {
    const dx = B[0] - A[0], dy = B[1] - A[1];
    this.at(A[0], A[1], h, Math.atan2(dy, dx) * 180 / Math.PI);
    return Math.hypot(dx, dy);
  }
  world(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.m); }

  buf(mat) { let b = this.bufs.get(mat); if (!b) this.bufs.set(mat, b = new Buf()); return b; }

  vert(b, x, y, z, nx, ny, nz, u, v, c) {
    const e = this.m.elements;
    b.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
    b.n.push(e[0] * nx + e[4] * ny + e[8] * nz, e[1] * nx + e[5] * ny + e[9] * nz, e[2] * nx + e[6] * ny + e[10] * nz);
    b.u.push(u, v); b.c.push(c[0], c[1], c[2]);
    return b.count++;
  }

  // -- primitives ----------------------------------------------------------
  /** a,b,c,d counter-clockwise seen from the front. */
  quad(mat, a, b, c, d, color = '#fff', uv = null, nrm = null) {
    const B = this.buf(mat), k = rgb(color);
    let n = nrm;
    if (!n) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1; n = [nx / l, ny / l, nz / l];
    }
    const P = [a, b, c, d];
    const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
    const s = B.count;
    for (let i = 0; i < 4; i++) {
      const p = P[i]; let u, v;
      if (uv) { u = uv[i * 2]; v = uv[i * 2 + 1]; }
      else if (ay >= ax && ay >= az) { u = p[0]; v = -p[2]; }
      else if (ax > az) { u = n[0] > 0 ? -p[2] : p[2]; v = p[1]; }
      else { u = n[2] > 0 ? p[0] : -p[0]; v = p[1]; }
      this.vert(B, p[0], p[1], p[2], n[0], n[1], n[2], u, v, k);
    }
    B.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
    return this;
  }

  /** Smooth-shaded surface through a grid of points G[i][j]; normals point along d(i) x d(j) (flip to reverse). */
  grid(mat, G, o = {}) {
    const B = this.buf(mat), n = G.length, m = G[0].length, id = [], col = typeof o.color === 'function' ? o.color : () => o.color || '#fff', at = (i, j) => G[Math.max(0, Math.min(n - 1, i))][o.wrap ? (j + m) % m : Math.max(0, Math.min(m - 1, j))];
    for (let i = 0; i < n; i++) { const R = []; for (let j = 0; j < m; j++) { const a = at(i + 1, j), b = at(i - 1, j), c = at(i, j + 1), d = at(i, j - 1), u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]]; let N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = (o.flip ? -1 : 1) * (Math.hypot(...N) || 1); N = Math.abs(l) < 1e-9 ? [0, 1, 0] : N.map((x) => x / l); const p = G[i][j]; R.push(this.vert(B, p[0], p[1], p[2], N[0], N[1], N[2], p[0], p[1], rgb(col(i, j)))); } id.push(R); }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < (o.wrap ? m : m - 1); j++) { const k = (j + 1) % m, a = id[i][j], b = id[i + 1][j], c = id[i + 1][k], d = id[i][k]; o.flip ? B.i.push(a, c, b, a, d, c) : B.i.push(a, b, c, a, c, d); }
    return this;
  }

  tri(mat, a, b, c, color = '#fff') {
    const B = this.buf(mat), k = rgb(color);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const s = B.count;
    for (const p of [a, b, c]) {
      const vert = Math.abs(ny) > 0.7;
      this.vert(B, p[0], p[1], p[2], nx, ny, nz, vert ? p[0] : (Math.abs(nx) > Math.abs(nz) ? p[2] : p[0]), vert ? -p[2] : p[1], k);
    }
    B.i.push(s, s + 1, s + 2);
    return this;
  }

  /** Axis-aligned box in the local frame. `faces` lists the sides to emit: x X y Y z Z. */
  box(mat, x0, y0, z0, x1, y1, z1, color = '#fff', faces = 'xXyYzZ') {
    if (faces.includes('Z')) this.quad(mat, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], color);
    if (faces.includes('z')) this.quad(mat, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], color);
    if (faces.includes('X')) this.quad(mat, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], color);
    if (faces.includes('x')) this.quad(mat, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], color);
    if (faces.includes('Y')) this.quad(mat, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], color);
    if (faces.includes('y')) this.quad(mat, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], color);
    return this;
  }
  /** Box that also blocks the player. */
  solid(mat, x0, y0, z0, x1, y1, z1, color, faces) { this.box(mat, x0, y0, z0, x1, y1, z1, color, faces); return this.cbox(x0, y0, z0, x1, y1, z1); }

  /** Horizontal polygon given in local (x, n) with n = -z. */
  flat(mat, pts, h, color = '#fff', holes = [], up = true, uvScale = 1) {
    const P = ccw(pts), H = holes.map((q) => ccw(q).reverse());
    const v2 = (q) => q.map((p) => new THREE.Vector2(p[0], p[1]));
    const tris = THREE.ShapeUtils.triangulateShape(v2(P), H.map(v2));
    const all = P.concat(...H), B = this.buf(mat), k = rgb(color), s = B.count;
    for (const p of all) this.vert(B, p[0], h, -p[1], 0, up ? 1 : -1, 0, p[0] * uvScale, p[1] * uvScale, k);
    for (const t of tris) up ? B.i.push(s + t[0], s + t[1], s + t[2]) : B.i.push(s + t[0], s + t[2], s + t[1]);
    return this;
  }

  /** Vertical extrusion of a map polygon. */
  prism(mat, pts, h0, h1, color = '#fff', o = {}) {
    const P = ccw(pts);
    if (o.walls !== false) for (let i = 0; i < P.length; i++) {
      const A = P[i], C = P[(i + 1) % P.length];
      const L = this.wall(A, C);
      this.quad(mat, [0, h0, 0], [L, h0, 0], [L, h1, 0], [0, h1, 0], color);
      this.pop();
    }
    if (o.top !== false) this.flat(o.topMat || mat, P, h1, o.topColor || color, o.holes || []);
    if (o.bottom) this.flat(o.bottomMat || mat, P, h0, o.bottomColor || color, [], false);
    if (o.collide) this.cprism(P, h0, h1);
    return this;
  }

  /** Extrude a 2D outline (local x,y; CCW) between z0 and z1. */
  extrude(mat, pts, z0, z1, color = '#fff', o = {}) {
    const P = ccw(pts), k = rgb(color), sk = rgb(o.side || color), B = this.buf(mat);
    const H = (o.holes || []).map((q) => ccw(q).reverse());
    const v2 = (q) => q.map((p) => new THREE.Vector2(p[0], p[1]));
    const tris = THREE.ShapeUtils.triangulateShape(v2(P), H.map(v2));
    const all = P.concat(...H);
    let s = B.count;
    for (const p of all) this.vert(B, p[0], p[1], z1, 0, 0, 1, p[0], p[1], k);
    for (const t of tris) B.i.push(s + t[0], s + t[1], s + t[2]);
    if (!o.noBack) {
      s = B.count;
      for (const p of all) this.vert(B, p[0], p[1], z0, 0, 0, -1, -p[0], p[1], k);
      for (const t of tris) B.i.push(s + t[0], s + t[2], s + t[1]);
    }
    const SB = this.buf(o.sideMat || mat);
    for (const ring of [P, ...H]) {
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length];
        if (o.skipSide && o.skipSide(a, b)) continue;
        const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
        const nx = dy / l, ny = -dx / l, q = SB.count;
        this.vert(SB, a[0], a[1], z1, nx, ny, 0, 0, a[1], sk);
        this.vert(SB, a[0], a[1], z0, nx, ny, 0, z1 - z0, a[1], sk);
        this.vert(SB, b[0], b[1], z0, nx, ny, 0, z1 - z0, b[1], sk);
        this.vert(SB, b[0], b[1], z1, nx, ny, 0, 0, b[1], sk);
        SB.i.push(q, q + 1, q + 2, q, q + 2, q + 3);
      }
    }
    return this;
  }

  /** Raised lip round a rectangle: outer, inner and top faces, t wide. */
  rim(mat, x0, y0, z0, x1, y1, z1, t, color = '#fff') {
    this.box(mat, x0, y0, z1 - t, x1, y1, z1, color, 'zZxXY'); this.box(mat, x0, y0, z0, x1, y1, z0 + t, color, 'zZxXY');
    this.box(mat, x0, y0, z0 + t, x0 + t, y1, z1 - t, color, 'xXY'); return this.box(mat, x1 - t, y0, z0 + t, x1, y1, z1 - t, color, 'xXY');
  }
  /** Surface of revolution about local Y through (cx, cz). prof: [[r, y], ...] from bottom to top. */
  lathe(mat, cx, cz, prof, seg = 16, color = '#fff', o = {}) {
    const B = this.buf(mat), k = rgb(color), s = B.count, a0 = o.a0 || 0, a1 = o.a1 ?? Math.PI * 2;
    const nP = prof.length;
    for (let j = 0; j < nP; j++) {
      const p = prof[j], q0 = prof[Math.max(0, j - 1)], q1 = prof[Math.min(nP - 1, j + 1)];
      let nr = q1[1] - q0[1], ny = -(q1[0] - q0[0]); const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l;
      const kk = p[2] ? rgb(p[2]) : k;
      for (let i = 0; i <= seg; i++) {
        const a = a0 + (a1 - a0) * i / seg, ca = Math.cos(a), sa = -Math.sin(a);
        const f = o.flute ? 1 - o.flute * (0.5 + 0.5 * Math.cos(a * o.flutes)) : 1;
        const sx = o.sx || 1, sz = o.sz || 1;
        this.vert(B, cx + ca * p[0] * f * sx, p[1], cz + sa * p[0] * f * sz, ca * nr, ny, sa * nr, a * Math.max(p[0], 0.3), p[1], kk);
      }
    }
    for (let j = 0; j < nP - 1; j++) for (let i = 0; i < seg; i++) {
      const a = s + j * (seg + 1) + i, b = a + 1, c = a + seg + 2, d = a + seg + 1;
      B.i.push(a, b, c, a, c, d);
    }
    return this;
  }
  /** Lathe with hard edges between profile segments (mouldings, columns). */
  turned(mat, cx, cz, prof, seg = 16, color = '#fff', o = {}) {
    for (let j = 0; j < prof.length - 1; j++) this.lathe(mat, cx, cz, [prof[j], prof[j + 1]], seg, color, o);
    return this;
  }
  cyl(mat, cx, cz, r, y0, y1, seg = 12, color = '#fff', cap = true) {
    this.lathe(mat, cx, cz, [[r, y0], [r, y1]], seg, color);
    if (cap) this.lathe(mat, cx, cz, [[r, y1], [0.0001, y1]], seg, color);
    return this;
  }
  sphere(mat, cx, cy, cz, r, seg = 14, color = '#fff', sy = 1, sx = 1, sz = 1) {
    const prof = []; const n = Math.max(6, seg >> 1);
    for (let j = 0; j <= n; j++) { const a = -Math.PI / 2 + Math.PI * j / n; prof.push([Math.max(0.0001, Math.cos(a) * r), cy + Math.sin(a) * r * sy]); }
    return this.lathe(mat, cx, cz, prof, seg, color, { sx, sz });
  }

  /** Rectangular bar between two local points. */
  beam(mat, p, q, w, h, color = '#fff', upv = [0, 1, 0]) {
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; const L = Math.hypot(...d) || 1; d[0] /= L; d[1] /= L; d[2] /= L;
    let s = [d[1] * upv[2] - d[2] * upv[1], d[2] * upv[0] - d[0] * upv[2], d[0] * upv[1] - d[1] * upv[0]];
    let sl = Math.hypot(...s);
    if (sl < 1e-4) { s = [1, 0, 0]; sl = 1; }
    s = s.map((v) => v / sl * w / 2);
    const u = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]].map((v) => v / (w / 2) * h / 2);
    const P = (b, i, j) => [b[0] + s[0] * i + u[0] * j, b[1] + s[1] * i + u[1] * j, b[2] + s[2] * i + u[2] * j];
    const a = [P(p, -1, -1), P(p, 1, -1), P(p, 1, 1), P(p, -1, 1)], b = [P(q, -1, -1), P(q, 1, -1), P(q, 1, 1), P(q, -1, 1)];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(mat, a[j], a[i], b[i], b[j], color, [0, 0, w, 0, w, L, 0, L]); }
    this.quad(mat, a[0], a[1], a[2], a[3], color); this.quad(mat, b[1], b[0], b[3], b[2], color);
    return this;
  }
  /** Round tube through local points. */
  tube(mat, pts, r, seg = 8, color = '#fff') {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[i + 1]);
      const d = b.clone().sub(a), L = d.length(); if (L < 1e-5) continue;
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      this.push(new THREE.Matrix4().compose(a, q, new THREE.Vector3(1, 1, 1)));
      const r0 = Array.isArray(r) ? r[i] : r, r1 = Array.isArray(r) ? r[i + 1] : r;
      this.lathe(mat, 0, 0, [[r0, 0], [r1, L]], seg, color);
      this.pop();
    }
    return this;
  }

  // -- collision -----------------------------------------------------------
  _cv(x, y, z) { const e = this.m.elements; this.cp.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); return this.cp.length / 3 - 1; }
  /** Something a flyer may cross but a walker may not, such as the air above a railing upstairs. */
  barrier(...q) { const i = this.rp.length / 3, e = this.m.elements; for (const [x, y, z] of q) this.rp.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); this.ri.push(i, i + 1, i + 2, i, i + 2, i + 3); return this; }
  cquad(a, b, c, d) { const i = this._cv(...a); this._cv(...b); this._cv(...c); this._cv(...d); this.ci.push(i, i + 1, i + 2, i, i + 2, i + 3); return this; }
  cbox(x0, y0, z0, x1, y1, z1) {
    this.cquad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); this.cquad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    this.cquad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); this.cquad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    this.cquad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); if (y0 > 2.5) this.cquad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); // an underside one could fly into
    return this;
  }
  cprism(pts, h0, h1, top = true) {
    const P = ccw(pts);
    for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length]; this.cquad([A[0], h0, -A[1]], [B[0], h0, -B[1]], [B[0], h1, -B[1]], [A[0], h1, -A[1]]); }
    if (top) this.cflat(P, h1); if (h0 > 2.5) this.cflat(P, h0);
    return this;
  }
  cflat(pts, h, holes = []) {
    const V = (P) => P.map((p) => new THREE.Vector2(p[0], p[1])), P = ccw(pts), H = holes.map((q) => ccw(q).slice().reverse()), t = THREE.ShapeUtils.triangulateShape(V(P), H.map(V));
    const s = this.cp.length / 3;
    for (const p of [...P, ...H.flat()]) this._cv(p[0], h, -p[1]);
    for (const q of t) this.ci.push(s + q[0], s + q[1], s + q[2]);
    return this;
  }

  // -- output --------------------------------------------------------------
  build(M, o = {}) {
    const g = new THREE.Group(); g.name = this.name;
    for (const [name, b] of this.bufs) {
      if (!b.count) continue;
      const mat = M[name]; if (!mat) { console.warn('missing material', name); continue; }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.p), 3));
      const nn = new Int8Array(b.count * 4);
      for (let i = 0; i < b.count; i++) { nn[i * 4] = Math.round(b.n[i * 3] * 127); nn[i * 4 + 1] = Math.round(b.n[i * 3 + 1] * 127); nn[i * 4 + 2] = Math.round(b.n[i * 3 + 2] * 127); }
      const ib = new THREE.InterleavedBuffer(nn, 4);
      geo.setAttribute('normal', new THREE.InterleavedBufferAttribute(ib, 3, 0, true));
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b.u), 2));
      geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(b.c), 3));
      geo.setIndex(new THREE.BufferAttribute(b.count > 65535 ? new Uint32Array(b.i) : new Uint16Array(b.i), 1));
      geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = this.name + ':' + name;
      mesh.castShadow = o.cast !== false && !mat.userData.noCast;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      g.add(mesh);
      b.p = b.n = b.u = b.c = b.i = null;
    }
    this.bufs.clear();
    return g;
  }
}

// ---------------------------------------------------------------------------
// Shared architectural pieces (all in wall frame: x along, y up, z outwards)
// ---------------------------------------------------------------------------

/** Wall rectangle with rectangular openings cut out, plus the reveals behind each opening. */
export function holedWall(b, mat, color, x0, y0, x1, y1, holes, o = {}) {
  const z = o.z || 0, d = o.depth ?? 0.25, rc = o.reveal || color;
  const hs = holes.filter((h) => h.x1 > x0 && h.x0 < x1 && h.y1 > y0 && h.y0 < y1);
  const ys = [...new Set([y0, y1, ...hs.flatMap((h) => [Math.max(y0, h.y0), Math.min(y1, h.y1)])])].sort((a, c) => a - c);
  for (let i = 0; i < ys.length - 1; i++) {
    const a = ys[i], c = ys[i + 1]; if (c - a < 1e-4) continue;
    const row = hs.filter((h) => h.y0 <= a + 1e-4 && h.y1 >= c - 1e-4).sort((p, q) => p.x0 - q.x0);
    let x = x0;
    for (const h of row) { if (h.x0 > x + 1e-4) b.quad(mat, [x, a, z], [h.x0, a, z], [h.x0, c, z], [x, c, z], color); x = Math.max(x, h.x1); }
    if (x < x1 - 1e-4) b.quad(mat, [x, a, z], [x1, a, z], [x1, c, z], [x, c, z], color);
  }
  if (d > 0) for (const h of hs) {
    b.quad(mat, [h.x0, h.y0, z], [h.x0, h.y0, z - d], [h.x0, h.y1, z - d], [h.x0, h.y1, z], rc, null, [1, 0, 0]);
    b.quad(mat, [h.x1, h.y0, z - d], [h.x1, h.y0, z], [h.x1, h.y1, z], [h.x1, h.y1, z - d], rc, null, [-1, 0, 0]);
    b.quad(mat, [h.x0, h.y0, z], [h.x1, h.y0, z], [h.x1, h.y0, z - d], [h.x0, h.y0, z - d], rc, null, [0, 1, 0]);
    b.quad(mat, [h.x0, h.y1, z - d], [h.x1, h.y1, z - d], [h.x1, h.y1, z], [h.x0, h.y1, z], rc, null, [0, -1, 0]);
  }
  return b;
}

/** Thin glazing bar: front and long sides only. */
export function bar(b, mat, x0, y0, x1, y1, z0, z1, color) {
  return b.box(mat, x0, y0, z0, x1, y1, z1, color, x1 - x0 > y1 - y0 ? 'ZyY' : 'ZxX');
}

/** Outline polygon points of a round-headed arch (from left springing, over, to the right). */
export function archPts(x0, x1, ySpring, seg = 14, rise = 1) {
  const cx = (x0 + x1) / 2, r = (x1 - x0) / 2, out = [];
  for (let i = 0; i <= seg; i++) { const a = Math.PI - Math.PI * i / seg; out.push([cx + Math.cos(a) * r, ySpring + Math.sin(a) * r * rise]); }
  return out;
}

/** A run of open arches cut from one wall slab. arches: [{x0,x1}] */
export function arcade(b, mat, color, x0, x1, y0, y1, arches, ySpring, z0, z1, o = {}) {
  const pts = [[x0, y0]];
  for (const a of arches) {
    pts.push([a.x0, y0]);
    pts.push(...archPts(a.x0, a.x1, a.spring ?? ySpring, o.seg || 14, a.rise ?? o.rise ?? 1));
    pts.push([a.x1, y0]);
  }
  pts.push([x1, y0], [x1, y1], [x0, y1]);
  b.extrude(mat, pts, z0, z1, color, { side: o.side || color, skipSide: (p, q) => Math.abs(p[1] - y0) < 1e-3 && Math.abs(q[1] - y0) < 1e-3 });
  if (o.collide !== false) {
    let x = x0;
    for (const a of [...arches, { x0: x1, x1 }]) { if (a.x0 - x > 0.02) b.cbox(x, y0, z0, a.x0, y1, z1); x = a.x1; }
  }
  return b;
}

/** Straight stair rising towards -z. Collides as a smooth ramp. */
export function stairs(b, mat, x0, x1, zFront, y0, y1, treadDepth, n, color, o = {}) {
  const r = (y1 - y0) / n;
  for (let i = 0; i < n; i++) {
    const z = zFront - i * treadDepth, y = y0 + i * r;
    b.quad(mat, [x0, y, z], [x1, y, z], [x1, y + r, z], [x0, y + r, z], shade(color, 0.86));
    b.quad(mat, [x0, y + r, z], [x1, y + r, z], [x1, y + r, z - treadDepth], [x0, y + r, z - treadDepth], color);
    b.quad(mat, [x1, y0, z], [x1, y0, z - treadDepth], [x1, y + r, z - treadDepth], [x1, y + r, z], o.side || color);
    b.quad(mat, [x0, y0, z - treadDepth], [x0, y0, z], [x0, y + r, z], [x0, y + r, z - treadDepth], o.side || color);
  }
  const zb = zFront - n * treadDepth;
  b.cquad([x0, y0, zFront + 0.12], [x1, y0, zFront + 0.12], [x1, y1, zb], [x0, y1, zb]);
  b.cquad([x1, y0, zFront], [x1, y0, zb], [x1, y1, zb], [x1, y0 + 0.01, zFront]);
  b.cquad([x0, y0, zb], [x0, y0, zFront], [x0, y0 + 0.01, zFront], [x0, y1, zb]);
  return b;
}

/** Post-and-rail balustrade along a local 3D polyline. */
export function railing(b, mat, pts, o = {}) {
  const h = o.h || 1, c = o.color || '#6e3038', gap = o.gap ?? 0.14, t = o.t || 0.018, post = o.post || 1.6;
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    const up = (a, k) => [a[0], a[1] + k, a[2]];
    b.beam(mat, up(p, h), up(q, h), 0.05, 0.05, c);
    for (const k of o.rails || [0.12]) b.beam(mat, up(p, k), up(q, k), 0.03, 0.03, c);
    const n = Math.max(1, Math.round(L / post));
    for (let j = 0; j <= n; j++) { const f = j / n, x = p[0] + (q[0] - p[0]) * f, y = p[1] + (q[1] - p[1]) * f, z = p[2] + (q[2] - p[2]) * f; b.box(mat, x - 0.025, y, z - 0.025, x + 0.025, y + h, z + 0.025, c, 'xXzZ'); }
    if (gap > 0) { const m = Math.floor(L / gap); for (let j = 1; j < m; j++) { const f = j / m, x = p[0] + (q[0] - p[0]) * f, y = p[1] + (q[1] - p[1]) * f, z = p[2] + (q[2] - p[2]) * f; b.box(mat, x - t / 2, y + 0.12, z - t / 2, x + t / 2, y + h, z + t / 2, c, 'xXzZ'); } }
    if (o.collide !== false) { b.cquad(p, q, up(q, h), up(p, h)); if (Math.max(p[1], q[1]) > 1.6) b.barrier(p, q, up(q, 3.3), up(p, 3.3)); } // upstairs nobody hops over the rail
  }
  return b;
}
