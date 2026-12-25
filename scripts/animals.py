"""Cows and street dogs for the lane outside the main gate. Run in Blender: blender -b -P scripts/animals.py -- <out folder> [one name]
Bodies are tapered tubes melted into one skin, coloured per corner. Nose towards +x, y up."""
import bpy, sys, math, struct, numpy as np
from mathutils import Vector
A = sys.argv[sys.argv.index('--') + 1:]; OUT = A[0]
def tube(P, seg=14, gap=.45):
    """P: [(x, side, height, radius, flat)] joined by round cones"""
    V, F = [], []
    def ball(c, r, k):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=max(5, seg // 2), radius=1, location=c); o = bpy.context.object; o.scale = (r, r * k, r); return o
    O = []
    for a, b in zip(P, P[1:]):
        n = max(2, int((Vector(a[:3]) - Vector(b[:3])).length / (max(.012, min(a[3], b[3])) * gap)))
        for i in range(n + 1): t = i / n; O.append(ball([a[j] + (b[j] - a[j]) * t for j in range(3)], a[3] + (b[3] - a[3]) * t, (a[4] if len(a) > 4 else 1) * (1 - t) + (b[4] if len(b) > 4 else 1) * t))
    return O
def both(P, *a): return tube(P, *a) + tube([(p[0], -p[1], *p[2:]) for p in P], *a)
def join(O):
    bpy.ops.object.select_all(action='DESELECT')
    for o in O: o.select_set(True)
    bpy.context.view_layer.objects.active = O[0]; bpy.ops.object.join(); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return bpy.context.object
def melt(O, vox, n, smooth=6):
    o = join(O); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; s = o.modifiers.new('s', 'SMOOTH'); s.factor = .6; s.iterations = smooth; bpy.ops.object.modifier_apply(modifier='r'); bpy.ops.object.modifier_apply(modifier='s')
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, n / len(o.data.polygons) / 2); bpy.ops.object.modifier_apply(modifier='d'); return o
def data(o, col):
    M = o.data; M.calc_loop_triangles(); P = np.array([v.co[:] for v in M.vertices]); N = np.array([v.normal[:] for v in M.vertices]); C = np.array([col(p, q) for p, q in zip(P, N)]); T = np.array([t.vertices[:] for t in M.loop_triangles]); return P, N, C, T
