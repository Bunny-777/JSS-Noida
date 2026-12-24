"""Car bodies from spec.py. python shape.py out_dir"""
import sys, json, numpy as np
sys.path.insert(0, sys.argv[0].rsplit('/', 1)[0].rsplit('\\', 1)[0]); from spec import *
OUT = sys.argv[1]; S2 = 2048
lut = lambda t, x: np.interp(x, [a for a, _ in t], [b for _, b in t])
def smooth(t, n=60, k=3):  # rounded version of a polyline
    x = np.linspace(t[0][0], t[-1][0], n); y = lut(t, x)
    for _ in range(k): y[1:-1] = (y[:-2] + 2 * y[1:-1] + y[2:]) / 4
    return list(zip(x, y))
def half(x0, x1, w, rf, rr, bow, bowr, N):  # outline seen from above, front centre to rear centre: points and outward normals
    nf, nc, ns = N; P = []
    def end(sg, xe, R, b):
        F = w - R; q = [(xe, z) for z in np.linspace(0, F, nf, endpoint=False)] + [(xe - sg * R * (1 - np.cos(a)), F + R * np.sin(a)) for a in np.linspace(0, np.pi / 2, nc)]; return [(x - sg * b * (z / w) ** 2, z) for x, z in q]
    A = end(1, x1, rf, bow); B = end(-1, x0, rr, bowr)[::-1]; xs = np.linspace(A[-1][0], B[0][0], ns + 2)[1:-1]; m, h = (x0 + x1) / 2, (x1 - x0) / 2; P = A + [(x, w) for x in xs] + B
    return np.array([(x, z * (1 - .035 * max(0, abs((x - m) / h) - .45) ** 2 / .3) if abs(z) > w * .6 else z) for x, z in P])
