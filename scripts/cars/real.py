"""Real car models (Sketchfab, CC BY, see README) made light enough for a car park full of them.
blender -b -P scripts/cars/real.py -- <name> <scene.gltf or .glb> <public/cars> [picture]
Only what can be seen from outside stays; faces are turned outwards; wheels come off as a mesh of their own; three detail levels."""
import bpy, sys, math, struct, json, random, re, time, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
K, SRC, OUT = sys.argv[sys.argv.index('--') + 1:][:3]; PIC = (sys.argv[sys.argv.index('--') + 4:] + [None])[0]; T0 = time.time(); say = lambda *a: print('>>', K, *a, f'{time.time() - T0:.0f}s', flush=True)
PAINT, PLASTIC, GLASS, CHROME, LAMP, DROP = 0, 1, 2, 3, 4, 9
# front: which way the nose points along y; L: real length in metres; tyre: material of the tyres
CAR = {
 'swift': dict(front=-1, L=3.86, tyre='WHEEL_CHROME_PLATED', R=.307, z=(.64, .89), n=(24000, 7000, 1500)), 'city': dict(front=-1, L=4.44, tyre='^ban_', n=(20000, 7000, 1500)), 'punch': dict(front=-1, L=3.827, tyre='EXT_TRYE_GRIP|EXT_TYRE_SIDE', n=(24000, 7000, 1500)),
 'thar': dict(front=-1, L=3.985, n=(24000, 7000, 1500)), 'scorpio': dict(front=1, L=4.456, tyre=r'Material\.01[4567]$', n=(24000, 7000, 1500)), 'fortuner': dict(front=-1, L=4.795, tyre='^tire', n=(26000, 7500, 1600)), 'bullet': dict(front=-1, L=2.105, tyre='^Tyre', n=(16000, 4500, 1000)), 'auto': dict(front=1, L=2.63, n=(8200, 3200, 900)),
}[K]
def kind(m, c, a):
    """What a material is: kind and, if fixed, its colour."""
    has = lambda p: re.search(p, m)
    if K == 'swift':
        if has('Pearl'): return PAINT, (1, 1, 1)
        if has('LIGHTS|LILGHTS'): return (DROP, None) if a < .9 and c[0] < .1 else (LAMP, (.62, .015, .012)) if c[0] > .1 and c[1] < .05 else (LAMP, (.85, .32, .03)) if c[0] > .5 and c[1] < .3 else (CHROME, (.75, .76, .78)) if c[0] > .5 else (PLASTIC, (.02, .02, .022))
        if has('GL') and a < .9: return GLASS, None
        if has('WHEEL_B|WHEEL_REAR'): return PLASTIC, (.025, .025, .027)
        if has('WHEEL_CH|LOCK_CHR|PARTS_CH|PARTS_MI'): return CHROME, (.7, .71, .73)
        return PLASTIC, None
    if K == 'city':
        if has('^material_0|TransLampu|^Material$'): return DROP, None
        if has('^Body$'): return PAINT, (1, 1, 1)
        if has('bodyList1|Kaca'): return GLASS, None
        if has('Chrome'): return CHROME, (.62, .63, .65)
        if has('Lamp'): return LAMP, None
        return PLASTIC, None
    if K == 'punch':
        if has('^INT'): return DROP, None
        if has('COLORBODY$'): return PAINT, (1, 1, 1)
        if has('COLORBODY_2'): return PLASTIC, (.03, .03, .033)
        if has('WINDOW_GLASS|MIRROR$'): return GLASS, None
        if has('DRL_GLASS|TAILLIGHT_GLASS|FOGLIGHT_GLASS|STICKER|NUMBER_PLATE'): return DROP, None
        if has('RED|STOP|TAILIGHT|TAILLIGHT'): return LAMP, (.6, .015, .012)
        if has('INDICATOR'): return LAMP, (.85, .35, .04)
        if has('GLOW'): return LAMP, (.86, .88, .9)
        if has('CHROME|BRAKEMETAL'): return CHROME, None
        return PLASTIC, None
    if K == 'scorpio':
        n = int((re.findall(r'\.(\d+)', m) or ['0'])[0])
        if n in (6, 7, 8, 9, 21): return PAINT, (1, 1, 1)
        if n == 22: return GLASS, None
        if n in (24, 29): return LAMP, (.55, .015, .012)
        if n in (25, 28): return LAMP, (.8, .82, .85)
        if n in (1, 10, 11, 12, 13, 18): return CHROME, (.6, .61, .63)
        return PLASTIC, None
    if K == 'fortuner':
        if has('_int|seat|leather|egg|plastic_1|stitch|glass_decal|indicator_|Material_28|Material_20'): return DROP, None
        if has('carpaint'): return PAINT, (1, 1, 1)
        if has('windows_glass|Material_8'): return GLASS, None
        if has('^r_'): return LAMP, (.6, .015, .012)
        if has('ind_tail'): return LAMP, (.85, .35, .04)
        if has('chrome'): return CHROME, (.72, .73, .75)
        if has('^material$'): return CHROME, (.55, .56, .58)
        return PLASTIC, None
    if K == 'bullet':
        if has('^Glass'): return DROP, None
        if has('Paint'): return PAINT, (1, 1, 1)
        if has('Lens|Bulb'): return LAMP, None
        if has('Chrome|Alum|Spoke|Chain|Reflector|Mirror|Gold|Engine'): return CHROME, None
        return PLASTIC, None
    if K == 'thar':
        n = int((re.findall(r'(\d+)SG', m) or ['0'])[0])
        if n == 41: return GLASS, None
        if n in (8, 9, 12, 13, 14, 37): return LAMP, (.8, .82, .84)
        if n == 42: return LAMP, (.6, .015, .012)
    return PLASTIC, None
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(); bpy.ops.import_scene.gltf(filepath=SRC)
PX = {}
def base(m):
    b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m and m.use_nodes else None
    if not b: return (.5, .5, .5), 1, None
    im = None; s = b.inputs['Base Color']; stack = [l.from_node for l in s.links]; f = tuple(s.default_value[:3])
    while stack:
        n = stack.pop()
        if n.type == 'TEX_IMAGE' and n.image: im = n.image; break
        if n.type == 'MIX' or n.type == 'MIX_RGB': f = next((tuple(i.default_value[:3]) for i in n.inputs if not i.links and i.type == 'RGBA'), f)
        stack += [l.from_node for i in n.inputs for l in i.links]
    if im and im.name not in PX: w, h = im.size; a = np.empty(w * h * 4, 'f4'); im.pixels.foreach_get(a); a = a.reshape(h, w, 4); PX[im.name] = np.where(a > .04045, ((a + .055) / 1.055) ** 2.4, a / 12.92)[:, :, :3]
    return ((1, 1, 1) if im else f), b.inputs['Alpha'].default_value, im
