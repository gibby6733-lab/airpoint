"""Original blocky cast: rig, sculpted hair, Skia faces, outfits. Engine format: X @Nullholt (CC-BY-4.0).
Red (#d0142c) and gold light are reserved for tags and sounds: nothing in a wardrobe may use them."""
import os, hashlib
import numpy as np, skia
from functools import lru_cache
from ren import *
FN = os.path.join(HERE, '..', 'fonts')
RED = '#c40f26'
def typeface(name, wght=None):
    tf = skia.Typeface.MakeFromFile(os.path.join(FN, name + '.ttf'))
    if wght:
        a = skia.FontArguments(); c = skia.FontArguments.VariationPosition.Coordinates([skia.FontArguments.VariationPosition.Coordinate(int.from_bytes(b'wght', 'big'), wght)]); a.setVariationDesignPosition(skia.FontArguments.VariationPosition(c)); tf = tf.makeClone(a)
    return tf
def canvas(w, h): s = skia.Surface(w, h); return s, s.getCanvas()
def pix(s): a = s.toarray(colorType=skia.kRGBA_8888_ColorType, alphaType=skia.kPremul_AlphaType) if False else np.array(s.makeImageSnapshot().convert(colorType=skia.kRGBA_8888_ColorType, alphaType=skia.kPremul_AlphaType)); return a
def pt(c, a=1.0, w=0, blur=0):
    r, g, b = (int(c[i:i + 2], 16) for i in (1, 3, 5)); p = skia.Paint(AntiAlias=True, Color=skia.Color(r, g, b, int(a * 255)))
    if w: p.setStyle(skia.Paint.kStroke_Style); p.setStrokeWidth(w); p.setStrokeCap(skia.Paint.kRound_Cap); p.setStrokeJoin(skia.Paint.kRound_Join)
    if blur: p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
    return p
def path(d): return skia.Path() if not d else skia.ParsePath.FromSVGString(d) if hasattr(skia, 'ParsePath') else svg(d)
def svg(d):
    p = skia.Path(); t = d.replace(',', ' ').split(); i = 0
    n = {'M': 2, 'L': 2, 'Q': 4, 'C': 6, 'Z': 0}; f = {'M': p.moveTo, 'L': p.lineTo, 'Q': p.quadTo, 'C': p.cubicTo}
    while i < len(t):
        k = t[i]; v = [float(x) for x in t[i + 1:i + 1 + n[k]]]; i += 1 + n[k]
        p.close() if k == 'Z' else f[k](*v)
    return p

# ------------------------------------------------------------------ faces (512 design units)
EXPR = { # brow inner dy, brow outer dy, eye open, pupil size, mouth, cheeks
    'neutral': (0, 0, 1.0, 1.0, 'flat', .25), 'smile': (-6, 2, .92, 1.05, 'smile', .55), 'laugh': (-12, 0, 0, 1, 'laugh', .7), 'shock': (-30, -24, 1.22, .72, 'o', .2),
    'sad': (-20, 12, .86, 1.05, 'frown', .3), 'cry': (-26, 14, .72, 1.1, 'wobble', .6), 'angry': (24, -10, .80, .9, 'grit', .35), 'blink': (0, 0, 0, 1, 'flat', .25), 'suspicious': (12, -4, .55, .95, 'side', .2), 'soft': (-10, 3, .85, 1.05, 'small', .45)}
