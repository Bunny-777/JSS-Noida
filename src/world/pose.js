// How people move: angles for every joint of the shared skeleton, worked out for each visible person in each frame.
// People face +x, y is up, z is to their right. A positive turn about z swings a hanging limb forwards.
export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'jaw', 'lid', 'clavL', 'upL', 'foreL', 'handL', 'faL', 'fbL', 'thighL', 'calfL', 'footL', 'toeL', 'clavR', 'upR', 'foreR', 'handR', 'faR', 'fbR', 'thighR', 'calfR', 'footR', 'toeR'];
export const NB = BONES.length, B = Object.fromEntries(BONES.map((b, i) => [b, i]));
const R = Math.PI / 180, { sin, cos, max, min, abs, PI } = Math, TAU = PI * 2;

// Joint angles through one stride in tenths, starting when the heel lands (after published gait measurements).
const cyc = (a) => (t) => { t = (t - Math.floor(t)) * 10; const i = Math.floor(t), f = t - i, p = a[(i + 9) % 10], q = a[i], r = a[(i + 1) % 10], s = a[(i + 2) % 10]; return (q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p)))) * R; };
const WALK = [cyc([28, 23, 13, 2, -8, -12, -2, 19, 30, 31]), cyc([5, 16, 13, 7, 6, 12, 38, 61, 46, 13]), cyc([0, -5, 3, 7, 10, 7, -17, -7, 0, 2])];
const RUN = [cyc([38, 32, 17, -2, -13, -6, 14, 38, 52, 48]), cyc([20, 40, 37, 22, 26, 60, 97, 98, 62, 25]), cyc([3, 15, 20, 4, -22, -18, -6, 0, 3, 4])];

/** Everything someone can be doing. 0 to 5 are the numbers older parts of the campus use. */
export const DO = { stand: 0, sit: 1, phone: 2, talk: 3, namaste: 4, book: 5, drive: 6, ride: 7, frisk: 8, arms: 9, check: 10, bat: 11, bowl: 12, serve: 13, dig: 14, wave: 15, kick: 16, cheer: 17, eat: 18, dance: 19, lean: 20, keep: 21, throw: 22, laptop: 23, point: 24, bye: 25 };
const SEATED = new Set([DO.sit, DO.drive, DO.ride, DO.laptop]);