def save(k, parts):
    P, N, C, T, n = [], [], [], [], 0
    for p, q, c, t in parts: P.append(p); N.append(q); C.append(c); T.append(t + n); n += len(p)
    P, N, C, T = map(np.concatenate, (P, N, C, T)); Y = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)
    with open(f'{OUT}/{k}.bin', 'wb') as f:
        f.write(struct.pack('<2I', len(P), T.size)); f.write(Y(P).astype('<f4').tobytes()); f.write((np.c_[Y(N), np.zeros(len(N))] * 127).astype('i1').tobytes()); f.write((np.c_[np.clip(C, 0, 1), np.ones(len(C))] * 255).astype('u1').tobytes()); f.write(T.astype('<u2').tobytes())
    print('SAVED', k, len(P), T.size // 3)
def mix(a, b, t): t = max(0, min(1, t)); return [x + (y - x) * t for x, y in zip(a, b)]
def cow(k, lying, skin, dark):
    D = -.50 if lying else 0; H = [(1.0, 0, 1.47 + D, .128, 1), (1.10, 0, 1.40 + D, .125, .95), (1.22, 0, 1.28 + D, .098, .85), (1.31, 0, 1.19 + D, .088, 1.0), (1.345, 0, 1.165 + D, .08, 1.15)]
    B = tube([(-.80, 0, 1.10 + D, .25, 1.0), (-.45, 0, 1.03 + D, .33, 1.05), (0, 0, .98 + D, .36, 1.12), (.38, 0, 1.03 + D, .32, .95), (.60, 0, 1.12 + D, .25, .85)]) + tube([(.30, 0, 1.34 + D, .09, .8), (.47, 0, 1.43 + D, .125, .7), (.60, 0, 1.32 + D, .11, .8)]) + tube([(.55, 0, 1.18 + D, .25, .75), (.82, 0, 1.34 + D, .165, .8), (1.0, 0, 1.46 + D, .13, .85)]) + tube(H) + tube([(.62, 0, .92 + D, .10, .35), (.80, 0, 1.06 + D, .09, .3), (.98, 0, 1.26 + D, .06, .4)]) + tube([(-.98, 0, 1.24 + D, .055), (-1.04, 0, 1.10 + D, .03), (-1.05, 0, .78 + D * .6, .02), (-1.04, .02, .50 + D * .55, .026), (-1.04, .03, .34 + D * .4, .034), (-1.04, .03, .2 + D * .2, .012)]) + both([(.98, .09, 1.50 + D, .035), (.95, .2, 1.49 + D, .05, .45), (.92, .30, 1.44 + D, .02, .5)])
    if lying: B += both([(.45, .2, .42, .13), (.72, .30, .12, .075), (.98, .27, .07, .05)]) + tube([(.98, .27, .07, .05), (.70, .2, .06, .045)]) + tube([(.98, -.27, .07, .05), (1.22, -.30, .06, .045)]) + both([(-.62, .24, .42, .21), (-.30, .44, .22, .12), (-.62, .5, .09, .06), (-.28, .56, .06, .045)])
    else: B += both([(.50, .15, 1.0, .135), (.50, .17, .72, .085), (.51, .17, .48, .06), (.50, .17, .2, .04), (.51, .17, .06, .055)]) + both([(-.66, .15, 1.02, .2), (-.60, .19, .76, .11), (-.74, .19, .50, .058), (-.71, .19, .2, .042), (-.69, .19, .06, .055)]) + tube([(-.42, 0, .70, .09), (-.35, 0, .62, .05)])
    b = melt(B, .022, 5200)
    def col(p, n):
        c = mix(skin, [x * .72 for x in skin], (.5 - n[2]) * .5); g = math.sin(p[0] * 9 + p[2] * 7) * math.sin(p[1] * 11 + p[0] * 4); c = [x * (1 + g * .03) for x in c]
        c = mix(c, dark, (p[0] - 1.30) * 14); c = mix(c, [x * .6 for x in skin], max(0, p[2] - 1.32 - D) * 2.2 if p[0] < .7 else 0)
        if p[2] < .075 and not lying: c = [.09, .08, .075]
        if p[0] < -1 and p[2] < (.5 + D * .5): c = [.12, .10, .09]
        if p[0] > .86 and abs(p[1]) > .17 and n[0] > .2: c = mix(c, [.72, .48, .42], .6)
        return c
    R = [data(b, col)]; h = join(both([(.99, .075, 1.56 + D, .033), (.98, .15, 1.62 + D, .028), (1.01, .185, 1.70 + D, .018), (1.05, .17, 1.77 + D, .007)], 7, 1.1)); R.append(data(h, lambda p, n: mix([.42, .36, .30], [.13, .12, .11], (p[2] - 1.6 - D) * 4)))
    e = join(both([(1.115, .108, 1.425 + D, .019)] * 2, 8, 1)); R.append(data(e, lambda p, n: [.02, .015, .012])); q = join(both([(1.418, .042, 1.185 + D, .013)] * 2, 6, 1)); R.append(data(q, lambda p, n: [.05, .035, .035])); save(k, R)
def dog(k, mode, skin, belly):
    if mode == 'stand':
        B = tube([(-.27, 0, .47, .085), (-.05, 0, .465, .095), (.18, 0, .47, .115, .85), (.28, 0, .52, .085)]) + tube([(.26, 0, .54, .08), (.40, 0, .67, .062)]) + both([(.20, .06, .46, .062), (.21, .075, .30, .032), (.20, .075, .05, .022), (.225, .075, .02, .026)]) + both([(-.26, .055, .46, .078), (-.22, .075, .33, .045), (-.32, .08, .19, .021), (-.30, .08, .04, .02), (-.275, .08, .02, .025)]) + tube([(-.34, 0, .52, .03), (-.44, 0, .62, .022), (-.45, 0, .73, .02), (-.38, 0, .78, .014)]); hx, hz, up = .43, .72, 0
    else: # asleep on its side, legs out
        B = tube([(-.27, 0, .095, .09), (-.05, .01, .10, .10), (.18, 0, .11, .115, .85), (.28, 0, .10, .08)]) + tube([(.26, 0, .10, .075), (.42, .02, .075, .06)]) + tube([(.20, .06, .07, .055), (.27, .22, .035, .03), (.30, .40, .025, .022)]) + tube([(.16, .06, .12, .05), (.14, .22, .06, .03), (.20, .37, .03, .022)]) + tube([(-.25, .05, .08, .075), (-.14, .20, .045, .04), (-.24, .36, .025, .022), (-.20, .42, .022, .022)]) + tube([(-.28, .05, .13, .07), (-.24, .20, .08, .04), (-.34, .35, .03, .022), (-.31, .41, .022, .022)]) + tube([(-.34, 0, .08, .03), (-.46, .10, .03, .022), (-.50, .24, .022, .018)]); hx, hz, up = .47, .07, 1
    B += tube([(hx, 0, hz, .068, .9), (hx + .07, 0, hz - .015, .052, .85), (hx + .165, 0, hz - .045, .03, .85)]); B += both([(hx - .02, .045, hz + .055, .026, .5), (hx - .045, .06, hz + .125, .01, .5)]) if not up else tube([(hx - .02, -.02, hz + .06, .026), (hx - .07, -.05, hz + .09, .012)])
    b = melt(B, .0105, 2800, 5)
    def col(p, n):
        c = mix(skin, belly, -n[2] * .9 + .1 if not up else (p[1] - .08) * 5); g = math.sin(p[0] * 21 + p[2] * 9) * math.sin(p[1] * 27 + p[0] * 13); c = [x * (1 + g * .05) for x in c]; c = mix(c, [.12, .09, .075], (p[0] - hx - .06) * 7)
        if not up and p[2] < .1: c = mix(c, belly, .8)
        return c
    R = [data(b, col)]; R.append(data(join(tube([(hx + .19, 0, hz - .035, .013)] * 2, 7, 1)), lambda p, n: [.02, .02, .02])); R.append(data(join(both([(hx + .055, .04, hz + .022, .0095)] * 2, 7, 1)), lambda p, n: [.02, .013, .01])) if not up else None; save(k, R)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
W = A[1] if len(A) > 1 else ''
if W in ('', 'cow'): cow('cow', 0, [.80, .77, .72], [.16, .14, .135])
if W in ('', 'cow_lying'): cow('cow_lying', 1, [.50, .33, .22], [.10, .075, .065])
if W in ('', 'dog'): dog('dog', 'stand', [.56, .36, .19], [.80, .69, .54]); dog('dog_asleep', 'sleep', [.74, .62, .46], [.86, .80, .70])