# every triangle: corners, colour, kind, tyre?, uv
P, C, Q, Y, UV, off = [], [], [], [], [], 0; dep = bpy.context.evaluated_depsgraph_get(); used = {}
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    M = o.data; M.calc_loop_triangles(); n = len(M.loop_triangles)
    if not n: continue
    v = np.empty(len(M.vertices) * 3, 'f4'); M.vertices.foreach_get('co', v); v = v.reshape(-1, 3); W = np.array(o.matrix_world); v = v @ W[:3, :3].T + W[:3, 3]
    t = np.empty(n * 3, 'i4'); M.loop_triangles.foreach_get('vertices', t); l = np.empty(n * 3, 'i4'); M.loop_triangles.foreach_get('loops', l); mi = np.empty(n, 'i4'); M.loop_triangles.foreach_get('material_index', mi)
    if np.linalg.det(W[:3, :3]) < 0: t = t.reshape(-1, 3)[:, ::-1].ravel(); l = l.reshape(-1, 3)[:, ::-1].ravel()
    uv = np.zeros((len(M.loops), 2), 'f4')
    if M.uv_layers: u = np.empty(len(M.loops) * 2, 'f4'); M.uv_layers[0].data.foreach_get('uv', u); uv = u.reshape(-1, 2)
    p = v[t].reshape(-1, 3, 3); u = uv[l].reshape(-1, 3, 2); col = np.zeros((n, 3, 3), 'f4'); q = np.zeros(n, 'i4'); y = np.zeros(n, bool)
    for i in np.unique(mi):
        m = M.materials[i] if i < len(M.materials) else None; s = mi == i; f, a, im = base(m); nm = m.name if m else ''; k, fix = kind(nm, f, a); c = np.empty((s.sum(), 3, 3), 'f4'); c[:] = f
        if im is not None and fix is None: I = PX[im.name]; h, w = I.shape[:2]; c = I[(u[s][:, :, 1] % 1 * (h - 1)).astype(int), (u[s][:, :, 0] % 1 * (w - 1)).astype(int)] * np.array(f)
        if fix: c[:] = fix
        col[s] = c; q[s] = k; y[s] = bool(CAR.get('tyre') and re.search(CAR['tyre'], nm)); used[nm] = [used.get(nm, [0])[0] + int(s.sum()), k, [round(float(x), 2) for x in c.reshape(-1, 3).mean(0)]]
    P.append(p); C.append(col); Q.append(q); Y.append(y); UV.append(u)
