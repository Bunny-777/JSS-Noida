// Movements recorded from real people (Microsoft Rocketbox, MIT), fitted to our skeleton by scripts/motion.
// A frame is one turn (quaternion) per joint plus where the hips are.
export class Motion {
  async load(names, base) {
    const [m, b] = await Promise.all([fetch(base + 'motion.json').then((r) => r.json()), fetch(base + 'motion.bin').then((r) => r.arrayBuffer())]);
    this.d = new Int16Array(b); this.row = m.row; this.fps = m.fps; this.clips = m.clips; this.bones = m.bones.map((n) => names.indexOf(n) * 4); for (const c of Object.values(m.clips)) c.len = c.n / m.fps; return this;
  }
  /** Write frame `f` (may lie between two) of clip c into Q, and the hips into o. */
  at(c, f, Q, o) {
    const n = c.n; f = c.loop ? ((f % n) + n) % n : Math.min(Math.max(f, 0), n - 1.001); const i = Math.floor(f), t = (f - i) / 32767, s = 1 / 32767 - t, D = this.d, R = this.row; let a = (c.at + i) * R, b = (c.at + (i + 1) % n) * R; const B = this.bones;
    for (let k = 0; k < B.length; k++, a += 4, b += 4) { const x = D[a], y = D[a + 1], z = D[a + 2], w = D[a + 3], X = D[b], Y = D[b + 1], Z = D[b + 2], W = D[b + 3], u = x * X + y * Y + z * Z + w * W < 0 ? -t : t, j = B[k]; Q[j] = x * s + X * u; Q[j + 1] = y * s + Y * u; Q[j + 2] = z * s + Z * u; Q[j + 3] = w * s + W * u; }
    const h = (f - i) / 8000, g = 1 / 8000 - h; o[0] = D[a] * g + D[b] * h; o[1] = D[a + 1] * g + D[b + 1] * h; o[2] = D[a + 2] * g + D[b + 2] * h;
  }
}
/** A towards B by t, joint by joint, into A. */
export function mix(A, B, t, from = 0, to = A.length) { const s = 1 - t; for (let i = from; i < to; i += 4) { const u = A[i] * B[i] + A[i + 1] * B[i + 1] + A[i + 2] * B[i + 2] + A[i + 3] * B[i + 3] < 0 ? -t : t, x = A[i] * s + B[i] * u, y = A[i + 1] * s + B[i + 1] * u, z = A[i + 2] * s + B[i + 2] * u, w = A[i + 3] * s + B[i + 3] * u, l = 1 / Math.sqrt(x * x + y * y + z * z + w * w || 1); A[i] = x * l; A[i + 1] = y * l; A[i + 2] = z * l; A[i + 3] = w * l; } }