@lru_cache(4000)
def face(spec, expr='neutral', blink=0.0, talk=0.0, look=(0.0, 0.0), tears=0.0):
    f = dict(spec); K = 2 if HQ else 1; s, c = canvas(512 * K, 512 * K); c.clear(0); c.scale(K, K); bi, bo, op, pu, mo, ch = EXPR[expr]; op *= 1 - blink; iris, brow, lip, blush = f['iris'], f['brow'], f.get('lip', '#8d4a42'), f.get('blush', '#e0705c'); ew = f.get('eye', 1.0); lash = f.get('lash', 0); Y = 268
    for x in (112, 400): c.drawOval(skia.Rect.MakeXYWH(x - 50, 322, 100, 56), pt(blush, ch * .5, blur=16))
    if f.get('wrinkle'):
        for q in (-1, 1): c.drawPath(svg(f'M {256 + q * 142} 316 Q {256 + q * 118} 328 {256 + q * 92} 322'), pt(blush, .45, 5, 1.5)); c.drawPath(svg(f'M {256 + q * 176} 262 L {256 + q * 198} 254'), pt(blush, .4, 4, 1.2))
    if f.get('freckle'):
        r = np.random.default_rng(3)
        for q in (-1, 1):
            for _ in range(7): c.drawCircle(256 + q * (108 + r.uniform(-34, 30)), 326 + r.uniform(-12, 14), r.uniform(2.6, 4.2), pt(f['freckle'], .55))
    for q in (-1, 1):
        x = 256 + q * 92; w, h = 37 * ew, 50 * ew * op
        if op > .12:
            e = skia.Rect.MakeXYWH(x - w, Y - h, 2 * w, 2 * h); c.drawOval(e.makeOutset(3, 4), pt('#2a1a18', .30, blur=3)); c.drawOval(e, pt('#fbf8f4')); c.save(); cp = skia.Path(); cp.addOval(e); c.clipPath(cp, True)
            px, py = x + look[0] * 15 - q * 2, Y + look[1] * 15 + 3; ir = 28 * ew * (.5 + .5 * pu); c.drawCircle(px, py, ir + 2.5, pt('#24130f')); g = skia.Paint(AntiAlias=True, Shader=skia.GradientShader.MakeLinear([skia.Point(px, py - ir), skia.Point(px, py + ir)], [skia.Color(*[int(int(iris[i:i + 2], 16) * .45) for i in (1, 3, 5)]), skia.Color(*[min(255, int(int(iris[i:i + 2], 16) * 1.25)) for i in (1, 3, 5)])])); c.drawCircle(px, py, ir, g)
            c.drawCircle(px, py, ir * .56 * pu, pt('#0e0808')); c.drawCircle(px - 10 * ew, py - 12 * ew, 8.2 * ew, pt('#ffffff', .96)); c.drawCircle(px + 10 * ew, py + 11 * ew, 4 * ew, pt('#ffffff', .6)); c.drawOval(skia.Rect.MakeXYWH(x - w - 4, Y - h - 16, 2 * w + 8, 26), pt('#3a2420', .28, blur=5))
            if tears or expr == 'cry': c.drawOval(skia.Rect.MakeXYWH(x - w * .8, Y + h - 13, w * 1.6, 13), pt('#dff2ff', .85, blur=1.5))
            c.restore(); c.drawPath(svg(f'M {x - w - 1} {Y - h * .25} Q {x - w * .8} {Y - h * 1.12} {x} {Y - h - 1} Q {x + w * .8} {Y - h * 1.12} {x + w + 1} {Y - h * .25}'), pt('#1d110f', 1, 7 + 2 * lash))
            for k in range(2 * lash): c.drawLine(x + q * (w * .86 + k * 2), Y - h * (.62 - .26 * k), x + q * (w + 13), Y - h * (.86 - .3 * k), pt('#1d110f', 1, 4.5))
        elif expr == 'laugh': c.drawPath(svg(f'M {x - w} {Y + 10} Q {x} {Y - 32} {x + w} {Y + 10}'), pt('#1d110f', 1, 9))
        else:
            c.drawPath(svg(f'M {x - w} {Y + 4} Q {x} {Y + 26} {x + w} {Y + 4}'), pt('#1d110f', 1, 8))
            if lash: c.drawLine(x + q * w * .8, Y + 11, x + q * (w + 9), Y + 21, pt('#1d110f', 1, 4.5))
        by = Y - 74 * ew; bw = f.get('browW', 13); c.drawPath(svg(f'M {x - q * 34} {by + bi} Q {x} {by - 11 + (bi + bo) / 2} {x + q * 42} {by + bo + 4}'), pt(brow, 1, bw))
        if tears > 0:
            y1 = Y + 46 + 104 * min(tears, 1); c.drawPath(svg(f'M {x + q * 12} {Y + 44} Q {x + q * 24} {(Y + y1) / 2 + 12} {x + q * 18} {y1}'), pt('#c9e8fb', .60, 9, .8)); c.drawOval(skia.Rect.MakeXYWH(x + q * 18 - 9, y1 - 10, 18, 25), pt('#d8f0ff', .9)); c.drawCircle(x + q * 18 - 3, y1, 3.2, pt('#ffffff'))
    c.drawPath(svg('M 244 330 Q 256 341 268 330'), pt(blush, .75, 6, 1)); M = 392
    if talk > .08:
        w, h = 25 + 9 * (1 - abs(talk - .5)), 5 + 30 * talk; r = skia.Rect.MakeXYWH(256 - w, M - h * .7, 2 * w, 2 * h * .8); mo = None; c.drawOval(r.makeOutset(3, 3), pt(lip)); c.drawOval(r, pt('#47141a')); c.save(); cp = skia.Path(); cp.addOval(r); c.clipPath(cp, True); c.drawOval(skia.Rect.MakeXYWH(256 - w * .7, M + h * .35, w * 1.4, h), pt('#cf6a68')); c.drawRect(skia.Rect.MakeXYWH(256 - w, M - h * .7, 2 * w, h * .36), pt('#fbf6ee')); c.restore()
    P = {'flat': 'M 226 392 Q 256 397 286 392', 'smile': 'M 206 380 Q 256 420 306 380', 'small': 'M 226 388 Q 256 404 286 388', 'frown': 'M 218 404 Q 256 380 294 404', 'side': 'M 226 398 Q 262 394 288 382', 'wobble': 'M 212 402 Q 228 382 244 394 Q 256 402 268 394 Q 284 382 300 402'}
    if mo in P: c.drawPath(svg(P[mo]), pt(lip if mo != 'flat' else lip, 1, 8.5))
    elif mo == 'laugh': d = 'M 196 372 Q 256 388 316 372 Q 306 442 256 442 Q 206 442 196 372 Z'; c.drawPath(svg(d), pt('#47141a')); c.save(); c.clipPath(svg(d), True); c.drawOval(skia.Rect.MakeXYWH(214, 412, 84, 50), pt('#cf6a68')); c.drawRect(skia.Rect.MakeXYWH(196, 368, 120, 25), pt('#fbf6ee')); c.restore(); c.drawPath(svg(d), pt(lip, 1, 6))
    elif mo == 'o': c.drawOval(skia.Rect.MakeXYWH(232, 372, 48, 60), pt(lip)); c.drawOval(skia.Rect.MakeXYWH(237, 378, 38, 49), pt('#3c1016')); c.drawOval(skia.Rect.MakeXYWH(243, 406, 26, 18), pt('#b9595a'))
    elif mo == 'grit': r = skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(212, 378, 88, 32), 13, 13); c.drawRRect(r, pt('#fbf6ee')); [c.drawLine(x, 380, x, 408, pt('#b9a9a0', 1, 3)) for x in (234, 256, 278)]; c.drawLine(214, 394, 298, 394, pt('#b9a9a0', 1, 3)); c.drawRRect(r, pt('#5a2224', 1, 6))
    if f.get('stache'): c.drawPath(svg('M 256 352 C 292 330 338 344 366 374 C 338 398 288 396 256 376 C 224 396 174 398 146 374 C 174 344 220 330 256 352 Z'), pt(f['stache']))
    return LIB.addtex(pix(s))

