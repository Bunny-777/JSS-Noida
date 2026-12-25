# Fits the joint movements that dump.py read out of the Rocketbox clips to the skeleton in src/world/pose.js.
# python fit.py <folder with .npz> <public/people/people.json> <public/people>
import sys, json, os, numpy as np
src, meta, out = sys.argv[1:4]; ME = json.load(open(meta)); BN = ME['bones']; PA = ME['parent']; BI = {b: i for i, b in enumerate(BN)}; KEEP = [b for b in BN if b not in ('jaw', 'lid')]; FPS = 15
MAP = dict(hips='Pelvis', spine='Spine', chest='Spine2', neck='Neck', head='Head'); CH = dict(hips='Spine', spine='Spine1', chest='Neck', neck='Head', head='HeadNub')
for s in 'LR':
    for a, b, c in [('clav', 'Clavicle', 'UpperArm'), ('up', 'UpperArm', 'Forearm'), ('fore', 'Forearm', 'Hand'), ('hand', 'Hand', 'Finger2'), ('fa', 'Finger2', 'Finger21'), ('fb', 'Finger21', 'Finger22'), ('thigh', 'Thigh', 'Calf'), ('calf', 'Calf', 'Foot'), ('foot', 'Foot', 'Toe0'), ('toe', 'Toe0', 'Toe0Nub')]: MAP[a + s] = s + ' ' + b; CH[a + s] = s + ' ' + c
C = np.array([[0, -1, 0], [0, 0, 1], [-1, 0, 0]], float)  # Blender (facing -y, z up) to the game (facing +x, y up, right +z)
# name in the game: source clip, start and length in seconds (None: all), kind
CL = {}
for g in 'mf':
    CL['walk_' + g] = (g + '_walk_neutral_01', 'gait'); CL['stroll_' + g] = (g + '_walk_stroll_01', 'gait'); CL['run_' + g] = (g + '_run_neutral_01', 'gait')
    CL['talk1_' + g] = (g + '_gestic_talk_neutral_01', 12); CL['talk2_' + g] = (g + ('_gestic_talk_relaxed_02' if g == 'm' else '_gestic_talk_relaxed_01'), 12); CL['talk3_' + g] = (g + '_gestic_talk_excited_01', 12); CL['laugh_' + g] = (g + '_gestic_laugh_loud', 7)
    CL['text_' + g] = (g + '_cell_phone_textmessage', 12); CL['dance_' + g] = (g + '_dancing_neutral', 14); CL['sit_' + g] = (g + '_sit_chair_idle_neutral_01', 14); CL['look_' + g] = (g + '_idle_look_around_02', 'once')
