"""Paints the four views of every car (spec.py): colour + material code in alpha, and relief. python paint.py out_dir site_dir"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(sys.argv[0]))); from spec import *
from PIL import Image, ImageDraw, ImageFont, ImageChops, ImageFilter
Q = 2; N = 2048 * Q; PAINT, PLASTIC, GLASS, CHROME, LAMP, HOLE = 255, 205, 155, 105, 55, 0
lut = lambda t, x: next((a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) for a, b in zip(t, t[1:]) if x <= b[0]), t[-1][1]) if x > t[0][0] else t[0][1]
font = lambda px: ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', max(8, int(px)))
class Sheet:
    def __init__(s): s.c = Image.new('RGB', (N, N), (255,) * 3); s.m = Image.new('L', (N, N), PAINT); s.h = Image.new('L', (N, N), 128); s.dc, s.dm, s.dh = map(ImageDraw.Draw, (s.c, s.m, s.h))
    def px(s, v, a, b): o = {'side': (SIDE[0] + (a - X0) * K, SIDE[1] + (1.96 - b) * K), 'front': (FRONT[0] + (ZH - a) * K, FRONT[1] + (1.96 - b) * K), 'rear': (REAR[0] + (a + ZH) * K, REAR[1] + (1.96 - b) * K), 'top': (TOP[0] + (a - X0) * K, TOP[1] + b * K)}[v]; return (o[0] * Q, o[1] * Q)
    def smooth(s, P, k):  # rounded corners
        r = (0, .026, .055)[k]; O = []
        for i, b in enumerate(P):
            a, c = P[i - 1], P[(i + 1) % len(P)]; la, lc = math.dist(a, b), math.dist(c, b)
            if la < 1e-6 or lc < 1e-6: continue
            q = min(r, la * .45, lc * .45); p0 = [b[t] + (a[t] - b[t]) / la * q for t in (0, 1)]; p1 = [b[t] + (c[t] - b[t]) / lc * q for t in (0, 1)]; O += [tuple((1 - u) ** 2 * p0[t] + 2 * u * (1 - u) * b[t] + u * u * p1[t] for t in (0, 1)) for u in (0, .25, .5, .75, 1)]
        return O
    def poly(s, v, P, col=None, mat=None, h=None, k=0):
        P = list(P); mid = v in ('front', 'rear') and any(abs(a) < 1e-6 for a, _ in P) and min(a for a, _ in P) > -1e-6
        if mid: i0 = next(i for i in range(len(P)) if abs(P[i][0]) < 1e-6 and abs(P[i - 1][0]) < 1e-6) if sum(abs(a) < 1e-6 for a, _ in P) > 1 else 0; P = P[i0:] + P[:i0]; P = [p for p in P if abs(p[0]) > 1e-6]; P = P + [(-a, b) for a, b in P[::-1]]
        if k: P = s.smooth(P, k)
        for sg in ((1, -1) if v in ('front', 'rear') and not mid else (1,)):
            q = [s.px(v, a * sg, b) for a, b in P]
            if col is not None: s.dc.polygon(q, tuple(int(255 * x) for x in col))
            if mat is not None: s.dm.polygon(q, mat)
            if h is not None: s.dh.polygon(q, h)
    def line(s, v, P, w, col=None, mat=None, h=None, k=0):
        for sg in ((1, -1) if v in ('front', 'rear') else (1,)):
            q = [s.px(v, a * sg, b) for a, b in P]; w_ = max(1, int(w * K * Q))
            for d, x in ((s.dc, tuple(int(255 * i) for i in col) if col is not None else None), (s.dm, mat), (s.dh, h)):
                if x is not None: d.line(q, x, w_, 'curve')
    def circle(s, v, c, r, col=None, mat=None, h=None): s.poly(v, [(c[0] + math.cos(i / 40 * 2 * math.pi) * r, c[1] + math.sin(i / 40 * 2 * math.pi) * r) for i in range(40)], col, mat, h)
    def text(s, v, at, size, t, col, mat=CHROME, h=165):
        f = font(size * K * Q * 1.38); x, y = s.px(v, *at)
        for d, c in ((s.dc, tuple(int(255 * i) for i in col)), (s.dm, mat), (s.dh, h)): d.text((x, y), t, c, f, anchor='mm')
BK = (.055, .056, .06); CH = (.80, .82, .85); GL = (.075, .095, .11); LENS = (.93, .95, .97); RED = (.62, .02, .03); AMB = (.95, .5, .08)
def lamp(s, v, P, k=2, rim=BK):  # housing, then whatever the car adds
    s.poly(v, P, rim, LAMP, 150, k)
def common(s, n, c):
    x1, x0 = c.get('x1', c['L'] / 2), c.get('x0', -c['L'] / 2); off = x1 - c['fo'] - c['wb'] / 2 if n != 'thar' else 0; af, ar = c['wb'] / 2 + off, -c['wb'] / 2 + off; r = c['r']; h = c['house']; T = lambda x: lut(c['T'], x); R = lambda x: lut(c['R'], x)
    # shade towards the ground
    for i in range(24): y = c['sill'] + .02 + i * .012; g = .62 + .38 * i / 24; s.line('side', [(-2.45, y), (2.45, y)], .014, (g, g, g))
    # waist and lower creases
    if n not in ('thar',): yb = lambda x: T(x) - .16; s.poly('side', [(x0 + .05, yb(x0) - .02), (0, yb(0)), (x1 - .5, yb(x1 - .5)), (x1 - .5, yb(x1 - .5) - .035), (0, yb(0) - .05), (x0 + .05, yb(x0) - .07)], None, None, 150); s.poly('side', [(ar + r + .12, .50), (af - r - .1, .46), (af - r - .1, .42), (ar + r + .12, .455)], None, None, 108)
    # doors
    bx = c.get('bx', -.10 if n != 'thar' else -.62); fd = c.get('fd', af - r - .14); rd = c.get('rd', ar + r * .55); yl = c['sill'] + .10; gap = dict(col=(.10, .10, .11), h=70)
    s.line('side', [(fd + .02, T(fd) - .03), (fd, .62), (fd - .03, yl), (bx - .0, yl), (bx, T(bx) + .05)], .009, **gap)
    if n != 'thar': s.line('side', [(bx, yl), (ar + r * 1.28, yl), (rd, .74), (rd - .06, T(rd) - .0)], .009, **gap)
    for q in ([bx + .10] if n == 'thar' else [bx + .10, rd + .20]): s.poly('side', [(q, T(q) - .115), (q + .19, T(q) - .115), (q + .19, T(q) - .085), (q, T(q) - .085)], CH if c.get('clad') == 0 and n != 'swift' else (1, 1, 1), CHROME if c.get('clad') == 0 and n != 'swift' else PAINT, 190, 1)
    s.circle('side', (ar - .06, T(ar) - .15), .07, None, None, 112); s.circle('side', (ar - .06, T(ar) - .15), .064, None, None, 128)
    # side windows
    sl = lambda y0, y1, xb, xt, y: xb + (xt - xb) * (y - y0) / (y1 - y0); yb = lambda x: T(x) + .015; yt = lambda x: R(x) - .085; a0, a1, z0, z1 = c['dlo']; D = [(a0, yb(a0)), (a1, yt(a1))] + [(a1 + (z1 - a1) * i / 8, yt(a1 + (z1 - a1) * i / 8)) for i in range(1, 9)] + [(z0, yb(z0) + c.get('kick', 0))] + [(z0 + (a0 - z0) * i / 8, yb(z0 + (a0 - z0) * i / 8)) for i in range(1, 8)]
    s.poly('side', D, BK, PLASTIC, 118, 2); cx, cy = sum(p[0] for p in D) / len(D), sum(p[1] for p in D) / len(D); s.poly('side', [(cx + (x - cx) * .972, cy + (y - cy) * .925) for x, y in D], GL, GLASS, 112, 2)
    for q, w in [(bx + .0, .09)] + ([(c['qx'], .035)] if 'qx' in c else []): s.line('side', [(q, T(q)), (q - .05, R(q) - .06)], w, BK, PLASTIC, 122)
    s.line('side', [(a0 - .28, yb(a0) - .02), (a0 - .30, yb(a0) + .22)], .03, BK, PLASTIC, 122)
    if n in ('city', 'fortuner'): s.line('side', [(a0 + .02, yb(a0) - .008), (0, yb(0) - .008), (z0, yb(z0) - .008 + c.get('kick', 0))], .014, CH, CHROME, 160)
    # openings for the wheels, with trim
    for q in (af, ar):
        if c.get('clad'): s.circle('side', (q, r + .01), r * (1.33 if n != 'thar' else 1.2), BK, PLASTIC, 165)
        else: s.circle('side', (q, r + .01), r * 1.205, None, None, 160)
    if c.get('clad'): s.poly('side', [(-2.45, 0), (2.45, 0), (2.45, c['sill'] + .10), (-2.45, c['sill'] + .10)], BK, PLASTIC, 150); s.line('side', [(ar + r, c['sill'] + .16), (af - r, c['sill'] + .16)], .012, None, None, 105)
    for q in (af, ar): s.circle('side', (q, r + .01), r * 1.16, BK, HOLE); s.poly('side', [(q - r * 1.16, r), (q + r * 1.16, r), (q + r * 1.16, 0), (q - r * 1.16, 0)], BK, HOLE)
    # windscreen, rear window, wipers
    wb, wt = h['w'], h['Wt']; y0, y1 = T(h['xf']) - .01, R(h['Xf']) - .06; s.poly('front', [(0, y0), (wb - .05, y0), (wt - .055, y1), (0, y1 + .012)], BK, PLASTIC, 120); s.poly('front', [(0, y0 + .055), (wb - .10, y0 + .05), (wt - .10, y1 - .03), (0, y1 - .02)], GL, GLASS, 112); s.line('front', [(.05, y0 + .045), (.55, y0 + .075)], .014, BK, PLASTIC, 170); s.poly('front', [(0, y1 - .02), (.09, y1 - .02), (.06, y1 - .10), (0, y1 - .10)], BK, PLASTIC)
    y0, y1 = T(h['xr']) + .02, R(h['Xr']) - .07; s.poly('rear', [(0, y0), (wb - .09, y0 + .015), (wt - .08, y1), (0, y1 + .012)], BK, PLASTIC, 120, 1); s.poly('rear', [(0, y0 + .035), (wb - .15, y0 + .045), (wt - .13, y1 - .035), (0, y1 - .02)], GL, GLASS, 112, 1); 
    for i in range(6): y = y0 + .06 + (y1 - y0 - .11) * i / 5; s.line('rear', [(0, y), (wt - .15, y)], .003, (.16, .14, .13))
    if n != 'city': s.line('rear', [(0, y0 + .02), (.28, y0 + .05)], .012, BK, PLASTIC, 165)
    # bonnet and boot lines seen from above
    s.line('top', [(h['xf'] + .02, .74), (x1 - .36, .60), (x1 - .17, .34), (x1 - .13, 0)], .010, (.10, .10, .11), h=70); s.poly('top', [(h['xf'], .42), (x1 - .5, .28), (x1 - .5, .245), (h['xf'], .375)], None, None, 160); s.line('top', [(h['xf'] - .05, 0), (h['xf'] - .03, .78)], .05, BK, PLASTIC, 110)
    for z in (.18, .36, .5): s.poly('top', [(h['Xr'] + .15, z), (h['Xf'] - .15, z), (h['Xf'] - .15, z + .02), (h['Xr'] + .15, z + .02)], None, None, 108)
def plate(s, y, yr, w=.25): s.poly('front', [(0, y - .06), (w, y - .06), (w, y + .06), (0, y + .06)], (.93, .93, .91), PLASTIC, 150); s.text('front', (0, y), .062, 'JSS NOIDA', (.05, .05, .06), PLASTIC, 140); s.poly('rear', [(0, yr - .06), (w, yr - .06), (w, yr + .06), (0, yr + .06)], (.93, .93, .91), PLASTIC, 150); s.text('rear', (0, yr), .062, 'JSS NOIDA', (.05, .05, .06), PLASTIC, 140)
def bars(s, z0, z1, y0, y1, n, col=CH, mat=CHROME, w=.016):
    for i in range(n): y = y0 + (y1 - y0) * (i + .5) / n; s.line('front', [(z0, y), (z1, y)], w, col, mat, 175)
def mesh(s, P, k=1, col=(.03, .031, .034)): s.poly('front', P, col, PLASTIC, 105, k)
def swift(s, c):
    mesh(s, [(0, .60), (.40, .615), (.50, .53), (.40, .40), (0, .385)], 2); bars(s, 0, .38, .42, .59, 7, (.10, .10, .11), PLASTIC, .007); s.line('front', [(0, .50), (.45, .52)], .018, CH, CHROME, 175); s.circle('front', (0, .505), .055, CH, CHROME, 185)
    lamp(s, 'front', [(.47, .60), (.60, .705), (.84, .80), (.90, .80), (.90, .64), (.74, .575)], 1); s.circle('front', (.655, .655), .042, LENS, LAMP, 170); s.line('front', [(.54, .625), (.66, .592), (.80, .635)], .014, LENS, LAMP, 175); s.poly('front', [(.76, .70), (.86, .745), (.86, .69), (.77, .655)], AMB, LAMP, 150)
    lamp(s, 'side', [(1.86, .60), (1.70, .60), (1.44, .755), (1.50, .80), (1.86, .74)], 1); s.poly('side', [(1.62, .68), (1.52, .74), (1.60, .755), (1.74, .69)], AMB, LAMP)
    s.poly('front', [(.60, .46), (.80, .50), (.84, .36), (.62, .345)], BK, PLASTIC, 110, 1); s.circle('front', (.71, .415), .035, LENS, LAMP, 165); mesh(s, [(0, .335), (.52, .335), (.56, .275), (0, .27)], 1); plate(s, .405, .60)
    s.poly('rear', [(.50, .92), (.88, .96), (.90, .74), (.66, .70), (.56, .78)], RED, LAMP, 165, 2); s.poly('rear', [(.62, .84), (.86, .86), (.86, .81), (.62, .795)], (.92, .85, .82), LAMP, 175, 1); s.poly('side', [(-1.90, .72), (-1.66, .75), (-1.58, .90), (-1.70, .955), (-1.90, .95)], RED, LAMP, 165, 2); s.line('rear', [(0, .955), (.62, .93), (.55, .70), (.60, .48), (0, .46)], .009, (.1, .1, .11), h=70); s.poly('rear', [(0, .70), (.27, .70), (.27, .52), (0, .52)], None, None, 105, 1); plate(s, .405, .60); s.text('rear', (-.36, .765), .055, 'SWIFT', CH); s.poly('rear', [(0, .40), (.62, .40), (.58, .24), (0, .24)], BK, PLASTIC, 120, 1); s.circle('rear', (0, .80), .045, CH, CHROME, 180); s.line('rear', [(.70, .47), (.80, .48)], .03, RED, LAMP)
def city(s, c):
    s.poly('front', [(0, .665), (.50, .655), (.80, .70), (.80, .665), (.50, .60), (0, .605)], CH, CHROME, 175, 1); mesh(s, [(0, .598), (.47, .595), (.43, .49), (0, .485)], 1); bars(s, 0, .43, .49, .59, 5, (.12, .12, .13), PLASTIC, .006); s.circle('front', (0, .632), .05, (.9, .91, .93), CHROME, 190)
    lamp(s, 'front', [(.48, .60), (.52, .655), (.88, .745), (.90, .62), (.70, .565)], 1)
    for i in range(5): s.circle('front', (.545 + i * .062, .612 + i * .013), .023, LENS, LAMP, 170)
    s.line('front', [(.50, .585), (.70, .575), (.88, .63)], .014, LENS, LAMP, 170); lamp(s, 'side', [(2.16, .56), (1.96, .57), (1.66, .74), (1.74, .775), (2.16, .70)], 1); s.poly('side', [(1.86, .665), (1.74, .735), (1.84, .74), (1.95, .67)], AMB, LAMP); mesh(s, [(0, .37), (.50, .37), (.56, .27), (0, .265)], 1); s.poly('front', [(.60, .44), (.82, .48), (.84, .34), (.66, .32)], BK, PLASTIC, 108, 1); s.circle('front', (.73, .40), .036, LENS, LAMP, 165); s.line('front', [(.60, .315), (.84, .33)], .014, CH, CHROME, 170)
    s.poly('rear', [(.44, .90), (.88, .93), (.90, .77), (.70, .75), (.46, .79)], RED, LAMP, 165, 1); s.poly('rear', [(.48, .845), (.86, .865), (.86, .835), (.48, .815)], (.95, .55, .5), LAMP, 175); s.poly('side', [(-2.24, .77), (-1.94, .78), (-1.80, .90), (-1.96, .955), (-2.24, .94)], RED, LAMP, 165, 1); s.line('rear', [(0, .995), (.62, .985), (.60, .70), (0, .69)], .009, (.1, .1, .11), h=70); s.poly('rear', [(0, .955), (.44, .945), (.44, .925), (0, .93)], CH, CHROME, 170); plate(s, .425, .78); s.text('rear', (.32, .87), .05, 'CITY', CH); s.circle('rear', (0, .885), .042, CH, CHROME, 180); s.poly('rear', [(0, .36), (.70, .36), (.64, .25), (0, .24)], BK, PLASTIC, 118, 1); s.poly('rear', [(.70, .52), (.80, .53), (.80, .40), (.74, .39)], RED, LAMP)
def brezza(s, c):
    mesh(s, [(0, .92), (.44, .92), (.50, .85), (.42, .765), (0, .76)], 1); bars(s, 0, .44, .775, .905, 2, CH, CHROME, .022); s.circle('front', (0, .84), .055, CH, CHROME, 190); lamp(s, 'front', [(.47, .79), (.52, .915), (.86, .955), (.90, .94), (.90, .80), (.72, .765)], 1)
    for z in (.60, .71): s.circle('front', (z, .835), .037, LENS, LAMP, 170)
    for i in range(3): s.line('front', [(.55 + i * .11, .90), (.62 + i * .11, .912)], .02, LENS, LAMP, 175)
    lamp(s, 'side', [(1.90, .775), (1.70, .785), (1.56, .90), (1.60, .955), (1.90, .94)], 1); s.poly('front', [(0, .70), (.62, .70), (.80, .58), (.82, .46), (0, .44)], BK, PLASTIC, 118, 1); mesh(s, [(0, .60), (.50, .60), (.54, .48), (0, .47)], 1, (.02, .02, .022)); s.circle('front', (.69, .565), .038, LENS, LAMP, 165); s.poly('front', [(0, .43), (.46, .43), (.40, .33), (0, .33)], (.62, .64, .66), CHROME, 170, 1); s.poly('front', [(0, .32), (.86, .32), (.86, .2), (0, .2)], BK, PLASTIC)
    s.poly('rear', [(.30, 1.02), (.88, 1.05), (.90, .92), (.66, .90), (.32, .945)], RED, LAMP, 165, 1); s.poly('rear', [(.36, .995), (.84, 1.01), (.84, .98), (.36, .965)], (.96, .6, .55), LAMP, 172); s.poly('side', [(-1.95, .92), (-1.70, .93), (-1.60, 1.02), (-1.72, 1.06), (-1.95, 1.06)], RED, LAMP, 165, 1); s.line('rear', [(0, 1.06), (.66, 1.05), (.62, .60), (0, .59)], .009, (.1, .1, .11), h=70); s.text('rear', (0, .945), .062, 'BREZZA', CH); plate(s, .655, .80); s.poly('rear', [(0, .58), (.88, .60), (.90, .20), (0, .20)], BK, PLASTIC, 140, 1); s.poly('rear', [(0, .40), (.50, .40), (.44, .30), (0, .30)], (.62, .64, .66), CHROME, 170, 1); s.line('rear', [(.66, .50), (.80, .50)], .035, RED, LAMP)
def thar(s, c):
    s.poly('front', [(0, 1.08), (.66, 1.08), (.64, .76), (0, .74)], (.03, .03, .033), PLASTIC, 135)
    for i in range(6): z = .038 + i * .062; s.poly('front', [(z, 1.03), (z + .034, 1.03), (z + .034, .81), (z, .81)], (.006, .006, .007), PLASTIC, 75, 2)
    s.circle('front', (.53, .935), .108, CH, CHROME, 180); s.circle('front', (.53, .935), .092, (.55, .6, .64), LAMP, 160); s.circle('front', (.53, .935), .045, LENS, LAMP, 180); s.circle('front', (.75, .93), .036, AMB, LAMP, 160); s.text('front', (0, 1.055), .035, 'THAR', CH)
    s.circle('front', (.62, .615), .045, LENS, LAMP, 160); plate(s, .62, .60, .23); s.poly('rear', [(.66, 1.06), (.79, 1.06), (.79, .78), (.66, .78)], RED, LAMP, 170, 1); s.poly('rear', [(.69, .95), (.76, .95), (.76, .89), (.69, .89)], (.95, .9, .88), LAMP); s.line('rear', [(.62, 1.12), (.62, .74), (0, .74)], .009, (.1, .1, .11), h=70); s.text('rear', (-.42, .82), .055, 'THAR', CH)
    s.poly('side', [(-1.9, 1.105), (.42, 1.105), (.36, 1.86), (-1.9, 1.86)], (.045, .046, .05), PLASTIC, 128); a0, a1, z0, z1 = c['dlo']; s.poly('side', [(.36, 1.16), (.30, 1.71), (-.54, 1.73), (-.54, 1.16)], GL, GLASS, 105, 2); s.poly('side', [(-.72, 1.19), (-.72, 1.72), (-1.60, 1.71), (-1.62, 1.19)], GL, GLASS, 105, 2); s.text('side', (1.18, .90), .05, 'THAR', CH)
    s.poly('top', [(-2, 0), (.46, 0), (.46, .98), (-2, .98)], (.045, .046, .05), PLASTIC); s.poly('rear', [(0, 1.13), (.84, 1.13), (.74, 1.86), (0, 1.86)], (.045, .046, .05), PLASTIC, 128); s.poly('rear', [(0, 1.22), (.66, 1.22), (.60, 1.70), (0, 1.70)], GL, GLASS, 110, 1); s.poly('front', [(0, 1.76), (.76, 1.74), (.72, 1.90), (0, 1.90)], (.045, .046, .05), PLASTIC)
    for x in (.62, 1.0, 1.5): s.circle('top', (x, .56), .018, BK, PLASTIC, 170)
def scorpio(s, c):
    s.poly('front', [(0, 1.0), (.42, 1.0), (.40, .74), (0, .72)], CH, CHROME, 170, 1); mesh(s, [(0, .985), (.40, .985), (.38, .755), (0, .74)], 1)
    for i in range(5): z = i * .08; s.poly('front', [(z, .98), (z + .022, .98), (z + .022, .76), (z, .75)], CH, CHROME, 185)
    lamp(s, 'front', [(.45, .77), (.44, .985), (.86, 1.02), (.88, .80), (.70, .75)], 1); s.circle('front', (.57, .87), .062, (.7, .74, .78), LAMP, 165); s.circle('front', (.57, .87), .034, LENS, LAMP, 180); s.circle('front', (.73, .885), .05, (.6, .64, .68), LAMP, 165); s.line('front', [(.47, .975), (.84, 1.005)], .018, LENS, LAMP, 178); lamp(s, 'side', [(2.12, .77), (1.96, .78), (1.86, .98), (1.90, 1.02), (2.12, 1.0)], 1, AMB)
    s.poly('front', [(0, .70), (.90, .72), (.90, .30), (0, .30)], (1, 1, 1), PAINT, 150); mesh(s, [(0, .58), (.50, .58), (.46, .43), (0, .42)], 1); s.poly('front', [(.58, .62), (.82, .64), (.82, .46), (.62, .45)], BK, PLASTIC, 108, 1); s.circle('front', (.71, .55), .05, LENS, LAMP, 165); s.poly('front', [(0, .41), (.52, .41), (.46, .33), (0, .33)], (.6, .62, .65), CHROME, 172, 1); plate(s, .64, .84)
    s.poly('rear', [(.70, 1.72), (.79, 1.70), (.89, 1.12), (.89, .84), (.76, .84), (.76, 1.16)], RED, LAMP, 170, 1); s.poly('rear', [(.78, 1.10), (.88, 1.10), (.88, .99), (.78, .99)], (.95, .9, .88), LAMP); s.poly('rear', [(.78, .98), (.88, .98), (.88, .90), (.78, .90)], AMB, LAMP); s.poly('side', [(-2.18, .84), (-2.05, .85), (-2.04, 1.12), (-1.98, 1.66), (-2.06, 1.70), (-2.18, 1.14)], RED, LAMP, 165); s.line('rear', [(.70, 1.72), (.73, 1.15), (.72, .64), (0, .63)], .009, (.1, .1, .11), h=70); s.poly('rear', [(0, 1.01), (.50, 1.01), (.50, .97), (0, .97)], CH, CHROME, 175); s.text('rear', (-.42, .90), .055, 'SCORPIO', CH); s.poly('rear', [(0, .60), (.92, .62), (.92, .30), (0, .30)], BK, PLASTIC, 145, 1); s.line('rear', [(.70, .50), (.84, .50)], .04, RED, LAMP)
def fortuner(s, c):
    s.poly('front', [(0, .965), (.42, .97), (.50, .90), (.42, .70), (0, .68)], CH, CHROME, 172, 1); mesh(s, [(0, .95), (.40, .95), (.47, .895), (.40, .715), (0, .70)], 1); bars(s, 0, .43, .715, .94, 6, (.42, .43, .45), CHROME, .010); s.poly('front', [(0, .875), (.075, .86), (.075, .82), (0, .80)], (.88, .89, .92), CHROME, 190, 1)
    lamp(s, 'front', [(.50, .87), (.53, .955), (.88, 1.01), (.92, 1.0), (.92, .90), (.74, .845)], 1); s.circle('front', (.62, .905), .033, LENS, LAMP, 175); s.circle('front', (.72, .92), .030, LENS, LAMP, 175); s.line('front', [(.53, .875), (.74, .86), (.90, .91)], .014, LENS, LAMP, 175); lamp(s, 'side', [(2.26, .86), (2.0, .875), (1.76, .985), (1.82, 1.03), (2.26, .985)], 1); s.poly('side', [(1.98, .93), (1.84, .985), (1.94, .99), (2.06, .935)], AMB, LAMP)
    s.poly('front', [(.50, .82), (.60, .80), (.86, .60), (.86, .44), (.68, .43), (.60, .60)], BK, PLASTIC, 112, 1); s.circle('front', (.76, .56), .042, LENS, LAMP, 165); s.line('front', [(.52, .80), (.66, .62), (.70, .44)], .022, CH, CHROME, 178); mesh(s, [(0, .56), (.52, .56), (.56, .42), (0, .41)], 1); s.poly('front', [(0, .40), (.62, .40), (.56, .33), (0, .33)], (.6, .62, .65), CHROME, 172, 1); plate(s, .625, .87)
    s.poly('rear', [(.46, 1.105), (.88, 1.15), (.92, 1.02), (.70, .985), (.48, 1.03)], RED, LAMP, 168, 1); s.line('rear', [(.50, 1.065), (.88, 1.085)], .018, (.98, .62, .56), LAMP, 175); s.poly('side', [(-2.36, 1.02), (-2.06, 1.03), (-1.90, 1.11), (-2.05, 1.16), (-2.36, 1.14)], RED, LAMP, 165, 1); s.poly('rear', [(0, 1.09), (.46, 1.09), (.46, 1.045), (0, 1.045)], CH, CHROME, 178); s.text('rear', (0, 1.005), .05, 'FORTUNER', CH); s.line('rear', [(0, 1.14), (.70, 1.13), (.68, .62), (0, .61)], .009, (.1, .1, .11), h=70); plate(s, .625, .87); s.poly('rear', [(0, .46), (.74, .46), (.68, .32), (0, .32)], BK, PLASTIC, 118, 1); s.poly('rear', [(.72, .62), (.84, .64), (.84, .52), (.74, .51)], RED, LAMP)
MORE = dict(swift=dict(dlo=(.66, .10, -1.36, -1.12), bx=-.16, rd=-1.02, kick=.09), city=dict(dlo=(.80, .16, -1.36, -.92), bx=-.13, rd=-1.02, kick=.05, qx=-.98), brezza=dict(dlo=(.68, .26, -1.58, -1.40), bx=-.10, rd=-.98, kick=.03, qx=-1.02), thar=dict(dlo=(.36, .30, -1.6, -1.6), bx=-.62), scorpio=dict(dlo=(.68, .34, -1.92, -1.84), bx=-.16, rd=-1.0, qx=-1.10), fortuner=dict(dlo=(.80, .30, -1.92, -1.62), bx=-.12, rd=-1.08, kick=.05, qx=-1.16))
def one(n):
    c = {**CARS[n], **MORE[n]}; s = Sheet(); common(s, n, c); globals()[n](s, c); s.c.putalpha(s.m); im = s.c.resize((2048, 2048), Image.BOX); im.save(f'{sys.argv[1]}/{n}.png'); im.save(f'{sys.argv[2]}/{n}.webp', quality=86, alpha_quality=100, method=4, exact=True)
    h = s.h.resize((2048, 2048), Image.BOX).filter(ImageFilter.GaussianBlur(1.1)); d = lambda x, y: ImageChops.subtract(ImageChops.offset(h, x, y), ImageChops.offset(h, -x, -y), 1.0, 128); m = Image.merge('RGB', (d(1, 0), d(0, 1), Image.new('L', h.size, 255))); m.save(f'{sys.argv[2]}/{n}-n.webp', lossless=True, method=6); print(n, os.path.getsize(f'{sys.argv[2]}/{n}.webp') // 1024, os.path.getsize(f'{sys.argv[2]}/{n}-n.webp') // 1024, 'KB')
if __name__ == '__main__':
    import multiprocessing as mp
    os.makedirs(sys.argv[2], exist_ok=True)
    with mp.Pool(3) as p: p.map(one, list(CARS))