# ------------------------------------------------------------------ sculpted hair (head centred, half extents HX,HY,HZ)
HX, HY, HZ = .235, .225, .215
def shell(p, t=.034, line=.085, side=.02, back=-.16, k=.03):
    """Scalp volume with the face carved out: line=hairline height, side=how far hair reaches forward at the cheeks."""
    d = sd_box(p, (0, .012, -.006), (HX + t, HY + t * .9, HZ + t * .8), .125); x, y, z = p[..., 0], p[..., 1], p[..., 2]
    face_ = np.maximum(np.maximum(side - z, y - line), np.abs(x) - 1); d = smax(d, -face_, k); return smax(d, back - y, k)
def locks(p, d, L, k=.018):
    for a, b, r0, r1 in L: d = smin(d, sd_cap(p, a, b, r0, r1), k)
    return d
def curve(pts, r, n=5):
    q = np.array(pts, float); t = np.linspace(0, len(q) - 1, n * (len(q) - 1) + 1); i = np.minimum(t.astype(int), len(q) - 2); f = (t - i)[:, None]; g = lambda j: q[np.clip(j, 0, len(q) - 1)]
    c = .5 * (2 * g(i) + (g(i + 1) - g(i - 1)) * f + (2 * g(i - 1) - 5 * g(i) + 4 * g(i + 1) - g(i + 2)) * f ** 2 + (3 * g(i) - g(i - 1) - 3 * g(i + 1) + g(i + 2)) * f ** 3); rr = np.interp(t, np.linspace(0, len(q) - 1, len(r)), r); return [(c[j], c[j + 1], rr[j], rr[j + 1]) for j in range(len(c) - 1)]
def h_bob(p):
    d = shell(p, .036, .10, -.02, -.235); L = []
    for i, x in enumerate(np.linspace(-.19, .19, 8)): dy = [.095, .078, .105, .082, .10, .075, .10, .085][i]; L += curve([(x * .85, .235, .12), (x * 1.0, .17, .225), (x * 1.08 + .008 * (-1) ** i, dy, .243)], (.036, .036, .012))
    for q in (-1, 1):
        for j, z in enumerate((.12, .05, -.03, -.11, -.18)): L += curve([(q * .22, .16, z), (q * .268, -.02, z + .01), (q * .262, -.17, z + .014), (q * (.232 if j % 2 else .285), -.268 + .018 * (j % 3), z + .02)], (.05, .05, .045, .014))
    for i, x in enumerate(np.linspace(-.2, .2, 7)): L += curve([(x, .1, -.22), (x * 1.05, -.08, -.248), (x * 1.08, -.255 + .02 * (i % 2), -.225)], (.05, .052, .018))
    return locks(p, d, L)
def h_messy(p):
    d = shell(p, .034, .10, .02, -.10); L = []; r = np.random.default_rng(11)
    for x, tx, ty, r0 in ((-.17, -.24, .06, .05), (-.10, -.15, .035, .052), (-.02, -.045, .07, .054), (.06, .085, .045, .052), (.13, .19, .075, .05), (.18, .245, .03, .042)): L += curve([(x, .25, .05), (x * .9 + .03, .235, .2), (tx, ty, .258)], (r0, r0, .010))
    for i in range(16): a = i * 2.4; q = np.sqrt((i + .5) / 16) * .19; x, z = q * np.cos(a), q * np.sin(a) - .03; u = np.array([np.cos(a + .7), .55 + .3 * r.random(), np.sin(a + .7) * .8]) * (.060 + .030 * r.random()); L += curve([(x, .205, z), np.array([x, .222, z]) + u * .5, np.array([x, .205, z]) + u], (.066, .046, .009))
    for q in (-1, 1): L += curve([(q * .235, .08, .06), (q * .262, -.03, .075), (q * .243, -.09, .085)], (.034, .028, .008))
    for x in np.linspace(-.18, .18, 6): L += curve([(x, .02, -.23), (x * 1.1, -.1, -.262), (x * 1.18, -.165, -.27)], (.05, .04, .009))
    return locks(p, d, L)