P, C, Q, Y, UV = map(np.concatenate, (P, C, Q, Y, UV)); s = Q != DROP; P, C, Q, Y, UV = P[s], C[s], Q[s], Y[s], UV[s]
if K in ('thar',) or len(sys.argv) > 99: print('\n'.join(f'   {k[:46]:46} {v}' for k, v in sorted(used.items(), key=lambda q: -q[1][0])))
# metres, nose to +x, y up, standing on the ground
f = CAR['front']; lo, hi = P.reshape(-1, 3).min(0), P.reshape(-1, 3).max(0); k = CAR['L'] / (hi[1] - lo[1]); mid = (lo + hi) / 2; P = np.stack([(P[..., 1] - mid[1]) * f, P[..., 2] - lo[2], (P[..., 0] - mid[0]) * f], -1) * k
say('triangles', len(P), 'size', np.round(P.reshape(-1, 3).max(0) - P.reshape(-1, 3).min(0), 3))
lum = C.mean(1)
if K == 'thar': # one texture sheet for nearly everything: tell materials apart by colour
    r, g, b = lum.T; red = (r > .12) & (g < r * .35); yel = (r > .3) & (g > .3) & (b < r * .4); lite = (lum.min(1) > .35); any_ = Q == PLASTIC; Q[red & any_] = PAINT; C[red & any_] = 1; Q[lite & any_] = CHROME; C[yel & any_] = .02; C[(Q == LAMP) & (P[:, :, 0].mean(1) < -1)] = (.6, .015, .012)
def build(P, C, Q, UV, weld=1e-4):
    n = len(P); key = np.round(P.reshape(-1, 3) / weld).astype('i8'); q = np.repeat(Q, 3); _, i, inv = np.unique(np.c_[key, q, np.round(C.reshape(-1, 3) * (0 if K != 'auto' else 0)).astype('i8')], axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1, 3); ok = (inv[:, 0] != inv[:, 1]) & (inv[:, 1] != inv[:, 2]) & (inv[:, 0] != inv[:, 2]); idx = np.nonzero(ok)[0]; _, j = np.unique(np.sort(inv[ok], 1), axis=0, return_index=True); idx = idx[np.sort(j)]
    m = bpy.data.meshes.new('m'); m.vertices.add(len(i)); m.vertices.foreach_set('co', P.reshape(-1, 3)[i].astype('f4').ravel()); m.loops.add(len(idx) * 3); m.loops.foreach_set('vertex_index', inv[idx].ravel().astype('i4')); m.polygons.add(len(idx)); m.polygons.foreach_set('loop_start', np.arange(0, len(idx) * 3, 3, 'i4')); m.polygons.foreach_set('material_index', Q[idx].astype('i4'))
    for q in range(5): m.materials.append(None)
    a = m.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.c_[C[idx].reshape(-1, 3), np.ones(len(idx) * 3)].astype('f4').ravel()); u = m.uv_layers.new(name='UV'); u.data.foreach_set('uv', UV[idx].astype('f4').ravel()); m.update(calc_edges=True); o = bpy.data.objects.new('m', m); bpy.context.collection.objects.link(o); return o