CL.update(cool_m=('m_walk_cool_01', 'gait'), idle1_m=('m_idle_neutral_01', 11), idle2_m=('m_idle_neutral_02', 13), idle3_m=('m_idle_breathe_02', 9), scratch_m=('m_idle_scratch_head_01', 'once'), idle1_f=('f_idle_neutral_02', 10), hair_f=('f_idle_touch_hair_01', 'once'), listen_m=('m_gestic_listen_neutral_02', 12), listen_f=('f_gestic_listen_neutral_01', 12), nod_m=('m_gestic_listen_accept_02', 'once'), shrug_m=('m_gestic_shrug_01', 'once'), call_m=('m_cell_phone_talk_01', 12), dance2_m=('m_dancing_cool', 14), cheer_m=('m_cheer_01', 9), clap_m=('m_claphands_01', 5), wave_m=('m_wave_01', 'once'), drink_m=('m_drink_drinking', 16), sitshrug_m=('m_sit_chair_gestic_shrug_01', 'once'))
nz = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def basis(d, s): d = nz(np.asarray(d, float)); s = np.asarray(s, float); s = nz(s - d * (d @ s)); return np.stack([d, np.cross(s, d), s], 1)
def load(n): z = np.load(f'{src}/{n}.npz'); N = [str(x) for x in z['N']]; R = C @ z['R'].astype(float); P = z['P'].astype(float) @ C.T; return {k: (R[:, i], P[:, i]) for i, k in enumerate(N)}
def loc(D, a, b): return np.median(np.einsum('tji,tj->ti', D[a][0], D[b][1] - D[a][1]), 0)  # where joint b is, seen from joint a: fixed
def near(D, a, v): m = np.einsum('tji,tj->ti', D[a][0], v).mean(0); i = np.argmax(abs(m)); e = np.zeros(3); e[i] = np.sign(m[i]); return e
ALL = {n: load(n) for n in sorted({v[0] for v in CL.values()})}
def fit(g):  # the fixed turn between each source bone and ours, from anatomy: which way a bone points, and about which axis it bends
    J = np.array(ME['who']['m0' if g == 'm' else 'f0']['joints']); names = [n for n in ALL if n[0] == g and 'sit' not in n]; K = {}; idle = ALL[g + '_idle_neutral_0' + ('1' if g == 'm' else '2')]; walk = ALL[g + '_walk_neutral_01']
    def hinge(a, b, sg):
        v = np.zeros(3)
        for n in names: D = ALL[n]; d0 = np.einsum('tij,j->ti', D[a][0], nz(loc(D, a, CHs[a]))); d1 = np.einsum('tij,j->ti', D[b][0], nz(loc(D, b, CHs[b]))); v += np.einsum('tji,tj->ti', D[a][0], np.cross(d0, d1)).sum(0)
        return nz(v * sg)
    CHs = {MAP[b]: CH[b] for b in MAP}
    for b in MAP:
        s, D = MAP[b], idle; d = loc(D, s, CH[b]); sd = b[-1]; z = np.array([0, 0, 1.]); base = b[:-1] if b not in ('hips', 'spine', 'chest', 'neck', 'head') else b
        if base in ('hips', 'spine', 'chest', 'neck'): k = ['hips', 'spine', 'chest', 'neck', 'head']; t = J[BI[k[k.index(base) + 1]]] - J[BI[b]]; lat = D['R Thigh'][1] - D['L Thigh'][1] if base in ('hips', 'spine') else D['R Clavicle'][1] - D['L Clavicle'][1]; s2 = near(D, s, lat); t2 = z
        elif base == 'head': t = [0, 1, 0]; s2 = loc(D, s, 'REye') - loc(D, s, 'LEye'); t2 = z
        elif base == 'clav': t = J[BI['up' + sd]] - J[BI[b]]; s2 = near(D, s, np.tile([0., 1, 0], (len(D[s][0]), 1))); t2 = [0, 1, 0]
        elif base in ('up', 'fore'): t = J[BI[('fore' if base == 'up' else 'hand') + sd]] - J[BI[b]]; h = hinge(sd + ' UpperArm', sd + ' Forearm', 1); s2 = h if base == 'up' else nz(np.mean([np.einsum('tji,tj->ti', ALL[n][s][0], np.einsum('tij,j->ti', ALL[n][sd + ' UpperArm'][0], h)).mean(0) for n in names], 0)); t2 = z
        elif base == 'hand': t = J[BI['fa' + sd]] - J[BI[b]]; s2 = loc(D, s, sd + ' Finger1') - loc(D, s, sd + ' Finger4'); t2 = [1, 0, 0]
        elif base in ('fa', 'fb'): t = J[BI['fb' + sd]] - J[BI['fa' + sd]]; h = hinge(sd + ' Finger2', sd + ' Finger21', 1); s2 = h if base == 'fa' else np.einsum('tji,tj->ti', D[s][0], np.einsum('tij,j->ti', D[sd + ' Finger2'][0], h)).mean(0); t2 = [1 if sd == 'R' else -1, 0, 0]
        elif base in ('thigh', 'calf'): t = J[BI[('calf' if base == 'thigh' else 'foot') + sd]] - J[BI[b]]; h = hinge(sd + ' Thigh', sd + ' Calf', -1); s2 = h if base == 'thigh' else np.einsum('tji,tj->ti', walk[s][0], np.einsum('tij,j->ti', walk[sd + ' Thigh'][0], h)).mean(0); t2 = z
        else:
            hc = np.einsum('tij,j->ti', walk[sd + ' Calf'][0], KC[sd]); s2 = np.einsum('tji,tj->ti', walk[s][0], hc).mean(0); t = J[BI['toe' + sd]] - J[BI[b]] if base == 'foot' else [1, 0, 0]; t2 = z
        if base == 'calf': KC[sd] = s2
        K[b] = basis(d, s2) @ basis(t, t2).T
    # a person at rest looks straight ahead
    G = np.einsum('tij,jk->tik', idle['Head'][0], K['head']); f = G[:, :, 0].mean(0); y = yaw(idle); f = roty(-y) @ f; p = np.arctan2(f[1], np.hypot(f[0], f[2])); c, s = np.cos(-p), np.sin(-p); K['head'] = K['head'] @ np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]]); print(g, 'head pitch taken out', round(np.degrees(p), 1)); return K