def h_part(p):
    d = shell(p, .026, .125, -.005, -.13); L = []
    for i in range(9): z = .19 - i * .045; L += curve([(-.13, .225, z * .95), (.0, .243, z + .010), (.14, .222, z + .008), (.245, .12, z - .01)], (.028, .040, .038, .020))
    for i in range(6): z = .17 - i * .06; L += curve([(-.13, .243, z), (-.21, .215, z), (-.255, .10, z - .01)], (.020, .028, .016))
    for q in (-1, 1): L += curve([(q * .24, .1, .05), (q * .25, -.05, .06)], (.022, .010))
    return locks(p, d, L, .012)
def h_tied(p):
    d = shell(p, .030, .115, -.015, -.17); L = []
    for i, x in enumerate(np.linspace(-.17, .17, 7)): L += curve([(x * .9, .135, .222), (x * 1.0, .245, .13), (x * .8, .262, -.06), (x * .3, .16, -.24)], (.018, .034, .034, .022))
    L += curve([(0, .15, -.24), (.02, .10, -.33), (.03, -.05, -.345), (.0, -.21, -.29)], (.05, .072, .062, .012)); L += curve([(-.17, .15, .215), (-.245, .03, .19), (-.25, -.10, .165)], (.018, .015, .006)); L += curve([(.18, .14, .21), (.25, .05, .18), (.262, -.05, .16)], (.016, .013, .005)); return locks(p, d, L)
def h_bun(p):
    d = shell(p, .034, .11, .0, -.13); d = smin(d, np.linalg.norm((p - np.array([0, .325, -.045])) / np.array([1, .86, 1]), axis=-1) - .115, .02); L = []
    for i in range(12): a = i * np.pi / 6; L += curve([(.235 * np.cos(a), .12, .225 * np.sin(a) - .005), (.20 * np.cos(a), .235, .19 * np.sin(a) - .01), (.07 * np.cos(a), .275, .07 * np.sin(a) - .04)], (.020, .036, .02))
    for i in range(6): a = i * np.pi / 3; L += curve([(.11 * np.cos(a), .30, .11 * np.sin(a) - .045), (.085 * np.cos(a + .6), .39, .085 * np.sin(a + .6) - .045), (.0, .425, -.045)], (.026, .034, .02))
    return locks(p, d, L, .012)
def h_baker(p): d = shell(p, .020, .10, -.03, -.12); return locks(p, d, sum([curve([(q * .235, .06, .03), (q * .245, -.07, .045)], (.028, .016)) for q in (-1, 1)], []))
HAIR = dict(bob=h_bob, messy=h_messy, part=h_part, tied=h_tied, bun=h_bun, baker=h_baker)
@lru_cache(None)
def hair(n):
    cell = .0085 if HQ else .011; import inspect; k = hashlib.md5((''.join(inspect.getsource(f) for f in (HAIR[n], shell, locks, curve)) + str(cell)).encode()).hexdigest()[:10]; f = os.path.join(TMP, f'hair_{n}_{k}.npz')
    if os.path.exists(f): z = np.load(f); return z['P'], z['N'], z['U']
    P, N, U = nets(HAIR[n], (-.38, -.36, -.42), (.38, .48, .36), cell); np.savez(f + '.tmp.npz', P=P, N=N, U=U); os.replace(f + '.tmp.npz', f); return P, N, U

@lru_cache(None)
def headmesh():
    P, N, U = rbox(2 * HX, 2 * HY, 2 * HZ, .105, 9 if HQ else 7); U = U.copy(); U[..., 0] = P[..., 0] / (2 * HX) + .5; U[..., 1] = P[..., 1] / (2 * HY) + .5; U[N[..., 2].min(1) < .12] = 0; return P, N, U