def cut(o, n):
    have = len(o.data.polygons)
    if have <= n: return o.copy() if False else dup(o)
    d = dup(o); bpy.context.view_layer.objects.active = d; m = d.modifiers.new('d', 'DECIMATE'); m.ratio = n / have; m.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d'); return d
def dup(o): d = bpy.data.objects.new('d', o.data.copy()); bpy.context.collection.objects.link(d); return d
def tris(o):
    M = o.data; M.calc_loop_triangles(); n = len(M.loop_triangles); v = np.empty(len(M.vertices) * 3, 'f4'); M.vertices.foreach_get('co', v); t = np.empty(n * 3, 'i4'); M.loop_triangles.foreach_get('vertices', t); l = np.empty(n * 3, 'i4'); M.loop_triangles.foreach_get('loops', l); q = np.empty(n, 'i4'); M.loop_triangles.foreach_get('material_index', q); c = np.empty(len(M.loops) * 4, 'f4'); M.color_attributes['Col'].data.foreach_get('color', c); u = np.empty(len(M.loops) * 2, 'f4'); M.uv_layers[0].data.foreach_get('uv', u)
    return v.reshape(-1, 3)[t].reshape(-1, 3, 3), c.reshape(-1, 4)[l][:, :3].reshape(-1, 3, 3), q, u.reshape(-1, 2)[l].reshape(-1, 3, 2), l
# wheels: whatever lies inside the four tyres
WH = None
if K == 'auto': AX, R, TZ, TW = None, .2, 0, .1
else:
    if K == 'thar': y = P[:, :, 1].max(1) < .60; w = P[y & (np.abs(P[:, :, 2]).max(1) > .80) & (P[:, :, 1].min(1) < .02)]; g = w.reshape(-1, 3); fr = g[g[:, 0] > 0][:, 0]; bk = g[g[:, 0] < 0][:, 0]; AX = [(fr.min() + fr.max()) / 2, (bk.min() + bk.max()) / 2]; R = .43
    else: g = P[Y].reshape(-1, 3); fr, bk = g[g[:, 0] > 0], g[g[:, 0] < 0]; AX = [(q[:, 0].min() + q[:, 0].max()) / 2 for q in (fr, bk)]; h = (g[:, 1].max() + g[:, 1].min()) / 2; R = CAR.get('R') or h - g[:, 1].min(); P[:, :, 1] += R - h
    d = np.minimum(np.hypot(P[:, :, 0] - AX[0], P[:, :, 1] - R).max(1), np.hypot(P[:, :, 0] - AX[1], P[:, :, 1] - R).max(1)); z = np.abs(P[:, :, 2]); two = K == 'bullet'; g = np.abs(P[Y].reshape(-1, 3)[:, 2]) if Y.any() else np.array([.62, P[..., 2].max() - .02]); zi, zo = (0, .075) if two else (max(.45, g.min() - .02), g.max() + .03); zi, zo = CAR.get('z', (zi, zo)); s = (d < R * 1.015) & (z.min(1) >= zi - (0 if two else .16)) & (z.mean(1) >= zi - (0 if two else .05)) & (z.max(1) <= zo); TZ = 0 if two else (zi + zo) / 2; TW = zo - zi
    one = s & (np.abs(P[:, :, 0].mean(1) - AX[1]) < R) & ((P[:, :, 2].mean(1) > 0) | two); WH = (P[one] - np.array([AX[1], R, TZ]), C[one], Q[one], UV[one]); P, C, Q, UV = P[~s], C[~s], Q[~s], UV[~s]; say('wheel', int(one.sum()), 'of', int(s.sum()), 'axles', np.round(AX, 3), 'r', round(float(R), 3), 'z', round(zi, 2), round(zo, 2))