export class Poser {
  constructor() { this.a = new Float32Array(NB * 3); this.G = new Float32Array(NB * 12); this.o = [0, 0, 0]; }
  set(b, z, x = 0, y = 0) { const a = this.a, i = B[b] * 3; a[i] = z; a[i + 1] = x; a[i + 2] = y; }
  add(b, z, x = 0, y = 0) { const a = this.a, i = B[b] * 3; a[i] += z; a[i + 1] += x; a[i + 2] += y; }
  /**
   * p: the person (ph stride phase, seed, talk 0..1 while speaking, look: angle to turn the head to, act time `at`),
   * w: 0 standing, 1 walking, 2 running; k: what they do; T: clock.
   */
  angles(p, w, k, T) {
    const a = this.a; a.fill(0); const s = p.seed, W = min(1, w), run = max(0, min(1, w - 1)), t = p.ph / TAU, sit = SEATED.has(k), id = sin(T * 1.3 + s * 9), sway = sin(T * 0.45 + s * 17) * (1 - W);
    // legs
    for (const [S, o, z] of [['L', 0, -1], ['R', 0.5, 1]]) {
      const f = (i) => WALK[i](t + o) * (1 - run) + RUN[i](t + o) * run; let h = f(0) * W, n = f(1) * W, q = f(2) * W; const st = 1 - W, rest = st * (s * 2 % 1 > 0.35 ? 1 : 0) * (z * (s > 0.5 ? 1 : -1) > 0 ? 1 : 0);
      h += st * (0.02 + sway * z * 0.02); n += st * (0.05 + max(0, sway * z) * 0.16); h += rest * 0.16; n += rest * 0.24; if (st) h += st * max(0, sway * z) * 0.07; let ab = -z * (0.012 + st * (0.05 + 0.05 * s)), tw = -z * (0.04 + st * 0.12);
      if (sit) { const c = sin(s * 31 + (z > 0 ? 2 : 0)); h = 1.48; n = 1.45 + c * 0.16; q = 0.02 - c * 0.16; ab = -z * (0.07 + 0.05 * sin(s * 13)); tw = 0; if (k === DO.drive) { h = 1.32; n = 1.0 + (z > 0 ? 0.08 * sin(T * 0.8 + s) : 0); q = -0.1; } if (k === DO.ride) { h = 1.42; n = 1.42; ab = -z * 0.13; q = 0; } if (k === DO.laptop) { ab = z * 0.02; } }
      this.set('thigh' + S, h, ab, tw); this.set('calf' + S, -n); this.set('foot' + S, q + st * (sit ? 0 : n - h)); this.set('toe' + S, W * max(0, -q - 0.12) * 1.5);
    }
    const c1 = cos(t * TAU), lean = -(0.03 * W + 0.17 * run); this.set('hips', lean * 0.4, 0.045 * W * sin(t * TAU) + sway * 0.025 + (1 - W) * (sit ? 0 : (s > 0.5 ? -0.035 : 0.035)), W * 0.09 * c1); this.set('spine', lean * 0.4 + 0.012 * id, -0.03 * W * sin(t * TAU) - sway * 0.03 - (1 - W) * (sit ? 0 : (s > 0.5 ? -0.05 : 0.05)), -W * 0.09 * c1); this.set('chest', lean * 0.4 + 0.01 * id, sway * -0.01, -W * 0.09 * c1);
    // arms
    for (const [S, o, z] of [['L', 0.5, -1], ['R', 0, 1]]) { const q = cos((t + o) * TAU + 0.25), u = W * (q * (0.36 + 0.42 * run) - 0.02 + run * 0.1), e = 0.2 + W * (0.12 + 0.16 * max(0, q)) + run * 1.15; this.set('up' + S, u * 1 + 0.02 * id, z * (0.012 - run * 0.12), 0); this.set('fore' + S, e, 0, -z * run * 0.35); this.set('hand' + S, 0.05, z * 0.1, z * 0.35); this.set('fa' + S, 0.1, z * (0.25 + run * 0.5)); this.set('fb' + S, 0.05, z * (0.4 + run * 0.6)); }
    this.set('neck', 0.02 - lean * 0.6); this.set('head', 0.02 + 0.02 * id - lean * 0.5, 0.02 * sin(T * 0.31 + s * 5), 0);
    let yaw = (0.34 * sin(T * 0.27 + s * 40) * (1 - 0.5 * W) + 0.16 * sin(T * 0.71 + s * 23)) * (k === DO.talk || k === DO.drive || k === DO.ride ? 0.45 : 1), pitch = 0;
    const arm = (S, z, u, ab, tw, e, ft = 0, h = 0, fi = 0.3) => { const q = S === 'R' ? 1 : -1; this.set('up' + S, u, -q * ab, q * tw); this.set('fore' + S, e, 0, q * ft); this.set('hand' + S, h); this.set('fa' + S, 0, q * fi); this.set('fb' + S, 0, q * fi * 1.2); };
    const g = (n, m = 1) => sin(T * n * m + s * (n * 13)); // unhurried, never quite repeating
    switch (k) {
      case DO.sit: arm('L', 0, 0.55, 0.08, 0.35, 0.95, 0, 0.1); arm('R', 0, 0.55, 0.08, 0.35, 0.95 + 0.05 * id, 0, 0.1); this.add('spine', -0.1); this.add('chest', -0.06); break;
      case DO.laptop: arm('L', 0, 0.62, 0.05, 0.3, 1.05, 0, 0.12 + 0.05 * g(5)); arm('R', 0, 0.62, 0.05, 0.3, 1.05, 0, 0.12 + 0.05 * g(6)); this.add('chest', -0.12); pitch = -0.38; yaw *= 0.25; break;
      case DO.phone: arm('R', 0, 0.62, -0.02, 0.42, 1.62 + 0.03 * id, -1.15, 0.1, 0.55); pitch = -0.4; yaw *= 0.3; break;
      case DO.talk: { const m = 0.45 + 0.55 * (p.talk || 0), u = g(1.7), v = g(2.3), q = g(1.1); arm('R', 0, 0.38 + 0.22 * u * m, 0.1 + 0.06 * v, 0.25 + 0.2 * q, 1.2 + 0.36 * v * m, -0.75 - 0.3 * u, 0.15 * u, 0.15 + 0.15 * v); if (s > 0.45) arm('L', 0, 0.3 + 0.18 * q * m, 0.1, 0.25, 1.0 + 0.3 * u * m, -0.6, 0.1 * q, 0.2); this.add('chest', 0, 0, 0.06 * q); this.add('head', 0.07 * v * m, 0.05 * u * m, 0); break; }
      case DO.namaste: for (const S of 'LR') arm(S, 0, 0.42, 0.1, 0.84, 1.92, 0.3, 0.42, 0.04); pitch = -0.24; yaw = 0; break;
      case DO.book: for (const S of 'LR') arm(S, 0, 0.42, 0.02, 0.4, 1.45 + 0.02 * id, -1.1, 0.15, 0.45); pitch = -0.42; yaw *= 0.3; break;
      case DO.drive: { const q = p.steer || 0; arm('L', 0, 1.12 + q * 0.35, 0.02, 0.12, 0.42, 0, 0, 1); arm('R', 0, 1.12 - q * 0.35, 0.02, 0.12, 0.42, 0, 0, 1); this.add('spine', 0.16); this.add('neck', -0.08); break; }
      case DO.ride: { const q = p.steer || 0; arm('L', 0, 0.98 + q * 0.2, 0.16, 0.05, 0.42, 0, 0, 0.9); arm('R', 0, 0.98 - q * 0.2, 0.16, 0.05, 0.42, 0, 0, 0.9); break; }
      case DO.frisk: { const q = g(1.3); arm('L', 0, 0.02, 1.25 + 0.04 * q, 0, 0.12, 0, 0, 0.1); arm('R', 0, 0.02, 1.25 - 0.04 * q, 0, 0.12, 0, 0, 0.1); yaw = 0; break; }
      case DO.check: { const q = sin((p.at || 0) * 2.4); arm('L', 0, 0.95 + 0.4 * q, 0.12, 0.05, 0.55, 0, 0, 0.1); arm('R', 0, 0.95 - 0.4 * q, 0.12, 0.05, 0.55, 0, 0, 0.1); this.add('spine', -0.2 - 0.14 * q); pitch = -0.2; yaw = 0.2 * q; break; }
      case DO.arms: arm('L', 0, 0.5, 0.05, 0.95, 1.62, 0, 0.1, 0.4); arm('R', 0, 0.44, 0.07, 0.95, 1.7, 0, 0.1, 0.4); break;
      case DO.wave: case DO.bye: arm('R', 0, 0.35, 0.55, 0, 2.05, 0, 0, 0.05); this.add('foreR', 0, 0.35 * sin(T * 8)); break;
      case DO.point: arm('R', 0, 1.25, 0.25, 0, 0.12, 0, 0, 0.2); yaw = 0.3; break;
      case DO.eat: { const q = max(0, sin(T * 0.9 + s * 9)) ** 2; arm('L', 0, 0.42, 0, 0.3, 1.4, 0, 0.1, 0.6); arm('R', 0, 0.45 + 0.35 * q, 0.05, 0.4, 1.45 + 0.65 * q, 0, 0.3 * q, 0.8); pitch = -0.12 + 0.1 * q; break; }
      case DO.lean: arm('L', 0, 0.1, 0.05, 0.3, 0.6); arm('R', 0, 0.1, 0.05, 0.3, 0.6); break;
      case DO.cheer: { const q = abs(sin(T * 5 + s * 6)); arm('L', 0, 2.5, 0.35, 0, 0.35 + 0.3 * q, 0, 0, 0.9); arm('R', 0, 2.6, 0.35, 0, 0.3 + 0.35 * q, 0, 0, 0.9); this.add('spine', 0.08); pitch = 0.15; break; }
      case DO.dance: { const b = T * 4.4 + s * 2, u = sin(b), v = cos(b), h = sin(b * 0.5); this.add('hips', 0, 0.1 * u, 0.22 * h); this.add('chest', 0.05 * v, -0.12 * u, -0.25 * h); arm('L', 0, 1.7 + 0.5 * u, 0.5 + 0.3 * v, 0, 1.1 + 0.4 * u, 0, 0, 0.3); arm('R', 0, 1.7 - 0.5 * u, 0.5 - 0.3 * v, 0, 1.1 - 0.4 * u, 0, 0, 0.3); for (const [S, z] of [['L', 1], ['R', -1]]) { const q = max(0, u * z); this.add('thigh' + S, 0.25 + 0.35 * q); this.add('calf' + S, -0.45 - 0.6 * q); this.add('foot' + S, 0.2 + 0.2 * q); } yaw = 0.3 * h; break; }
      case DO.kick: { const q = p.at || 0, b = max(0, 1 - q / 0.16), f = q < 0.16 ? 0 : max(0, 1 - abs(q - 0.3) / 0.26); this.add('thighR', -0.55 * b + 1.15 * f); this.add('calfR', -0.95 * b); this.add('spine', -0.12 * f); arm('L', 0, 0.7 * f - 0.2, 0.7, 0, 0.4); arm('R', 0, -0.5 * f, 0.55, 0, 0.4); break; }
      case DO.bat: { // crouched over the bat, back lift, drive, follow through. The batter looks to the left of the body.
        const q = p.at ?? 9, e = (x, y) => { const v = min(1, max(0, (q - x) / (y - x))); return v * v * (3 - 2 * v); }, up = p.lift || 0, sw = q < 1.2 ? e(0, 0.17) : 0, end = q < 1.2 ? e(0.17, 0.42) : 0, back = q < 1.2 ? 1 - e(0.75, 1.2) : 0; const m = sw * back, n = end * back;
        for (const S of 'LR') { this.set('thigh' + S, 0.42, (S === 'R' ? -1 : 1) * 0.22, 0); this.set('calf' + S, -0.62); this.set('foot' + S, 0.2); } this.set('hips', -0.18); this.set('spine', -0.3 + 0.1 * n, 0, -0.25 * up * (1 - m) + 0.55 * n); this.set('chest', -0.15, 0, -0.3 * up * (1 - m) + 0.6 * n);
        const u = 0.62 - 0.3 * up * (1 - m) + 0.45 * m + 0.7 * n; arm('L', 0, u, 0.02 - 0.5 * up * (1 - m) + 0.5 * m, 0.42, 0.5 + 0.7 * up * (1 - m) + 0.6 * n, 0, 0, 1.3); arm('R', 0, u, 0.02 + 0.55 * up * (1 - m) - 0.35 * m, 0.42, 0.55 + 0.95 * up * (1 - m) + 0.6 * n, 0, 0, 1.3); this.set('neck', 0.1, 0, 0.55); this.set('head', 0.22, 0, 0); this.jaw(p, T); return a;
      }
      case DO.bowl: { const q = p.at || 0, r = min(1, q / 0.55), th = -0.9 + r * 6.3; arm('R', 0, th, 0.06, 0, 0.08, 0, 0, 0.6); arm('L', 0, 2.4 * (1 - r), 0.1, 0, 0.3); this.add('spine', 0.18 - 0.6 * r); this.add('thighL', 0.7 * sin(r * PI)); this.add('thighR', -0.35 * r); this.add('calfR', -0.4 * r); break; }
      case DO.throw: case DO.serve: { const q = p.at || 0, b = min(1, q / 0.3), f = min(1, max(0, (q - 0.3) / 0.18)); arm('R', 0, 2.7 * b - 1.6 * f, 0.3, 0, 1.4 * b * (1 - f) + 0.2, 0, 0, 0.1); arm('L', 0, 1.6 * b * (1 - f), 0.1, 0, 0.3); this.add('spine', 0.18 * b - 0.4 * f); break; }
      case DO.dig: { const q = max(0, 1 - abs((p.at ?? 9) - 0.12) / 0.25); for (const S of 'LR') { arm(S, 0, 0.72 + 0.4 * q, -0.12, 0.1, 0.12, 0, 0, 1); this.set('thigh' + S, 0.75 - 0.35 * q, (S === 'R' ? -1 : 1) * 0.2); this.set('calf' + S, -1.05 + 0.5 * q); this.set('foot' + S, 0.3 - 0.15 * q); } this.add('spine', -0.32 + 0.15 * q); this.set('neck', 0.22); break; }
      case DO.keep: for (const S of 'LR') { arm(S, 0, 0.85, 0.35, 0, 0.7, 0, 0, 0.05); this.set('thigh' + S, 0.7, (S === 'R' ? -1 : 1) * 0.24); this.set('calf' + S, -1.0); this.set('foot' + S, 0.3); } this.add('spine', -0.28); this.set('neck', 0.25); break;
    }
    if (p.umb) arm('R', 0, 0.5, 0.02, 0.2, 1.5 + 0.03 * id, 0, 0, 1.2);
    if (p.hold === 'strap' && !k) arm('R', 0, 0.42, 0.06, 0.5, 2.05, 0, 0.1, 1.1); // hand on the strap of the bag
    if (p.look !== undefined && p.look !== null) yaw = max(-1.15, min(1.15, p.look));
    p.yaw_ = (p.yaw_ ?? yaw) + (yaw - (p.yaw_ ?? yaw)) * 0.09; a[B.neck * 3 + 2] += p.yaw_ * 0.45; a[B.neck * 3] += pitch * 0.4; a[B.head * 3] += pitch * 0.6; a[B.head * 3 + 2] += p.yaw_ * 0.55; this.jaw(p, T); return a;
  }
  jaw(p, T) { const v = p.voice ?? (p.talk ? p.talk * max(0, 0.45 + 0.35 * sin(T * 17 + p.seed * 60) + 0.35 * sin(T * 11.3)) : 0); this.a[B.jaw * 3] -= v * 0.115; const b = (T + p.seed * 50) % (2.6 + p.seed * 2.4); this.a[B.lid * 3] = b < 0.13 ? -0.42 * sin(b / 0.13 * PI) : 0; }
  /** Angles to matrices (3 rows of 4 per bone) that move the rest mesh. Standing people are set down on their lowest foot. */
  solve(c, k, lift, out, at) {
    const a = this.a, G = this.G, J = c.J, P = c.parent;
    for (let b = 0; b < NB; b++) {
      const cz = cos(a[b * 3]), sz = sin(a[b * 3]), cx = cos(a[b * 3 + 1]), sx = sin(a[b * 3 + 1]), cy = cos(a[b * 3 + 2]), sy = sin(a[b * 3 + 2]), i = b * 12, p = P[b] * 12;
      // Rz * Rx * Ry
      const m0 = cz * cy - sz * sx * sy, m1 = -sz * cx, m2 = cz * sy + sz * sx * cy, m3 = sz * cy + cz * sx * sy, m4 = cz * cx, m5 = sz * sy - cz * sx * cy, m6 = -cx * sy, m7 = sx, m8 = cx * cy;
      if (p < 0) { G[i] = m0; G[i + 1] = m1; G[i + 2] = m2; G[i + 4] = m3; G[i + 5] = m4; G[i + 6] = m5; G[i + 8] = m6; G[i + 9] = m7; G[i + 10] = m8; G[i + 3] = J[0]; G[i + 7] = J[1]; G[i + 11] = J[2]; continue; }
      const q = P[b] * 3, x = J[b * 3] - J[q], y = J[b * 3 + 1] - J[q + 1], z = J[b * 3 + 2] - J[q + 2];
      for (let r = 0; r < 12; r += 4) { const g = G[p + r], h = G[p + r + 1], l = G[p + r + 2]; G[i + r] = g * m0 + h * m3 + l * m6; G[i + r + 1] = g * m1 + h * m4 + l * m7; G[i + r + 2] = g * m2 + h * m5 + l * m8; G[i + r + 3] = g * x + h * y + l * z + G[p + r + 3]; }
    }
    let dy = lift; if (!SEATED.has(k)) { let lo = 9; for (const f of [B.footL, B.footR]) { const i = f * 12 + 4, j = f * 3; lo = min(lo, G[i] * (-0.055) + G[i + 1] * -J[j + 1] + G[i + 3], G[(f + 1) * 12 + 4] * 0.05 + G[(f + 1) * 12 + 5] * -J[(f + 1) * 3 + 1] + G[(f + 1) * 12 + 7]); } dy -= lo; } else dy += c.seat;
    for (let b = 0; b < NB; b++) { const i = b * 12, x = J[b * 3], y = J[b * 3 + 1], z = J[b * 3 + 2]; for (let r = 0; r < 12; r += 4) { const o = at + i + r; out[o] = G[i + r]; out[o + 1] = G[i + r + 1]; out[o + 2] = G[i + r + 2]; out[o + 3] = G[i + r + 3] - (G[i + r] * x + G[i + r + 1] * y + G[i + r + 2] * z) + (r === 4 ? dy : 0); G[i + r + 3] += r === 4 ? dy : 0; } }
  }
}