# ------------------------------------------------------------------ cast
CAST = {
 'kid': dict(h=.80, skin='#e2ab86', hair='bob', hc='#1f1715', hc2='#46332c', face=dict(iris='#5c7a4c', brow='#2c1d1a', eye=1.10, lash=1, freckle='#a8623f'), top='sweater', c1='#1f8f86', c2='#126059', leg='#39405a', shoe='#6b4a35', belly=1.12, tag=True, pad=True),
 'theo': dict(h=1.03, skin='#d79f79', hair='messy', hc='#3f281a', hc2='#735039', face=dict(iris='#6d4a2c', brow='#4a2a1b', eye=1.0, browW=15), top='shirt', c1='#6d7446', c2='#39402a', coat='#25314f', leg='#4a5670', shoe='#d8d2c6'),
 'collector': dict(h=1.17, skin='#e6c4ad', hair='part', hc='#a9adb4', hc2='#e3e6ea', face=dict(iris='#7e93a4', brow='#8b8f96', eye=.86, wrinkle=1, blush='#c08a78'), top='vest', c1='#3b3f47', c2='#2b2e35', coat='#7b7f86', long=True, leg='#33363d', shoe='#1f1d1f', glasses='#b9bdc4'),
 'mom': dict(h=1.06, skin='#dfa881', hair='tied', hc='#35271f', hc2='#66503f', face=dict(iris='#5c7a4c', brow='#46291d', eye=.98, lash=2, lip='#a4524c'), top='tee', c1='#8fa3c4', c2='#6f83a6', apron='#e6e0d4', leg='#4b4f63', shoe='#eeeae2'),
 'bell': dict(h=.92, skin='#80594a', hair='bun', hc='#d9d5d0', hc2='#fbf9f6', face=dict(iris='#4a3426', brow='#cfc9c2', eye=.92, lash=1, wrinkle=1, lip='#6d3432', blush='#a04b3c'), top='cardigan', c1='#a493cb', c2='#7d6ba8', skirt='#5b5570', leg='#7a6a72', shoe='#3b3340', glasses='#d9d2c4'),
 'baker': dict(h=1.05, skin='#edbd9b', hair='baker', hc='#8f8074', hc2='#b9aa9c', face=dict(iris='#5a87a8', brow='#7d6e62', eye=.92, stache='#7d6e62', browW=17, blush='#d9694f'), top='chef', c1='#f1ede4', c2='#cfc9bc', apron='#8d9db0', leg='#5c5f68', shoe='#3a3030', belly=1.32, hat=True)}
NAMES = dict(kid='The Girl', theo='Theo', collector='The Collector', mom='Mom', bell='Mrs. Bell', baker='The Baker')

@lru_cache(None)
def panel(w, h, d, flare, a0, a1, th=.022, n=40, m=10):
    """Curved cloth shell around the body: rounded-rectangle section from angle a0 to a1 (deg, 0=front), flaring downward."""
    a = np.radians(np.linspace(a0, a1, n)); v = np.linspace(0, 1, m); A, V = np.meshgrid(a, v, indexing='ij'); e = .42; sx, cz = np.sin(A), np.cos(A); k = 1 + flare * (1 - V) ** 1.4; fold = 1 + .035 * flare * 3 * np.cos(A * 9) * (1 - V) ** 2; q = lambda t: np.stack([np.sign(sx) * np.abs(sx) ** e * (w / 2 + t) * k * fold, (V - 1) * h, np.sign(cz) * np.abs(cz) ** e * (d / 2 + t) * k * fold], -1)
    o, i = q(th), q(0); nr = norm(np.cross(np.gradient(o, axis=0), np.gradient(o, axis=1))); nr *= np.sign((nr * np.stack([sx, 0 * sx, cz], -1)).sum(-1).mean()) or 1; U = np.stack([A, V], -1); g = [grid(o, nr, U), grid(i, -nr, U)]
    for s_, nn in ((np.s_[0], -1), (np.s_[-1], 1)): t = norm(o[s_] - o[1 if nn < 0 else -2]); g.append(grid(np.stack([i[s_], o[s_]]), np.stack([t, t]), np.zeros((2, m, 2))))
    g.append(grid(np.stack([i[:, 0], o[:, 0]]), np.tile([0, -1., 0], (2, n, 1)), np.zeros((2, n, 2)))); return join(*g)
TAGPOLY = ((-.05, -.08), (.05, -.08), (.05, .05), (.025, .08), (-.025, .08), (-.05, .05))
def tag(M, s=1.0):
    """Red debt tag hanging from its eyelet at the origin of M."""
    r = mat(RED, rough=.55, pat='paper', ps=60, rgb2='#9c0a1c'); X = M @ S(s); return [(prism(TAGPOLY, .008), r, X @ T(0, -.085, 0)), (torus(.011, .0045, 18, 8), mat('#d8d2c6', metal=.6, rough=.3), X @ T(0, -.028, .005) @ RX(90)), (tube([(0, -.026, .006), (.012, .0, .012), (0, .022, .0)], .0032, 6), mat('#d9cdb4', rough=.9), X)]