WS = np.array([[1 / 3] * 3, [.8, .1, .1], [.1, .8, .1], [.1, .1, .8], [.46, .46, .08], [.08, .46, .46], [.46, .08, .46]])
def seen(P, Q, block=None, floor=True):
    """Which triangles can be seen from outside, and from which side."""
    n = len(P); B = BVHTree.FromPolygons(P.reshape(-1, 3).tolist(), np.arange(n * 3).reshape(-1, 3).tolist()); N = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); L = np.linalg.norm(N, axis=1); ok = L > 1e-12; N[ok] /= L[ok][:, None]; M = P.mean(1); rnd = random.Random(4); D = []
    while len(D) < 64:
        v = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized()
        if v.y > -.12 or not floor: D.append(v)
    DN = np.array([d[:] for d in D]); out = np.zeros(n, 'i1')
    for i in np.nonzero(ok)[0]:
        dots = DN @ N[i]; nn = Vector(N[i]); f = g = 0; T = P[i]; big = L[i] > 2.5e-4
        for w in (WS if big else WS[:1]):
          if f or g: break
          a = Vector(w @ T)
          for s in (1, -1):
            e = a + nn * (s * .0015); hits = 0; tried = 0
            for j in np.nonzero(dots * s > .15)[0][:18]:
                tried += 1
                if B.ray_cast(e, D[j], 9)[0] is None:
                    hits += 1
                    if hits >= 3: break
                elif tried >= 12 and not hits: break
            if s > 0: f = hits / max(1, tried)
            else: g = hits / max(1, tried)
        if f or g: out[i] = 1 if f >= g else -1
    return out
def ready(P, C, Q, UV, first, floor=True):
    o = build(P, C, Q, UV); 
    if len(o.data.polygons) > first: o = cut(o, first)
    p, c, q, u, _ = tris(o); say('to look at', len(p)); v = seen(p, q, floor=floor); w = v < 0; p[w] = p[w][:, ::-1]; c[w] = c[w][:, ::-1]; u[w] = u[w][:, ::-1]; s = v != 0; say('kept', int(s.sum()), 'turned', int(w.sum())); return build(p[s], c[s], q[s], u[s])
def level(o, n, ao=True):
    d = cut(o, n); m = d.data; m.set_sharp_from_angle(angle=math.radians(38)); m.polygons.foreach_set('use_smooth', [True] * len(m.polygons)); m.update(); p, c, q, u, l = tris(d); nr = np.array([m.corner_normals[i].vector[:] for i in l]).reshape(-1, 3, 3); return p, nr, c, q, u
def shade(p, nr, B, D):
    k = np.round(np.c_[p.reshape(-1, 3) * 500, nr.reshape(-1, 3) * 4]).astype(int); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); X, N = p.reshape(-1, 3)[i], nr.reshape(-1, 3)[i]; a = np.empty(len(i))
    for j in range(len(i)):
        n = Vector(N[j]); e = Vector(X[j]) + n * .012; s = t = 0
        for d in D:
            w = d.dot(n)
            if w < .1: continue
            t += w; h = B.ray_cast(e, d, .7); g = 1 if h[0] is None else (h[3] / .7) ** 1.0; s += w * (g if d.y > 0 else min(g, max(0, min(1, e.y / -d.y / 1.2))))
        a[j] = s / t if t else 1
    return (.28 + .72 * a)[inv.ravel()].reshape(-1, 3)