class Mesh:
    def __init__(s): s.v = []; s.n = []; s.uv = []; s.d = []; s.f = []; s.k = 0
    def add(s, v, n, uv, d, f): v = np.asarray(v, float).reshape(-1, 3); m = len(v); s.v.append(v); s.n.append(np.asarray(n, float).reshape(-1, 3)); s.uv.append(np.asarray(uv, float).reshape(-1, 2)); s.d.append(np.tile(d, (m, 1)) if np.ndim(d) == 1 else np.asarray(d)); s.f.append(np.asarray(f, int).reshape(-1, 3) + s.k); s.k += m
    def flat(s, P, col, mat, two=False):  # solid colour polygons: list of quads or triangles; colour and material go into the vertices
        for q in P:
            q = np.asarray(q, float); n = np.cross(q[1] - q[0], q[2] - q[0]); n /= np.linalg.norm(n) + 1e-9; f = [[0, 1, 2]] + ([[0, 2, 3]] if len(q) == 4 else []); s.add(q, np.tile(n, (len(q), 1)), np.zeros((len(q), 2)), [4 + mat, *col], f)
            if two: s.add(q, np.tile(-n, (len(q), 1)), np.zeros((len(q), 2)), [4 + mat, *col], [[a, c, b] for a, b, c in f])
    def grid(s, G, col, mat, wrap=False, flip=False):
        G = np.asarray(G, float); m, n = G.shape[:2]; F = []; c = n if wrap else n - 1
        for i in range(m - 1):
            for j in range(c): a, b, e, d = i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j; F += [[a, b, e], [a, e, d]] if not flip else [[a, e, b], [a, d, e]]
        V = G.reshape(-1, 3); F = np.array(F); N = np.zeros_like(V); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); [np.add.at(N, F[:, i], fn) for i in range(3)]; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; s.add(V, N, np.zeros((len(V), 2)), [4 + mat, *col], F)
    def box(s, a, b, col, mat, r=0): # axis box, corners a < b
        x0, y0, z0 = a; x1, y1, z1 = b; s.flat([[(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], [(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)], [(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)], [(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], [(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)], [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)]], col, mat)
    def save(s, f):
        V = np.concatenate(s.v); N = np.concatenate(s.n); U = np.concatenate(s.uv); D = np.concatenate(s.d); F = np.concatenate(s.f); assert len(V) < 65536
        with open(f, 'ab') as o: b = np.array([len(V), F.size], '<u4').tobytes() + V.astype('<f4').tobytes() + np.round(np.c_[N, np.zeros(len(N))] * 127).astype('i1').tobytes() + np.round(np.clip(U, 0, 1) * 65535).astype('<u2').tobytes() + np.round(np.c_[D[:, :1], np.clip(D[:, 1:], 0, 1) * 255]).astype('u1').tobytes() + F.astype('<u2').tobytes(); o.write(b + bytes(-len(b) % 4))
        return len(V), len(F)
RUB = (.035, .036, .04); GREY = (.55, .57, .6); STEEL = (.72, .74, .77)
# materials: 0 paint (tinted), 1 plastic, 2 glass, 3 chrome, 4 lamp
def uvof(side, v):  # chart 0 side, 1 front, 2 rear, 3 top
    x, y, z = v.T
    if side == 0: p = (SIDE[0] + (x - X0) * K, SIDE[1] + (1.96 - y) * K)
    elif side == 1: p = (FRONT[0] + (ZH - z) * K, FRONT[1] + (1.96 - y) * K)
    elif side == 2: p = (REAR[0] + (z + ZH) * K, REAR[1] + (1.96 - y) * K)
    else: p = (TOP[0] + (x - X0) * K, TOP[1] + (.0 + abs(z)) * K)
    return np.stack(p, 1) / S2
def body(c, m, N, levels):
    x1 = c.get('x1', c['L'] / 2); x0 = c.get('x0', -c['L'] / 2); T = smooth(c['T']); W = c['W'] / 2; rows = []; fs = np.unique(np.r_[np.linspace(0, 1, levels), .06, .97]); nar = c.get('narrow', 0)
    for f in fs:
        i1, i0, iw = (lut(smooth(c[k], 40, 1), f) for k in ('nose', 'tail', 'side')); P = half(x0 + i0, x1 - i1, W - iw, c['rf'], c['rr'], c['bow'], c['bowr'], N); x, z = P.T; y = c['sill'] + (lut(T, x) - c['sill']) * f
        if nar: z = z * (1 - nar / W * np.clip((x - .72) / .1, 0, 1))  # the bonnet of the Thar is narrower than its wings
        rows.append(np.stack([x, y, z], 1))
    G = np.stack(rows); full = lambda G: np.concatenate([G, (G * [1, 1, -1])[:, -2:0:-1]], 1); lower = full(G); h = c['house']; R = smooth(c['R']); HR = []
    hx0, hx1 = h['xr'], h['xf']
    for f in np.r_[np.linspace(0, .9, max(3, levels // 2)), .955, 1.0]:
        g = f if f < .93 else .93 + (f - .93) * .6; ins = 0 if f < .95 else (.012 if f < .99 else .05); P = half(hx0 + (h['Xr'] - hx0) * g + ins, hx1 + (h['Xf'] - hx1) * g - ins, h['w'] + (h['Wt'] - h['w']) * (g ** 1.12) - ins, h['cf'], h['cr'], .10 * (1 - .3 * g), .05, N); x, z = P.T; yb = np.interp(x, *zip(*T)) - .03; yt = np.interp(x, *zip(*R)) - .03; HR.append(np.stack([x, yb + (yt - yb) * (f if f < .99 else 1.03), z], 1))
    house = full(np.stack(HR))
    def shell(G, flip=False):
        r, n = G.shape[:2]; V = G.reshape(-1, 3); F = []
        for i in range(r - 1):
            for j in range(n): a, b, e, d = i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j; F += [[a, e, b], [a, d, e]]
        return V, np.array(F)
    def lid(row, xs, crown, n):  # surface across the car between matching points of both sides
        O = []; 
        for q in xs: O.append([[q[0], q[1] + crown * (1 - t * t) * min(1, q[2] * 1.6), q[2] * t] for t in np.linspace(1, -1, n)])
        O = np.array(O); r, k = O.shape[:2]; F = []
        for i in range(r - 1):
            for j in range(k - 1): a, b, e, d = i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j; F += [[a, e, d], [a, b, e]]
        return O.reshape(-1, 3), np.array(F)
    top = G[-1]; fr = [p for p in top if p[0] >= hx1 - .22]; fr = [np.array([fr[0][0], fr[0][1], .001])] + fr[1:]; bk = [p for p in top if p[0] <= hx0 + .2]; bk = bk[:-1] + [np.array([bk[-1][0], bk[-1][1], .001])]; rt = HR[-1]; rf = [np.array([rt[0][0], rt[0][1], .001])] + list(rt[1:-1]) + [np.array([rt[-1][0], rt[-1][1], .001])]
    S = [shell(lower), shell(house), lid(top, fr, .045 if not nar else .02, 9), lid(top, bk, .02, 5), lid(rt, rf, .035, 9)]
    V = np.concatenate([a for a, _ in S]); o = 0; F = []; tag = []
    for i, (a, f) in enumerate(S): F.append(f + o); tag += [i] * len(f); o += len(a)
    F = np.concatenate(F); tag = np.array(tag); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); key = np.round(V, 3); _, ix = np.unique(key, axis=0, return_inverse=True); ix = ix.ravel(); 
    # smooth shading, but the glass house and the body meet in an edge
    grp = np.where(np.isin(tag, (1, 4)), 1, 0); ids = ix[F] * 2 + grp[:, None]; N_ = np.zeros((ids.max() + 1, 3)); [np.add.at(N_, ids[:, i], fn) for i in range(3)]; N_ /= np.linalg.norm(N_, axis=1, keepdims=True) + 1e-9
    a = abs(fn / (np.linalg.norm(fn, axis=1, keepdims=True) + 1e-12)); chart = np.where(np.isin(tag, (2, 3, 4)), 3, np.where(a[:, 0] > a[:, 2] * 1.0, np.where(fn[:, 0] > 0, 1, 2), 0))
    for ch in range(4):
        q = F[chart == ch]; 
        if not len(q): continue
        i2 = ids[chart == ch]; pr = q.astype(np.int64) * 4_000_000 + i2; u, first, inv = np.unique(pr, return_index=True, return_inverse=True); vi = q.ravel()[first]; m.add(V[vi], N_[i2.ravel()[first]], uvof(ch, V[vi]), [ch, 1, 1, 1], inv.reshape(-1, 3))
    return top, HR
def arch(c, m, seg):  # dark wheel houses behind the openings
    for x in (c['wb'] / 2 + c['off'], -c['wb'] / 2 + c['off']):
        R = c['r'] * 1.17
        for s in (1, -1):
            z1, z0 = s * (c['W'] / 2 - .035), s * (c['W'] / 2 - .42); A = np.linspace(-.35, np.pi + .35, seg); G = [[(x + np.cos(a) * R, c['r'] + np.sin(a) * R, z) for a in A] for z in (z1, z0)]; m.grid(G, (.012, .012, .013), 1, flip=s < 0); m.flat([[(x, c['r'], z0), (x + np.cos(A[i]) * R, c['r'] + np.sin(A[i]) * R, z0), (x + np.cos(A[i + 1]) * R, c['r'] + np.sin(A[i + 1]) * R, z0)][::s] for i in range(seg - 1)], (.012, .012, .013), 1)
def extras(c, m, l):
    W, H, h, r = c['W'] / 2, c['H'], c['house'], c['r']; T = c['T']; x0, x1 = c.get('x0', -c['L'] / 2), c.get('x1', c['L'] / 2); m.box((x0 + .3, c['sill'] - .03, -W + .16), (x1 - .5, c['sill'] + .05, W - .16), (.012, .012, .013), 1)
    for s in (1, -1):  # mirrors
        mx = h['xf'] - .30; my = lut(T, mx) + .07; mz = lut([(0, h['w']), (1, h['Wt'])], .1); 
        if l < 2:
            g = [[(mx + .02 - ux * .11 + (.03 if abs(q) > .5 else 0), my + np.sin(a) * .075 * k + .02, s * (mz + .045 + .10 * (1 + np.cos(a) * k))) for a in np.linspace(0, 2 * np.pi, 13)[:-1]] for ux, k, q in ((-.55, .1, 0), (-.5, .55, 0), (-.25, .88, 0), (.2, 1, 0), (.95, .97, 0))]; m.grid(g, (1, 1, 1), 0 if c.get('spare') is None else 1, wrap=True, flip=s < 0); g2 = g[-1]; cc = np.mean(g2, 0); m.flat([[cc, g2[(i + 1) % 12], g2[i]][:: s] for i in range(12)], (.3, .34, .38), 2); m.box((mx - .05, my - .055, min(s * mz * .97, s * (mz + .09))), (mx + .03, my - .02, max(s * mz * .97, s * (mz + .09))), RUB, 1)
        if c.get('rails') and l < 2: 
            xs = np.linspace(h['Xr'] + .12, h['Xf'] - .12, 9); ry = lambda x: lut(c['R'], x) + .012; zz = s * (h['Wt'] - .075); g = [[(x, ry(x) + (.034 if 0 < i < 8 else -.01) + dy, zz + dz) for dy, dz in ((0, -.016), (.018, -.012), (.018, .012), (0, .016))] for i, x in enumerate(xs)]; m.grid(g, STEEL if c['r'] > .35 else (.1, .1, .11), 3 if c['r'] > .35 else 1, wrap=True, flip=False)
        if c.get('step') and l < 2: m.box((-c['wb'] / 2 + c['off'] + r + .14, c['sill'] - .09, min(s * (W - .12), s * (W + .05))), (c['wb'] / 2 + c['off'] - r - .14, c['sill'] - .05, max(s * (W - .12), s * (W + .05))), (.09, .09, .1), 1)
        if c.get('flare'):
            for x, w in ((c['wb'] / 2 + c['off'], .0), (-c['wb'] / 2 + c['off'], .0)):
                fr = x > 0; zi = s * (W - (.17 if fr else .06)); zo = s * (W + .06); A = np.linspace(-.12 if fr else -.2, np.pi + (.2 if fr else .12), 14 if l == 0 else 8); Ri = r * 1.20; prof = [(Ri, zi), (Ri + .055, zi), (Ri + .05, zo * .985), (Ri + .02, zo), (Ri - .01, zo), (Ri - .012, zi)]; g = [[(x + np.cos(a) * R * 1.07, r + .02 + np.sin(a) * R, z) for R, z in prof] for a in A]; m.grid(g, RUB, 1, wrap=False, flip=s < 0)
    if c.get('flare'):  # front wings, bumpers, spare wheel of the Thar
        for s in (1, -1): m.box((.78, .84, min(s * .69, s * .84)), (1.72, 1.0, max(s * .69, s * .84)), (1, 1, 1), 0)
        m.box((1.76, .50, -.86), (1.98, .72, .86), RUB, 1); m.box((-1.98, .50, -.84), (-1.84, .70, .84), RUB, 1)
    if c.get('spare'):
        a = np.linspace(0, 2 * np.pi, 25)[:-1] if l == 0 else np.linspace(0, 2 * np.pi, 13)[:-1]; R = .37; cy = 1.0; g = [[(xx, cy + np.sin(t) * rr, .06 + np.cos(t) * rr) for t in a] for xx, rr in ((-1.86, R * .9), (-1.90, R), (-2.04, R), (-2.09, R * .9), (-2.085, R * .62), (-2.05, R * .55), (-2.06, .001))]; m.grid(g[:5], RUB, 1, wrap=True, flip=True); m.grid(g[4:], (.32, .33, .35), 3, wrap=True, flip=True)
    if c.get('scoop') and l < 2: g = [[(x, lut(T, x) + y0 + .045 - .02 * abs(t), t * .24) for t in np.linspace(1, -1, 7)] for x, y0 in ((1.62, .005), (1.60, .045), (1.45, .06), (1.15, .012))]; m.grid(g, (1, 1, 1), 0, flip=True); m.flat([[(1.625, lut(T, 1.62) + .035, .2), (1.625, lut(T, 1.62) + .035, -.2), (1.612, lut(T, 1.6) + .078, -.2), (1.612, lut(T, 1.6) + .078, .2)][::-1]], (.02, .02, .022), 1)
def wheel(m, l, kind):  # outer face towards +z, centre at the origin, radius 1, width 0.6
    n = (28, 16, 10)[l]; a = np.linspace(0, 2 * np.pi, n + 1)[:-1]; ring = lambda R, z: [(np.cos(t) * R, np.sin(t) * R, z) for t in a]; rim = .70 if kind == 'road' else .62
    m.grid([ring(rim, -.30), ring(.95, -.31), ring(1, -.24), ring(1, .24), ring(.95, .31), ring(rim + .03, .30), ring(rim, .27)], RUB, 1, wrap=True, flip=False)
    if l == 2: m.grid([ring(rim, .27), ring(.001, .25)], (.42, .43, .45), 3, wrap=True); return
    m.grid([ring(rim, .27), ring(rim - .03, .25), ring(rim - .06, .02)], GREY, 3, wrap=True); m.grid([ring(rim - .06, .02), ring(.001, .02)], (.02, .02, .022), 1, wrap=True); m.grid([ring(.44, .05), ring(.42, .06), ring(.001, .06)], (.33, .33, .34), 3, wrap=True); m.grid([ring(rim, -.25), ring(.001, -.25)], (.02, .02, .02), 1, wrap=True, flip=True)
    k = 5; tw = 2 if kind == 'road' else 1
    for i in range(k * tw):  # spokes with a raised middle
        t = 2 * np.pi * (i // tw) / k + (0 if tw == 1 else (.17 if i % 2 else -.17)); w0, w1 = (.075, .055) if tw == 2 else (.13, .17); R = np.linspace(.12, rim - .02, 4); g = []
        for q, rr in enumerate(R): w = w0 + (w1 - w0) * q / 3; zt = .23 + .03 * np.sin(q / 3 * np.pi); e = (0 if tw == 1 else (.5 if i % 2 else -.5) * .22 * (q / 3 - .5)); g.append([(np.cos(t + e * .4) * rr - np.sin(t + e * .4) * y, np.sin(t + e * .4) * rr + np.cos(t + e * .4) * y, z) for y, z in ((-w, .10), (-w * .8, zt), (0, zt + .015), (w * .8, zt), (w, .10))])
        m.grid(g, STEEL if kind == 'road' else (.46, .47, .5), 3, flip=False)
    m.grid([ring(.17, .15), ring(.16, .27), ring(.001, .28)], (.4, .41, .43), 3, wrap=True)
def tube(m, P, r, col, mat, n=6):
    P = np.array(P, float); G = []
    for i, p in enumerate(P): d = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; d /= np.linalg.norm(d); a = np.cross(d, [0, 1, 0] if abs(d[1]) < .9 else [1, 0, 0]); a /= np.linalg.norm(a); b = np.cross(d, a); rr = r[i] if np.ndim(r) else r; G.append([p + (a * np.cos(t) + b * np.sin(t)) * rr for t in np.linspace(0, 2 * np.pi, n + 1)[:-1]])
    m.grid(G, col, mat, wrap=True, flip=True)
def scooty(m, l):
    n = (18, 12, 8)[l]; el = lambda x, y, ry, rz, p=2.4, c=0: [(x, y + np.sign(np.sin(t)) * abs(np.sin(t)) ** (2 / p) * ry, c + np.sign(np.cos(t)) * abs(np.cos(t)) ** (2 / p) * rz) for t in np.linspace(0, 2 * np.pi, n + 1)[:-1]]; P = (1, 1, 1)
    m.grid([el(-.90, .70, .01, .01), el(-.88, .68, .075, .09), el(-.76, .62, .15, .155), el(-.52, .585, .18, .19), el(-.28, .56, .175, .175), el(-.14, .49, .15, .13), el(-.11, .45, .06, .08), el(-.10, .45, .001, .001)], P, 0, wrap=True, flip=True)  # rear body
    m.grid([el(-.84, .79, .012, .06), el(-.80, .80, .03, .115), el(-.55, .80, .045, .145), el(-.28, .775, .045, .14), el(-.10, .75, .035, .10), el(-.055, .735, .012, .05), el(-.05, .735, .001, .001)], (.03, .028, .028), 1, wrap=True, flip=True)  # seat
    for s in (1, -1): m.flat([[(-.12, .30, s * .17), (.33, .30, s * .17), (.33, .345, s * .17), (-.12, .345, s * .17)][::s]], P, 0)
    m.flat([[(-.14, .345, .17), (.35, .345, .17), (.35, .345, -.17), (-.14, .345, -.17)]], (.07, .07, .075), 1); m.flat([[(-.14, .29, -.17), (.35, .29, -.17), (.35, .29, .17), (-.14, .29, .17)]], RUB, 1)
    sh = [(.33, .30, .15), (.375, .42, .20), (.42, .60, .215), (.455, .78, .19), (.49, .92, .12)]; m.grid([[(x + .075 * (1 - t * t), y, t * w) for t in np.linspace(1, -1, 9)] for x, y, w in sh], P, 0, flip=False); m.grid([[(x + .05 * (1 - t * t) - .02, y, t * w * .99) for t in np.linspace(1, -1, 9)] for x, y, w in sh], (.11, .11, .12), 1, flip=True)
    m.grid([el(.42, 1.0, .012, .10), el(.45, 1.01, .055, .16), el(.52, 1.0, .075, .13), el(.575, .985, .055, .075), el(.59, .98, .001, .001)], P, 0, wrap=True, flip=True); m.grid([[(.578 + .012 * (1 - q * q) + k, .985 + np.sin(t) * .045 * q, np.cos(t) * .066 * q) for t in np.linspace(0, 2 * np.pi, 13)[:-1]] for q, k in ((1, 0), (.7, .006), (.01, .010))], (.95, .97, 1), 4, wrap=True, flip=False)  # headlamp
    tube(m, [(.47, 1.03, -.36), (.50, 1.06, -.2), (.50, 1.06, .2), (.47, 1.03, .36)], .014, (.3, .3, .31), 3); 
    for s in (1, -1):
        tube(m, [(.462, 1.02, s * .37), (.492, 1.05, s * .25)], .02, RUB, 1)
        if l < 2: tube(m, [(.49, 1.06, s * .2), (.47, 1.2, s * .25)], .006, RUB, 1, 5); g = [[(.465 + k, 1.23 + np.sin(t) * .05 * q, s * .26 + np.cos(t) * .065 * q) for t in np.linspace(0, 2 * np.pi, 13)[:-1]] for q, k in ((.01, .03), (.8, .022), (1, 0))]; m.grid(g, RUB, 1, wrap=True, flip=True); m.grid([g[2], [np.mean(g[2], 0)] * 12], (.35, .4, .45), 3, wrap=True, flip=True)
        tube(m, [(.60, .23, s * .06), (.545, .5, s * .055)], .018, (.35, .35, .36), 3)
    fx = .60; m.grid([[(fx + np.cos(t) * .27, .235 + np.sin(t) * .265, z) for z in (.075, .05, 0, -.05, -.075)] for t in np.linspace(.35, 2.55, 9)], P, 0, flip=True); m.grid([[(-.62 + np.cos(t) * .29, .235 + np.sin(t) * .26, z) for z in (.07, 0, -.07)] for t in np.linspace(1.7, 3.0, 6)], RUB, 1, flip=True)
    m.box((-.915, .60, -.075), (-.895, .67, .075), (.75, .03, .03), 4); m.box((-.93, .40, -.09), (-.915, .52, .09), (.9, .9, .88), 1); m.box((.655, .47, -.09), (.665, .53, .09), (.9, .9, .88), 1); tube(m, [(-.35, .25, -.13), (-.60, .24, -.15), (-.86, .30, -.16)], [.02, .045, .05], (.22, .22, .23), 3, 8); m.box((-.55, .18, .05), (-.15, .34, .13), (.2, .2, .21), 1); tube(m, [(-.86, .84, -.10), (-.95, .86, 0), (-.86, .84, .10)], .012, STEEL, 3)
    if l < 2: tube(m, [(-.2, .30, .10), (-.26, .02, .20)], .011, RUB, 1, 5)
import os
info = {}
for k, c in CARS.items():
    f = f'{OUT}/{k}.bin'; open(f, 'wb').close(); x1 = c.get('x1', c['L'] / 2); c['off'] = x1 - c['fo'] - c['wb'] / 2 if k != 'thar' else 0.0; R = []
    for l, (N, lv) in enumerate((((9, 11, 30), 15), ((4, 5, 12), 8), ((2, 3, 4), 4))): m = Mesh(); body(c, m, N, lv); arch(c, m, (18, 10, 6)[l]); extras(c, m, l); R.append(m.save(f))
    info[k] = dict(L=c['L'], W=c['W'], H=c['H'], r=c['r'], ax=[round(c['wb'] / 2 + c['off'], 3), round(-c['wb'] / 2 + c['off'], 3)], tz=round(c['W'] / 2 - (.115 if k != 'thar' else .10), 3), tw=round(.6 * .36 if c['r'] < .33 else .24, 3), off=1 if c['r'] > .33 and k != 'brezza' else 0, eye=[round(c['house']['xf'] - 1.02, 2), round(c['H'] - .30 if c['r'] > .35 else c['H'] - .32, 2)]); print(k, R)
for k in ('road', 'off'):
    f = f'{OUT}/wheel_{k}.bin'; open(f, 'wb').close(); R = []
    for l in range(3): m = Mesh(); wheel(m, l, k); R.append(m.save(f))
    print('wheel', k, R)
f = f'{OUT}/scooty.bin'; open(f, 'wb').close(); R = []
for l in range(3): m = Mesh(); scooty(m, l); R.append(m.save(f))
print('scooty', R); info['scooty'] = dict(L=1.83, W=.7, H=1.16, r=.215, ax=[.60, -.62], tz=0, tw=.1, off=0, eye=[-.42, 1.52]); json.dump(info, open(f'{OUT}/cars.json', 'w'), separators=(',', ':'))