GOLD = (3.4, 1.42, .20)
def jar(M, s=1.0, glow=1.0, lid=True, phase=0.0):
    """Sound jar. Returns instances and the light it throws."""
    X = M @ S(s); g = mat('#f4fbff', kind=1, rough=.06, spec=.8); pr = ((.0, .0), (.075, .0), (.092, .012), (.096, .04), (.096, .165), (.088, .195), (.066, .215), (.064, .24)); o = [(lathe(pr, 36), g, X)]
    o += [(torus(.066, .006, 32, 8), mat('#e8f2f4', rough=.1, spec=.9, coat=1), X @ T(0, .218, 0))]
    if lid: o += [(cyl(.071, .034, 36), mat('#8d9299', metal=1, rough=.32, pat='brushed', ps=30), X @ T(0, .252, 0)), (cyl(.058, .006, 32), mat('#a9aeb4', metal=1, rough=.25), X @ T(0, .271, 0))]
    if glow > 0:
        e = np.array(GOLD) * glow; o += [(ball(.074, .088, .074), mat('#000000', emit=tuple(e * .55), kind=2, ps=phase), X @ T(0, .108, 0)), (ball(.034, .040, .034), mat('#000000', emit=tuple(e * 1.1), kind=2, ps=phase + 3), X @ T(0, .104, 0))]
        for i in range(5): a = phase * .6 + i * 1.257; o.append((ball(.0055, n=8), mat('#000000', emit=tuple(e * 1.6)), X @ T(.05 * np.sin(a), .06 + .10 * (.5 + .5 * np.sin(a * 1.7 + i)), .05 * np.cos(a * 1.3))))
    return o, [(*(X @ np.array([0, .12, 0, 1]))[:3], 2.6 * s, *(np.array((1.0, .47, .10)) * .30 * glow * s), 0)]
def notepad(M, text=None):
    ink = LIB.key.setdefault(('pad', text), None)
    if ink is None:
        K = 2 if HQ else 1; s, c = canvas(300 * K, 400 * K); c.scale(K, K); c.clear(skia.Color(245, 241, 230)); [c.drawLine(18, y, 282, y, pt('#a9bccb', .7, 2)) for y in range(84, 390, 40)]
        if text: f = skia.Font(typeface('Caveat', 700), 128); c.drawString(text, 150 - f.measureText(text) / 2, 232, f, pt('#26242c'))
        ink = LIB.key[('pad', text)] = LIB.addtex(pix(s))
    o = [(rbox(.15, .20, .022, .006), mat('#3d3a44', rough=.5, pat='leather', ps=50), M), (rbox(.138, .186, .02, .003), mat('#efe9da', rough=.8), M @ T(0, 0, .006)), (quad(.138, .186), mat('#ffffff', rough=.85, spec=.2, tex=ink), M @ T(0, 0, .0166))]
    return o + [(torus(.012, .0028, 14, 6), mat('#c5c9cf', metal=1, rough=.25), M @ T(x, .098, .006) @ RZ(90)) for x in np.linspace(-.055, .055, 7)]

def limb(X, l1, l2, w, bend, m1, m2, joint, axis=1, w2=None):
    """Two segment limb hanging along -Y from X. Returns instances and the end matrix."""
    w2 = w2 or w; o = [(rbox(w, l1 + w * .55, w * 1.04, w * .36), m1, X @ T(0, -l1 / 2, 0))]; E = X @ T(0, -l1, 0) @ RX(bend * axis); o += [(ball(w * .485, n=18), joint, E), (rbox(w2, l2 + w * .3, w2 * 1.04, w * .36), m2, E @ T(0, -l2 / 2, 0))]; return o, E @ T(0, -l2, 0)