def write(fh, L, info):
    for p, nr, c, q, u in L:
        c = np.clip(c, 0, 1); q = np.repeat(q, 3); V = np.empty(len(q), dtype=[('p', '<f4', 3), ('n', 'i1', 4), ('u', '<u2', 2), ('d', 'u1', 4)]); V['p'] = p.reshape(-1, 3); n = nr.reshape(-1, 3); n = n / np.maximum(1e-6, np.linalg.norm(n, axis=1))[:, None]; V['n'][:, :3] = np.round(n * 31) * 4; V['n'][:, 3] = 0; V['u'] = np.round(np.stack([u[..., 0] % 1.00001, 1 - u[..., 1] % 1.00001], -1).reshape(-1, 2).clip(0, 1) * 65535) if K == 'auto' else 0; V['d'][:, 0] = 0 if K == 'auto' else q + 4; V['d'][:, 1:] = np.round(np.sqrt(c.reshape(-1, 3)) * 63) * 4 if K != 'auto' else 255
        X, inv = np.unique(V, return_inverse=True); inv = inv.ravel(); assert len(X) < 65536, len(X); fh.write(struct.pack('<2I', len(X), len(inv)))
        for f in 'pnud': fh.write(X[f].tobytes())
        fh.write(inv.astype('<u2').tobytes()); fh.write(b'\0' * (-(len(inv) * 2) % 4)); info.append((len(X), len(inv) // 3))
n = CAR['n']; body = ready(P, C, Q, UV, 110000) if K != 'auto' else build(P, C, Q, UV); L = [level(body, k) for k in n]; say('levels')
rnd = random.Random(9); D = [Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized() for _ in range(44)]; q0 = L[1][0]; B = BVHTree.FromPolygons(q0.reshape(-1, 3).tolist(), np.arange(len(q0) * 3).reshape(-1, 3).tolist())
for i, (p, nr, c, q, u) in enumerate(L):
    c[q == GLASS] = (.022, .026, .030)
    if K != 'auto': a = shade(p, nr, B, D)[..., None]; c *= a
    L[i] = (p, nr, c, q, u)
say('shaded'); I = []
with open(f'{OUT}/{K}.bin', 'wb') as fh: write(fh, L, I)
if WH is not None:
    w = ready(*WH, 60000, floor=False); WL = [level(w, k) for k in ((5200, 1500, 260) if K != 'bullet' else (6000, 1700, 300))]
    for i, (p, nr, c, q, u) in enumerate(WL): c *= np.where(np.hypot(p[..., 0], p[..., 1]) > 0, .55 + .45 * np.clip((p[..., 2] + TW * .5) / TW * 1.6, 0, 1), 1)[..., None] if K != 'bullet' else 1
    with open(f'{OUT}/wheel_{K}.bin', 'wb') as fh: write(fh, WL, I)
g = L[0][0].reshape(-1, 3); info = dict(L=CAR['L'], W=round(float(np.percentile(np.abs(g[g[:, 1] < g[:, 1].max() * .5][:, 2]), 99.5)) * 2, 3), H=round(float(g[:, 1].max()), 3), r=round(float(R), 3), ax=[round(float(x), 3) for x in AX] if AX else [.95, -.78], tz=round(float(TZ), 3), tw=round(float(TW), 3)); print('INFO', K, json.dumps(info), I, flush=True); json.dump(info, open(f'{OUT}/{K}.json', 'w'))
if PIC:
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    p, nr, c, q, u = L[0]; col = c.copy(); col[q == PAINT] *= np.array([.5, .06, .05]); parts = [(p, col)]
    if WH is not None:
        wp, _, wc, _, _ = WL[0]
        for ax in AX:
            for s in ([1] if K == 'bullet' else [1, -1]): parts.append((wp * np.array([s, 1, s]) + np.array([ax, R, s * TZ]), wc))
    p = np.concatenate([a for a, _ in parts]); c = np.concatenate([b for _, b in parts]); m = bpy.data.meshes.new('v'); v = p.reshape(-1, 3); m.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).tolist(), [], np.arange(len(v)).reshape(-1, 3).tolist()); a = m.color_attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.c_[c.reshape(-1, 3), np.ones(len(v))].astype('f4').ravel()); m.color_attributes.active_color = a; o = bpy.data.objects.new('v', m); bpy.context.collection.objects.link(o)
    s = bpy.context.scene; s.render.engine = 'BLENDER_WORKBENCH'; s.display.shading.light = 'STUDIO'; s.display.shading.color_type = 'VERTEX'; s.display.shading.show_backface_culling = True; s.render.resolution_x = 700; s.render.resolution_y = 430
    for i, (az, e) in enumerate(((35, 16), (215, 16))):
        cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = CAR['L'] * 1.15; co = bpy.data.objects.new('c', cam); s.collection.objects.link(co); d = Vector((math.cos(math.radians(az)) * math.cos(math.radians(e)), math.sin(math.radians(az)) * math.cos(math.radians(e)), math.sin(math.radians(e)))); co.location = Vector((0, 0, info['H'] / 2)) + d * 12; co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); s.camera = co; s.render.filepath = f'{PIC}_{i}.png'; bpy.ops.render.render(write_still=True)