KC = {}
roty = lambda a: np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
def yaw(D): v = (D['R Thigh'][1] - D['L Thigh'][1]).mean(0); f = np.cross([0, 1, 0], v); return np.arctan2(-f[2], f[0])
def quat(M):
    m = M.reshape(-1, 3, 3); q = np.empty((len(m), 4)); a = np.stack([1 + m[:, 0, 0] - m[:, 1, 1] - m[:, 2, 2], 1 - m[:, 0, 0] + m[:, 1, 1] - m[:, 2, 2], 1 - m[:, 0, 0] - m[:, 1, 1] + m[:, 2, 2], 1 + m[:, 0, 0] + m[:, 1, 1] + m[:, 2, 2]], 1); k = a.argmax(1); r = np.arange(len(m)); s = np.sqrt(np.maximum(a[r, k], 1e-9)) * 2
    d = {(0, 1): m[:, 0, 1] + m[:, 1, 0], (0, 2): m[:, 0, 2] + m[:, 2, 0], (1, 2): m[:, 1, 2] + m[:, 2, 1], (0, 3): m[:, 2, 1] - m[:, 1, 2], (1, 3): m[:, 0, 2] - m[:, 2, 0], (2, 3): m[:, 1, 0] - m[:, 0, 1]}
    for i in range(4): q[:, i] = np.where(k == i, s / 4, np.choose(k, [d[tuple(sorted((i, j)))] if i != j else s for j in range(4)]) / s)
    return q.reshape(M.shape[:-2] + (4,))
KK = {g: fit(g) for g in 'mf'}; info = {}; buf = []; at = 0
def samp(A, f, wrap):  # values between frames
    n = len(A); i = np.floor(f).astype(int); t = (f - i)[:, None, None] if A.ndim == 3 else (f - i)[:, None]; a, b = (A[i % n], A[(i + 1) % n]) if wrap else (A[np.clip(i, 0, n - 1)], A[np.clip(i + 1, 0, n - 1)])
    if A.ndim == 3: b = np.where((a * b).sum(-1, keepdims=True) < 0, -b, b)
    v = a + (b - a) * t; return nz(v) if A.ndim == 3 else v
for name, (clip, kind) in CL.items():
    D = ALL[clip]; g = name[-1]; K = KK[g]; Y = roty(-yaw(D)); G = {b: Y @ D[MAP[b]][0] @ K[b] for b in KEEP}; Q = []
    for b in KEEP: p = PA[BI[b]]; p = BN[p] if p >= 0 else None; L = G[b] if p is None else np.einsum('tji,tjk->tik', G[p], G[b]); q = quat(L); q[np.r_[False, np.cumsum((q[1:] * q[:-1]).sum(-1) < 0) % 2 == 1]] *= -1; Q.append(q)
    Q = np.stack(Q, 1); O = D['Pelvis'][1] @ Y.T; n = len(Q); extra = {}
    if kind == 'gait':
        fx = ((D['L Foot'][1] - D['Pelvis'][1]) @ Y.T)[:, 0]; n -= 1; Q, k0 = Q[:n], int(np.argmax(fx[:n])); t = np.arange(n + 1) / n; O = O - np.outer(t, O[-1] - O[0]); extra['stride'] = round(float(np.linalg.norm((D['Pelvis'][1][-1] - D['Pelvis'][1][0])[[0, 2]])), 3); extra['time'] = round(n / 30, 3); O = O[:n]; O = O - O.mean(0); N = 32; f = k0 + np.arange(N) * n / N; q = samp(Q, f, True); o = samp(O, f, True); loop = 1
    elif kind == 'once': f = np.arange(0, n - 1e-6, 30 / FPS); q = samp(Q, f, False); O = O - O[0]; o = samp(O, f, False); loop = 0
    else:  # the stretch that ends most like it began, with the join blended
        L = min(int(kind * 30), n - 14); X = np.concatenate([Q.reshape(n, -1), O * 4], 1); best = min((np.abs(X[a] - X[b]).sum() + np.abs((X[a + 3] - X[a]) - (X[b + 3] - X[b])).sum() * 2 if b + 3 < n else 9e9, a, b) for a in range(12, max(13, n - L), 3) for b in range(a + int(L * 0.75), min(n - 1, a + int(L * 1.15)), 3)); e, a, b = best; w = 12; q0 = Q[a:b].copy(); o0 = O[a:b].copy()
        for i in range(w): t = (i + 1) / (w + 1); t = t * t * (3 - 2 * t); k = b - a - w + i; r = Q[a - w + i]; r = np.where((r * q0[k]).sum(-1, keepdims=True) < 0, -r, r); q0[k] = nz(q0[k] * (1 - t) + r * t); o0[k] = o0[k] * (1 - t) + O[a - w + i] * t
        f = np.arange(round((b - a) / 30 * FPS)) * 30 / FPS; q = samp(q0, f, True); o = samp(o0 - o0.mean(0), f, True); loop = 1; extra['join'] = round(float(e), 1)
    k = len(q); info[name] = dict(at=at, n=k, loop=loop, **extra); buf.append(np.concatenate([np.round(q * 32767).reshape(k, -1), np.round(o * 8000)], 1).astype('<i2')); at += k; print(name, k, extra)
B = np.concatenate(buf); B.tofile(out + '/motion.bin'); json.dump(dict(bones=KEEP, fps=FPS, row=B.shape[1], clips=info), open(out + '/motion.json', 'w'), separators=(',', ':')); print(B.shape, os.path.getsize(out + '/motion.bin') // 1024, 'KB')