def person(who, M=None, expr='neutral', blink=0, talk=0, look=(0, 0), tears=0, head=(0, 0, 0), lean=(0, 0, 0), aL=(4, 7, 8), aR=(4, 7, 8), lL=(0, 2, 0), lR=(0, 2, 0), breath=0, pad=True, coat=True, tagon=None, bob=0, padtext=None):
    """Pose angles in degrees. arms: (swing forward, out, elbow); legs: (swing forward, out, knee); head/lean: (yaw, pitch, roll)."""
    c = CAST[who]; M = np.eye(4) if M is None else M; k = c['h']; B = M @ S(k) @ T(0, bob, 0); o = []; skin = mat(c['skin'], rough=.52, spec=.45, coat=.10); top = c['top']; bel = c.get('belly', 1.0)
    cloth = {'sweater': dict(pat='knit', ps=46, rough=.92, spec=.15), 'shirt': dict(pat='plaid', ps=9, rough=.85, spec=.2), 'vest': dict(pat='wool', ps=90, rough=.85, spec=.2), 'tee': dict(pat='wool', ps=120, rough=.88, spec=.2), 'cardigan': dict(pat='knit', ps=60, rough=.92, spec=.15), 'chef': dict(pat='wool', ps=110, rough=.85, spec=.25)}[top]
    m1 = mat(c['c1'], rgb2=c['c2'], **cloth); leg = mat(c['leg'], rgb2=tuple(lin(c['leg']) * .6), pat='denim', ps=130, rough=.85, spec=.2); shoe = mat(c['shoe'], rough=.45, pat='leather', ps=40, spec=.5, rgb2=tuple(lin(c['shoe']) * .8)); sole = mat('#e9e4d8' if who in ('theo', 'mom') else '#2a2422', rough=.7)
    ct = mat(c['coat'], rgb2=tuple(lin(c['coat']) * .68), pat='wool', ps=95, rough=.9, spec=.18) if c.get('coat') and coat else None; slv = ct if ct is not None else m1; HIP = .60
    for q, (sw, out, kn) in ((1, lL), (-1, lR)): # +x is the character's left
        g, E = limb(B @ T(q * .105, HIP, 0) @ RZ(q * out) @ RX(-sw), .27, .27, .165, kn, leg, leg, leg); o += g; F = E @ RX(sw - kn if abs(sw - kn) < 40 else 0) if True else E; o += [(rbox(.165, .095, .255, .042), shoe, F @ T(0, -.008, .035)), (rbox(.172, .028, .265, .013), sole, F @ T(0, -.046, .035))]
    X = B @ T(0, HIP, 0) @ RY(lean[0]) @ RX(lean[1]) @ RZ(lean[2]); br = 1 + .010 * breath; TH = .50; TW, TD = .40 * (1 + (bel - 1) * .55), .235 * bel; o += [(rbox(TW * .93, .16, TD * .95, .05), leg, X @ T(0, .02, 0)), (rbox(TW, TH, TD, .072, 6), m1, X @ T(0, TH / 2 + .03, 0) @ S(br, 1, br))]
    CH = X @ T(0, TH + .03, 0); z = TD / 2
    trim = mat(tuple(lin(c['c1']) * .72), pat='cord', ps=60, rough=.92, rgb2=c['c2'])
    if top == 'sweater': o += [(torus(.098, .031, 36, 12), trim, CH @ T(0, .008, 0) @ S(1.12, 1, 1)), (rbox(TW * 1.02, .062, TD * 1.03, .028), trim, X @ T(0, .045, 0))]
    if top in ('shirt', 'vest', 'chef', 'cardigan', 'tee'):
        cc = {'vest': '#eef0f2', 'cardigan': '#f4efe6', 'tee': c['c2'], 'chef': '#fbf8f0', 'shirt': c['c1']}[top]; cm = mat(cc, rough=.8, **(dict(pat='plaid', ps=9, rgb2=c['c2']) if top == 'shirt' else {}))
        if top == 'tee': o.append((torus(.092, .017, 32, 10), cm, CH @ T(0, .0, 0) @ S(1.15, 1, 1)))
        else: o += [(rbox(.10, .036, .15, .014), cm, CH @ T(q * .068, .008, z * .42) @ RY(-q * 26) @ RX(24) @ RZ(q * -12)) for q in (1, -1)] + [(torus(.09, .02, 32, 10), cm, CH @ T(0, .006, 0) @ S(1.12, 1, 1))]
    but = mat('#efe8d8' if top != 'vest' else '#1c1e22', rough=.3, coat=.6)
    if top in ('shirt', 'cardigan', 'vest'): o += [(cyl(.0115, .008, 16, .003), but, X @ T(0, y, z * br + .002) @ RX(90)) for y in np.linspace(.12, .45, 5 if top != 'vest' else 4)]
    if top == 'chef': o += [(cyl(.013, .009, 16, .003), mat('#6b6f78', rough=.3, coat=.6), X @ T(q * .065, y, z * br + .002) @ RX(90)) for y in (.36, .45) for q in (-1, 1)]
    if top == 'vest': o += [(prism(((-.045, .0), (.0, -.12), (.045, .0)), .012), mat('#eef0f2', rough=.8), CH @ T(0, -.012, z - .002)), (prism(((-.016, 0), (-.022, -.10), (.0, -.125), (.022, -.10), (.016, 0)), .012), mat('#26303f', rough=.45, pat='stripe', ps=60, rgb2='#3b4a60'), CH @ T(0, -.012, z + .008))]
    if c.get('apron'):
        am = mat(c['apron'], pat='wool', ps=70, rough=.9, rgb2=tuple(lin(c['apron']) * .82)); o += [(panel(TW + .02, .42, TD + .03, .16, -62, 62, .012), am, X @ T(0, .15, 0)), (rbox(TW * .62, .25, .02, .009), am, X @ T(0, .27, z * br + .012)), (torus(1, .035, 40, 8), am, X @ T(0, .15, 0) @ S(TW / 2 + .012, .6, TD / 2 + .014)), (rbox(.17, .09, .014, .006), am, X @ T(0, .04, z * 1.14 + .024) @ RX(-5))]
        o += [(tube([(q * TW * .27, .385, z + .01), (q * .13, .52, z * .55), (q * .10, .548, 0), (q * .05, .54, -z * .7)], .011, 8), am, X) for q in (1, -1)]
    if c.get('skirt'): o.append((panel(TW * .97, .40, TD * 1.02, .30, -180, 180, .016, 72), mat(c['skirt'], pat='wool', ps=80, rough=.9, rgb2=tuple(lin(c['skirt']) * .7)), X @ T(0, .09, 0)))
    if ct is not None:
        L = .98 if c.get('long') else .60; o.append((panel(TW + .035, L, TD + .035, .20 if c.get('long') else .06, 24, 336, .026, 64, 16), ct, X @ T(0, TH + .035, 0))); o.append((rbox(TW + .075, .09, TD + .07, .044), ct, X @ T(0, TH + .0, -.004)) if False else (torus(.125, .036, 32, 10, 40, 320), ct, CH @ T(0, .012, -.008) @ S(1.15, 1, 1)))
        for q in (1, -1): o += [(prism(((-.01, 0), (.055, -.02), (.062, -.10), (.012, -.23)) if q < 0 else ((.01, 0), (-.012, -.23), (-.062, -.10), (-.055, -.02)), .02), ct, CH @ T(q * .10, .012, z + .036) @ RY(q * 14)), (rbox(.105, .024, .02, .009), ct, X @ T(q * .135, .10, z + .052 + .02 * bool(c.get('long'))) @ RY(q * 16))]
        o += [(cyl(.014, .009, 16, .003), mat('#2b2622', rough=.3, coat=.7), X @ T(-.095, y, z + .049) @ RX(90)) for y in (.16, .26, .36)]
    hands = {}
    for q, (sw, out, el) in ((1, aL), (-1, aR)):
        sx = TW / 2 + (.052 if ct is None else .062); short = top == 'tee' or who == 'baker'; g, E = limb(X @ T(q * sx, TH - .045, 0) @ RZ(q * out) @ RX(-sw), .20, .195, .128 if ct is None else .146, -el, slv, skin if short else slv, skin if short else slv, w2=.112 if short else None); o += g
        cu = trim if top == 'sweater' else slv
        if not short: o.append((rbox(.142 if ct is None else .160, .042, .148 if ct is None else .166, .018), cu, E @ T(0, .012, 0)))
        else: o.append((rbox(.140, .04, .146, .016), m1, X @ T(q * sx, TH - .045, 0) @ RZ(q * out) @ RX(-sw) @ T(0, -.165, 0)))
        o += [(rbox(.108, .118, .112, .044), skin, E @ T(0, -.058, .0)), (rbox(.038, .072, .042, .018), skin, E @ T(-q * .045, -.045, .052) @ RZ(q * 14) @ RX(-16))]; hands['L' if q > 0 else 'R'] = E @ T(0, -.075, .0)
    o.append((cyl(.082, .10, 24), skin, CH @ T(0, .03, 0))); HD = CH @ T(0, .055, .0) @ RY(head[0]) @ RX(head[1]) @ RZ(head[2]) @ T(0, HY, .012); fc = face(tuple(sorted(c['face'].items())), expr, round(blink * 5) / 5, round(talk * 6) / 6, (round(look[0] * 6) / 6, round(look[1] * 6) / 6), round(tears * 24) / 24)
    o += [(headmesh(), mat(c['skin'], rough=.50, spec=.45, coat=.12, tex=fc), HD)] + [(rbox(.036, .085, .062, .017), skin, HD @ T(q * (HX + .010), -.012, .0)) for q in (1, -1)] + [(rbox(.040, .034, .030, .014), skin, HD @ T(0, -.050, HZ + .006))]
    o.append((hair(c['hair']), mat(c['hc'], rgb2=c['hc2'], rough=.42, spec=.55, pat='hair', ps=22, pa=.42, coat=.16), HD))
    if c.get('glasses'):
        gm = mat(c['glasses'], metal=1, rough=.22); r = .066
        for q in (1, -1): o += [(torus(r, .0065, 40, 8), gm, HD @ T(q * .0845, -.012, HZ + .034) @ RX(90)), (cyl(r - .003, .003, 32, .001), mat('#f7fbff', kind=1, rough=.05, spec=.6, alpha=0), HD @ T(q * .0845, -.012, HZ + .034) @ RX(90)), (tube([(q * .150, .0, HZ + .034), (q * (HX + .022), .006, HZ - .03), (q * (HX + .026), .006, .0)], .0055, 8), gm, HD)]
        o.append((tube([(-.02, .0, HZ + .036), (0, .010, HZ + .042), (.02, .0, HZ + .036)], .0055, 8), gm, HD))
    if c.get('hat'):
        hm = mat('#f6f2ea', rough=.85, pat='wool', ps=80, rgb2='#dcd6ca'); H = HD @ T(0, HY + .028, -.012) @ RX(-5); o.append((cyl(.212, .10, 40, .012), hm, H)); o += [(ball(.105, .085, .105, 20), hm, H @ T(.135 * np.cos(a), .098, .135 * np.sin(a))) for a in np.arange(7) * 2 * np.pi / 7] + [(ball(.17, .10, .17), hm, H @ T(0, .125, 0))]
    if tagon if tagon is not None else c.get('tag'): # string round the neck with the red tag at the throat
        o.append((torus(.137, .0045, 40, 6), mat('#d9cdb4', rough=.9), CH @ T(0, .022, .012) @ RX(16))); o += tag(CH @ T(.0, -.022, z + .042) @ RX(-7), .95)
    if c.get('pad') and pad: o.append((tube([(-.10, .535, .06), (-.155, .40, z + .03), (-.10, .20, z + .036), (-.03, .165, z + .04)], .0045, 6), mat('#6f6a62', rough=.9), X)); o += notepad(X @ T(-.03, .075, z + .044) @ RX(-4) @ S(.92), padtext)
    return o, dict(head=HD, chest=CH, L=hands['L'], R=hands['R'], body=X)
