"""Environments. The world stays cool and muted: red is only debt, gold is only sound. Engine format: X @Nullholt (CC-BY-4.0)."""
from chars import *
SKY = { # sun dir, sun colour, fill dir, fill colour, zenith, horizon, ground, fog colour, fog density, window glow
 'dusk': ((-.55, -.42, -.72), (.62, .52, .56), (.5, -.8, .3), (.10, .15, .26), (.10, .16, .30), (.42, .42, .52), (.07, .07, .09), (.34, .36, .47), .020, .9),
 'night': ((-.4, -.8, -.45), (.10, .15, .28), (.5, -.8, .3), (.03, .05, .09), (.010, .018, .045), (.035, .055, .11), (.012, .015, .024), (.03, .045, .09), .030, 1.6),
 'rain': ((-.4, -.8, -.45), (.13, .18, .28), (.5, -.8, .3), (.05, .075, .12), (.028, .042, .075), (.075, .10, .16), (.02, .025, .035), (.065, .09, .14), .045, 1.5),
 'snow': ((-.5, -.7, -.5), (.42, .46, .56), (.5, -.8, .3), (.12, .15, .22), (.20, .26, .37), (.42, .47, .58), (.25, .28, .34), (.40, .45, .55), .045, 1.0),
 'dawn': ((.62, -.30, .72), (.62, .55, .60), (-.4, -.8, -.4), (.13, .17, .27), (.14, .21, .38), (.54, .50, .58), (.08, .09, .12), (.44, .43, .53), .018, .5)}
def sky(s, m): a = SKY[m]; s.sun, s.fill = (a[0], a[1]), (a[2], a[3]); s.zen, s.hor, s.gnd = a[4:7]; s.fog = (a[7], a[8]); return a[9]
def tx(key, w, h, fn):
    k = ('tx', key)
    if k not in LIB.key: K = 2 if HQ else 1; s, c = canvas(w * K, h * K); c.scale(K, K); c.clear(0); fn(c); LIB.key[k] = LIB.addtex(pix(s))
    return LIB.key[k]
def fnt(n, sz, wg=None): return skia.Font(typeface(n, wg), sz)
def ctext(c, t, x, y, f, p): c.drawString(t, x - f.measureText(t) / 2, y, f, p)
def sign(t, w, h, bg='#e9e6df', fg='#2b303a', font='Playfair', sz=None, wg=800, px=512):
    H = int(px * h / w); L = t.split('\n'); z = sz or min(H / len(L) * .62, px * .9 / max(max(len(l) for l in L) * .56, 1))
    def d(c):
        c.clear(skia.Color(*[int(bg[i:i + 2], 16) for i in (1, 3, 5)])); c.drawRect(skia.Rect.MakeXYWH(10, 10, px - 20, H - 20), pt(fg, .55, 4)); f = fnt(font, z, wg if font != 'SpecialElite' else None)
        for i, l in enumerate(L): ctext(c, l, px / 2, H / 2 + z * .35 + (i - (len(L) - 1) / 2) * z * 1.18, f, pt(fg))
    return [(quad(w, h), mat('#ffffff', rough=.6, spec=.3, tex=tx(('sign', t, w, h, bg, fg), px, H, d)), None)]
def put(s, items, M=None):
    M = np.eye(4) if M is None else M
    for me, m, X in items: s.add(me, m, M if X is None else M @ X)
    return s
def wood(c='#7d7468', c2='#5b544c', ps=5, **k): return mat(c, rgb2=c2, pat='wood', ps=ps, rough=k.pop('rough', .6), **k)
WIN = lambda g: mat('#1a2230', rough=.08, spec=.9, emit=tuple(np.array((.50, .60, .72)) * g), coat=.5)
DRK = lambda: mat('#141b28', rough=.08, spec=.9, coat=.6)
def window(w, h, glow, fr='#e4e2dc'):
    f = mat(fr, rough=.55); o = [(rbox(w, h, .03, .004), WIN(glow) if glow else DRK(), T(0, 0, .0))]; o += [(rbox(w + .10, .06, .10, .012), f, T(0, y, .03)) for y in (-h / 2, h / 2)] + [(rbox(.06, h, .10, .012), f, T(x, 0, .03)) for x in (-w / 2, w / 2)] + [(rbox(.03, h, .06, .006), f, T(0, 0, .02)), (rbox(w, .03, .06, .006), f, T(0, h * .12, .02)), (rbox(w + .2, .05, .17, .012), f, T(0, -h / 2 - .04, .06))]; return o
def door(w=.95, h=2.05, c='#4e6372', open_=0, knob=True, fr='#e4e2dc'):
    m = mat(c, rough=.45, coat=.25); f = mat(fr, rough=.55); H = T(-w / 2, 0, 0) @ RY(-open_) @ T(w / 2, 0, 0); o = [(rbox(w, h, .06, .012), m, H @ T(0, h / 2, 0))]
    for x in (-1, 1):
        for y, q in ((.56, .74), (1.42, .72)): o.append((rbox(w * .34, q, .03, .012), mat(tuple(lin(c) * .78), rough=.45, coat=.25), H @ T(x * w * .22, y, .024)))
    if knob: o += [(ball(.034, n=16), mat('#b9bec6', metal=1, rough=.2), H @ T(w * .39, 1.0, .075)), (cyl(.02, .06, 14), mat('#b9bec6', metal=1, rough=.25), H @ T(w * .39, 1.0, .045) @ RX(90))]
    o += [(rbox(.09, h + .09, .16, .012), f, T(x * (w / 2 + .05), h / 2 + .02, 0)) for x in (-1, 1)] + [(rbox(w + .2, .10, .16, .012), f, T(0, h + .05, 0))]; return o
def bell(): return [(rbox(.09, .15, .025, .012), mat('#aab0b8', metal=1, rough=.3, pat='brushed', ps=25), None), (cyl(.024, .02, 24, .006), mat('#f4f3ee', rough=.25, coat=.7), T(0, 0, .018) @ RX(90))]
def house(w, h, c, c2, pat, ps, glow, roof='#3e4656', dc='#4e6372', shop=None, awn=None, upper=True, d=4.0):
    """Facade faces local +z with its front plane at z=0."""
    b = mat(c, rgb2=c2, pat=pat, ps=ps, rough=.8); o = [(rbox(w, h, d, .03), b, T(0, h / 2, -d / 2))]; r = mat(roof, rgb2=tuple(lin(roof) * .55), pat='shingle', ps=4.5, rough=.7); a = np.degrees(np.arctan2(1.15, d / 2 + .1)); L = np.hypot(1.15, d / 2 + .25)
    o += [(rbox(w + .4, .09, L + .1, .02), r, T(0, h + .55, -d / 2 + q * (d / 4 + .1)) @ RX(q * a)) for q in (1, -1)]; g = b
    for x in (-w / 2 + .02, w / 2 - .02): o.append((prism(((-d / 2, 0), (d / 2, 0), (0, 1.12)), .06), g, T(x, h - .02, -d / 2) @ RY(90)))
    tr = mat('#dedcd6', rough=.6); o += [(rbox(w + .1, .12, .14, .02), tr, T(0, h - .02, .03)), (rbox(w + .06, .26, .10, .02), mat('#737a86', rough=.8, pat='plaster', ps=6), T(0, .13, .02))]
    dx = -w * .30; o += [(m, k, T(dx, .05, .04) @ (np.eye(4) if X is None else X)) for m, k, X in door(c=dc)] + [(rbox(1.3, .12, .6, .03), mat('#8b919c', rough=.85, pat='plaster', ps=5), T(dx, .06, .32))]; o += [(m, k, T(dx + .68, 1.18, .035) @ (np.eye(4) if X is None else X)) for m, k, X in bell()]
    if shop: o += [(m, k, T(w * .16, 1.38, .02) @ (np.eye(4) if X is None else X)) for m, k, X in window(w * .52, 1.35, glow * 1.0)] + [(rbox(w * .82, .50, .10, .02), mat('#39434f', rough=.5), T(0, 2.52, .06))] + [(m, k, T(0, 2.52, .118)) for m, k, _ in sign(shop, w * .78, .42, '#39434f', '#eceae4')]
    else: o += [(m, k, T(w * .20, 1.42, .02) @ (np.eye(4) if X is None else X)) for m, k, X in window(w * .30, 1.05, glow)]
    if awn: o.append((rbox(w * .60, .04, .8, .012), mat(awn, pat='stripe', ps=3.2, rgb2='#eceae4', rough=.8), T(w * .16, 2.14, .40) @ RX(18)))
    if upper and h > 3.9: o += [(m, k, T(x * w * .25, h - 1.05, .02) @ (np.eye(4) if X is None else X)) for x, gl in ((-1, glow * .9), (1, 0)) for m, k, X in window(.95, 1.05, gl)]
    return o
def lamp(on): m = mat('#2d333d', metal=.6, rough=.4); return [(cyl(.05, 3.0, 14), m, T(0, 1.5, 0)), (cyl(.11, .25, 16), m, T(0, .12, 0)), (rbox(.24, .30, .24, .03), mat('#dfe8f2', emit=(2.2 * on, 2.6 * on, 3.1 * on), rough=.3), T(0, 3.14, 0)), (cyl(.20, .07, 16, r2=.05), m, T(0, 3.33, 0))]
HOUSES = [ # name, x side, z, width, height, args
 ('laundry', -1, 0., 5.2, 5.0, dict(c='#66788a', c2='#8996a4', pat='brick', ps=4.2, shop='LAUNDROMAT', dc='#3e5664')), ('bell', -1, -6.2, 4.6, 3.4, dict(c='#a8a2b8', c2='#8b859d', pat='siding', ps=5, dc='#5d5480')),
 ('blue', -1, -11.6, 4.8, 4.8, dict(c='#8aa3ad', c2='#70878f', pat='siding', ps=5, dc='#3f4d5c')), ('l3', -1, -17.2, 5., 3.6, dict(c='#97a596', c2='#7a887a', pat='siding', ps=5)), ('l0', -1, 5.7, 4.6, 3.8, dict(c='#9fa8b4', c2='#7f8894', pat='siding', ps=5)),
 ('bakery', 1, -3.4, 5.0, 4.8, dict(c='#c9ccd0', c2='#a9adb4', pat='brick', ps=4.2, shop='BAKERY', awn='#6f8fa8', dc='#53707f')), ('green', 1, 2.4, 4.6, 3.5, dict(c='#8fa295', c2='#73857a', pat='siding', ps=5, dc='#3d5a55')), ('r2', 1, -9.2, 4.8, 3.6, dict(c='#a3a9b9', c2='#858b9c', pat='siding', ps=5)),
 ('r3', 1, -14.8, 4.8, 4.9, dict(c='#7f8d9e', c2='#9aa6b4', pat='brick', ps=4.2)), ('r0', 1, 8.0, 4.8, 4.6, dict(c='#8c98a4', c2='#737e8a', pat='siding', ps=5))]
FX = 3.7
def HM(name): h = [q for q in HOUSES if q[0] == name][0]; return T(h[1] * FX, .12, h[2]) @ RY(-90 * h[1])
def pos(M, x, y, z): return tuple((M @ np.array([x, y, z, 1.]))[:3])
def tree(snow): o = [(cyl(.11, 1.5, 12, r2=.08), mat('#5a524c', rough=.9, pat='wood', ps=8), T(0, .75, 0))]; m = mat('#dfe6ee' if snow else '#5f7a6e', rough=.95, pat='wool', ps=9, rgb2='#b9c6d6' if snow else '#40584e'); return o + [(rbox(1.25, .95, 1.25, .3), m, T(0, 1.9, 0)), (rbox(.85, .7, .85, .25), m, T(.1, 2.6, .05))]
@lru_cache(None)
def street(m='dusk'):
    s = Set('street_' + m); g = sky(s, m); sn = m == 'snow'; s.mirror = None if sn else 0.
    s.add(rbox(4.6, .2, 60, .01), mat('#e8edf4' if sn else '#2f343d', rgb2='#c9d4e2' if sn else '#474d58', pat='plaster' if sn else 'asphalt', ps=3.0, rough=.9 if sn else .32, mirror=0 if sn else (.85 if m == 'rain' else .42)), T(0, -.1, -5))
    for x in (-1, 1): s.add(rbox(6.4, .3, 60, .03), mat('#e2e8f0' if sn else '#7b828e', rgb2='#c6d0de' if sn else '#5e6570', pat='plaster' if sn else 'marble', ps=2.2, rough=.75, pa=.6), T(x * 5.5, -.03, -5)); s.add(rbox(.16, .32, 60, .03), mat('#9aa1ac', rough=.7), T(x * 2.32, -.02, -5))
    if not sn: [s.add(rbox(.12, .01, 1.1, .002), mat('#a9b0bb', rough=.8), T(0, .001, z)) for z in np.arange(-30, 12, 2.6)]
    for i, (n, x, z, w, h, k) in enumerate(HOUSES): put(s, house(w, h, glow=g * (.55 + .45 * ((i * 7) % 3) / 2), roof='#dfe6ef' if sn else '#3e4656', **k), HM(n))
    on = {'dusk': 1.0, 'night': 2.2, 'rain': 2.0, 'snow': .9, 'dawn': .25}[m]
    for x, z in ((-2.65, 3.0), (2.65, -.6), (-2.65, -3.6), (2.65, -6.4), (-2.65, -9.2), (2.65, -12.2)): put(s, lamp(on), T(x, .12, z)); s.light((x * .93, 2.95, z), 7, (.62, .74, .92), 1.1 * on)
    for x, z in ((2.75, 4.9), (-2.75, -14.0), (2.75, -17), (-2.8, 7.6)): put(s, tree(sn), T(x, .12, z))
    e = mat('#27303f', rough=1); [s.add(rbox(5, h, 1, .05), e, T(x, h / 2, -33)) for x, h in ((-9, 7), (-4, 4), (1, 5.5), (6, 8), (11, 6))]
    s.bounds = ((-5.4, .1, -20), (5.4, 6, 11)); s.cell = .9; return s
@lru_cache(None)
def dock(m='night'):
    s = Set('dock_' + m); g = sky(s, m); s.mirror = -.55; s.add(rbox(70, .1, 70, .01), mat('#16202e' if m != 'dawn' else '#33475c', pat='water', ps=1.5, rough=.10, mirror=.95, pa=.5), T(0, -.6, -16)); pl = wood('#77716a', '#4e4a46', 5.2, rough=.5 if m != 'rain' else .28)
    s.add(rbox(2.4, .10, 17, .01), pl, T(0, -.05, -5.5)); s.add(rbox(4.2, .10, 4.4, .01), pl, T(3.1, -.052, -9.4)); po = wood('#5d5751', '#3b3835', 9)
    for z in np.arange(2, -14.5, -2.6):
        for x in (-1.22, 1.22):
            if x > 0 and -11.8 < z < -7: continue
            s.add(cyl(.10, 1.9, 16), po, T(x, .0, z)); s.add(cyl(.115, .05, 16), mat('#a9b1bb', rough=.5), T(x, .97, z))
        if z > -12: s.add(tube([(-1.22, .72, z), (-1.22, .56, z - 1.3), (-1.22, .72, z - 2.6)], .025, 8), mat('#b9b4a8', rough=.9), None)
    M = T(1.32, 0, -9.4) @ RY(-90); w = mat('#6d7783', rgb2='#4b535e', pat='siding', ps=5.5, rough=.7); s.add(rbox(3.6, 2.7, 3.2, .03), w, M @ T(0, 1.35, -1.65)); r = mat('#343c49', rgb2='#1f242d', pat='shingle', ps=4.5, rough=.6)
    for q in (1, -1): s.add(rbox(4.0, .09, 2.15, .02), r, M @ T(0, 3.12, -1.65 + q * .92) @ RX(q * 28))
    for x in (-1.78, 1.78): s.add(prism(((-1.6, 0), (1.6, 0), (0, .92)), .05), w, M @ T(x, 2.68, -1.65) @ RY(90))
    put(s, door(c='#3f4a56'), M @ T(-.95, 0, .02)); put(s, window(1.3, 1.1, 0), M @ T(.75, 1.45, .0)); s.add(rbox(1.24, 1.04, .02, .002), mat('#201408', emit=tuple(np.array(GOLD) * (.55 if m != 'dawn' else .25))), M @ T(.75, 1.45, .022)) # the only gold in town
    put(s, [(a, b, None) for a, b, _ in sign('SOUNDS KEPT', 1.7, .30, '#2f3742', '#e6e4de')], M @ T(0, 2.40, .03)); s.light(pos(M, .75, 1.45, .75), 5, (1., .47, .10), 1.6 if m != 'dawn' else .5)
    for z in (-1.5, -13.4): put(s, lamp(2.0 if m != 'dawn' else .3), T(-1.05, 0, z)); s.light((-.9, 2.95, z), 7, (.62, .74, .92), 2.0 if m != 'dawn' else .3)
    e = mat('#1c2533' if m != 'dawn' else '#5d6b80', rough=1); [s.add(rbox(w_, h, 2, .1), e, T(x, h / 2 - .6, -48)) for x, w_, h in ((-24, 14, 5), (-9, 12, 3.4), (4, 14, 4.4), (19, 16, 6))]
    s.bounds = ((-3, -.5, -15), (5.4, 4, 4)); s.cell = .7; return s
def room(name, w, d, h, wall, floor, key=(.55, .56, .60), amb=.12, front=False, kd=(-.35, -.85, -.50), base=True):
    """Closed set without a ceiling so the key light can shadow like a stage lamp."""
    s = Set(name); s.sun = (kd, key); s.fill = ((.5, -.8, -.25), tuple(np.array((.22, .27, .36)) * amb * 4)); s.zen = tuple(np.array((.8, .95, 1.25)) * amb); s.hor = tuple(np.array((.6, .7, .9)) * amb * .8); s.gnd = (.02, .02, .025); s.fog = ((0, 0, 0), -1)
    s.add(rbox(w, .1, d, .01), floor, T(0, -.05, 0)); s.add(rbox(w + .2, h, .1, .01), wall, T(0, h / 2, -d / 2 - .05)); [s.add(rbox(.1, h, d, .01), wall, T(x * (w / 2 + .05), h / 2, 0)) for x in (-1, 1)]
    if front: s.add(rbox(w / 2 - .5, h, .1, .01), wall, T(-w / 4 - .25, h / 2, d / 2 + .05)); s.add(rbox(w / 2 - .5, h, .1, .01), wall, T(w / 4 + .25, h / 2, d / 2 + .05)); s.add(rbox(1.0, h - 2.1, .1, .01), wall, T(0, 2.1 + (h - 2.1) / 2, d / 2 + .05))
    if base: b = mat('#d5d5d1', rough=.55); s.add(rbox(w, .16, .04, .01), b, T(0, .08, -d / 2 + .02)); [s.add(rbox(.04, .16, d, .01), b, T(x * (w / 2 - .02), .08, 0)) for x in (-1, 1)]
    s.bounds = ((-w / 2 + .1, .1, -d / 2 + .1), (w / 2 - .1, h, d / 2 - .1)); s.cell = .42; return s
JL = lru_cache(None)(lambda: lathe(((0, 0), (.088, .003), (.095, .035), (.094, .165), (.066, .215), (.064, .235)), 16))
def jarlite(M, g=1., s=1.):
    X = M @ S(s); e = np.array(GOLD) * g; return [(JL(), mat('#f4fbff', kind=1, rough=.08, spec=.7), X), (cyl(.071, .034, 16), mat('#7f858d', metal=.9, rough=.35), X @ T(0, .252, 0)), (ball(.030, .036, .030, 10), mat('#1a0e02', emit=tuple(e * .8)), X @ T(0, .10, 0)), (ball(.072, .085, .072, 12), mat('#000000', emit=tuple(e * .36), kind=2), X @ T(0, .105, 0))]
def paper(kind):
    def d(c):
        c.clear(skia.Color(240, 239, 233)); a = pt('#30343d'); f = lambda z: fnt('SpecialElite', z); red = pt(RED, .95)
        if kind in ('bill', 'billpaid'):
            ctext(c, 'ST. BRIAR HOSPITAL', 200, 60, f(30), a); c.drawLine(30, 80, 370, 80, pt('#30343d', .6, 3)); [c.drawString(t, 34, y, f(23), a) for t, y in (('PATIENT: MOM', 124), ('ROOM 4, 11 NIGHTS', 160), ('MEDICINE', 196), ('CARE', 232))]; c.drawString('AMOUNT DUE', 34, 306, f(29), a); c.drawString('MORE THAN WE HAVE', 34, 344, f(24), a); c.save(); c.rotate(-13, 210, 430); f2 = fnt('OpenSans', 60 if kind == 'bill' else 88, 800); t = 'OVERDUE' if kind == 'bill' else 'PAID'; ctext(c, t, 200, 454, f2, red); w = f2.measureText(t) / 2 + 18; c.drawRect(skia.Rect.MakeXYWH(200 - w, 384, 2 * w, 92), pt(RED, .95, 7)); c.restore()
        if kind == 'receipt': ctext(c, 'SOUNDS KEPT', 200, 62, f(38), a); c.drawLine(30, 84, 370, 84, pt('#30343d', .6, 3)); ctext(c, 'RECEIVED:', 200, 140, f(27), a); ctext(c, 'ONE SOUND', 200, 208, f(48), a); ctext(c, 'FRIDAY, 6:00', 200, 270, f(28), a); c.save(); c.rotate(-9, 200, 400); f2 = fnt('OpenSans', 46, 800); ctext(c, 'PAID IN FULL', 200, 412, f2, red); c.drawRect(skia.Rect.MakeXYWH(30, 350, 340, 90), pt(RED, .95, 6)); c.restore()
        if kind == 'cal':
            c.drawRect(skia.Rect.MakeXYWH(0, 0, 400, 84), pt('#4c5d72')); ctext(c, 'FRIDAYS', 200, 62, fnt('OpenSans', 52, 800), pt('#f2f1ec')); 
            for i in range(52): x, y = 32 + (i % 7) * 49, 104 + (i // 7) * 50; c.drawRect(skia.Rect.MakeXYWH(x, y, 41, 41), pt('#8b93a0', .8, 2.5)); (i < 51) and (c.drawLine(x + 7, y + 7, x + 34, y + 34, pt('#30343d', .9, 5)), c.drawLine(x + 34, y + 7, x + 7, y + 34, pt('#30343d', .9, 5)))
    return mat('#ffffff', rough=.85, spec=.2, tex=tx(('paper', kind), 400, 520, d))
def sheet(kind, w=.21): return [(quad(w, w * 1.3), paper(kind), T(0, 0, .0022)), (rbox(w, w * 1.3, .003, .001), mat('#e8e6df', rough=.9), None)]
def ltag(M, text, s=1.):
    """Debt tag with a handwritten label."""
    def d(c): z = min(74, 250 / (len(text) * .40)); ctext(c, text, 128, 150, fnt('Caveat', z, 700), pt('#fff6ee'))
    o = tag(M, s); X = M @ S(s); return o + [(quad(.094, .094), mat(RED, rough=.55, tex=tx(('tag', text), 256, 256, d)), X @ T(0, -.100, .0046))]
def clock(): # six o'clock
    f = mat('#f0efea', rough=.4, coat=.5); k = mat('#22262e', rough=.4); o = [(cyl(.21, .05, 40, .015), mat('#59636f', rough=.4), RX(90)), (cyl(.185, .012, 40, .003), f, T(0, 0, .024) @ RX(90))]; o += [(rbox(.012, .034, .006, .002), k, RZ(a) @ T(0, .155, .033)) for a in range(0, 360, 30)]; return o + [(rbox(.012, .14, .006, .002), k, T(0, .07, .036)), (rbox(.017, .10, .006, .002), k, T(0, -.05, .039)), (cyl(.012, .012, 14), k, T(0, 0, .040) @ RX(90))]
def guitar():
    b = [(np.sin(a) * (.155 + .035 * np.cos(2 * a) - .022 * np.cos(a)), -np.cos(a) * .215) for a in np.linspace(0, 2 * np.pi, 41)[:-1]]; w = mat('#8a6f58', rough=.3, pat='wood', ps=14, rgb2='#6c5543', coat=.6, pa=.4); o = [(prism(b, .085), w, None), (cyl(.047, .004, 28), mat('#17130f', rough=.8), T(0, .045, .044) @ RX(90)), (rbox(.045, .46, .026, .008), mat('#4a3b31', rough=.5), T(0, .41, .036)), (rbox(.075, .13, .022, .01), mat('#4a3b31', rough=.4), T(0, .69, .03)), (rbox(.13, .025, .02, .006), mat('#33291f', rough=.5), T(0, -.095, .05))]
    st = mat('#cfd4da', metal=1, rough=.25); return o + [(tube([(x, -.095, .062), (x * .8, .64, .056)], .0014, 5), st, None) for x in np.linspace(-.022, .022, 6)] + [(cyl(.009, .03, 10), st, T(q * .045, y, .03) @ RZ(90)) for q in (-1, 1) for y in (.655, .69, .725)]
def kettle(): m = mat('#9fb3bd', rough=.18, spec=.8, coat=.8); k = mat('#2b3038', rough=.5); return [(lathe(((0, 0), (.13, .004), (.15, .05), (.142, .12), (.10, .175), (.05, .19), (0, .192)), 36), m, None), (ball(.02, n=14), k, T(0, .205, 0)), (tube([(.12, .08, 0), (.19, .13, 0), (.225, .19, 0)], (.032, .022, .016), 12), m, None), (tube([(-.10, .17, 0), (-.08, .29, 0), (.06, .30, 0), (.09, .18, 0)], .014, 10), k, None)]
def table(w, d, h, c='#8b8178'): m = wood(c, '#6a625b', 6); return [(rbox(w, .06, d, .018), m, T(0, h - .03, 0))] + [(rbox(.07, h - .05, .07, .012), m, T(x * (w / 2 - .08), (h - .05) / 2, z * (d / 2 - .08))) for x in (-1, 1) for z in (-1, 1)]
@lru_cache(None)
def flat(): # kitchen
    s = room('flat', 5.4, 4.6, 2.9, mat('#a9b6bd', rgb2='#9aa8b0', pat='plaster', ps=3, rough=.9), wood('#857b70', '#665d55', 5)); c = mat('#e0dfd9', rough=.5, coat=.2); s.add(rbox(2.6, .86, .62, .02), c, T(-1.3, .43, -1.96)); s.add(rbox(2.66, .05, .68, .012), mat('#5f6872', rough=.25, pat='marble', ps=2, rgb2='#7b8590', coat=.5), T(-1.3, .885, -1.95))
    for x in (-2.25, -1.6, -.35): s.add(rbox(.58, .66, .02, .012), mat('#cdd3d5', rough=.5), T(x, .42, -1.645)); s.add(cyl(.01, .14, 10), mat('#a9aeb6', metal=1, rough=.3), T(x + .2, .66, -1.62))
    s.add(rbox(.64, .72, .03, .02), mat('#3a414b', rough=.25, coat=.6), T(-.98, .44, -1.64)); [s.add(cyl(.10, .014, 24), mat('#1d2127', rough=.5), T(x, .915, -1.95)) for x in (-1.13, -.83)]; put(s, window(1.2, 1.1, .9), T(-1.3, 1.75, -2.27)); put(s, clock(), T(.55, 2.0, -2.26)); put(s, table(1.3, .8, .76), T(1.2, 0, .1)); put(s, [(a, b, None) for a, b, _ in sheet('cal', .30)], T(1.35, 1.65, -2.285))
    for x, r in ((.45, 90), (1.95, -90)): m = wood('#6f7a84', '#59636c', 8); s.add(rbox(.40, .05, .40, .015), m, T(x, .45, .1)); s.add(rbox(.05, .5, .40, .015), m, T(x + (-.19 if r > 0 else .19), .72, .1)); [s.add(rbox(.045, .44, .045, .01), m, T(x + a, .22, .1 + b)) for a in (-.16, .16) for b in (-.16, .16)]
    s.light((-1.3, 1.8, -1.6), 4, (.55, .68, .90), .8); s.light((1.2, 2.3, .4), 5, (.95, .95, 1.0), .9); return s
@lru_cache(None)
def bedroom():
    s = room('bedroom', 5., 4.4, 2.8, mat('#8fa1b3', rgb2='#8193a6', pat='plaster', ps=3, rough=.9), wood('#80776d', '#625a52', 5), key=(.42, .44, .52)); put(s, window(1.1, 1.2, 1.2), T(-.9, 1.65, -2.17)); w = wood('#6b6560', '#4d4844', 7); s.add(rbox(1.2, .30, 2.1, .04), w, T(1.5, .20, -1.1)); s.add(rbox(1.14, .22, 2.0, .09), mat('#e6e8ec', rough=.95), T(1.5, .42, -1.1)); s.add(rbox(1.24, 1.0, .08, .03), w, T(1.5, .5, -2.12)); s.add(rbox(.72, .16, .40, .075), mat('#f1f2f4', rough=.95), T(1.5, .58, -1.85))
    s.add(rbox(1.2, .16, 1.35, .07), mat('#6d86a3', rgb2='#577090', pat='knit', ps=22, rough=.95), T(1.5, .50, -.76)); s.add(rbox(1.7, .012, 1.3, .004), mat('#64748a', rgb2='#8a99ad', pat='stripe', ps=4, rough=.98), T(-.7, .006, .1)); put(s, table(.5, .42, .56), T(.55, 0, -1.9)); put(s, sign('GO\nLOUD', .5, .66, '#d9dde2', '#38465a', 'OpenSans'), T(-2.0, 1.6, -2.19)); s.light((-.9, 1.7, -1.6), 4, (.55, .68, .92), .9); s.light((.55, 1.6, -.6), 4, (.9, .92, 1.0), .7); return s
@lru_cache(None)
def stairs():
    s = room('stairs', 3.0, 5.4, 4.6, mat('#9aa7b1', rgb2='#8c99a4', pat='plaster', ps=3, rough=.9), wood('#7b736a', '#5d564f', 5), key=(.50, .52, .58)); w = wood('#7a7168', '#5c554e', 6); r = mat('#dcdcd8', rough=.6)
    for i in range(11): s.add(rbox(1.5, .19, .32, .012), w, T(-.6, .19 * i + .095, 1.0 - .28 * i)); s.add(rbox(1.5, .19 * i + .02, .29, .005), r, T(-.6, (.19 * i + .02) / 2, .985 - .28 * i))
    s.add(rbox(3.0, .12, 1.2, .01), w, T(0, 2.04, -2.15)); [s.add(rbox(.04, .82, .04, .008), r, T(.12, .19 * i + .58, 1.0 - .28 * i)) for i in range(11)]; s.add(rbox(.07, .06, 3.55, .02), wood('#5b544d', '#443f3a', 8), T(.12, 1.96, -.42) @ RX(34.2)); put(s, window(.7, .9, 1.0), T(-.6, 3.3, -2.67)); s.light((.6, 2.6, 1.4), 5, (.85, .9, 1.0), 1.1); s.light((-.4, 3.4, -2.0), 4, (.6, .72, .95), .9); return s
def washer(): b = mat('#dfe3e6', rough=.3, coat=.5); g = mat('#8e959e', metal=1, rough=.25); return [(rbox(.78, 1.02, .74, .035), b, T(0, .51, 0)), (torus(.215, .03, 40, 10), g, T(0, .47, .375) @ RX(90)), (cyl(.20, .03, 36), mat('#1b2430', rough=.06, spec=.9, coat=.9), T(0, .47, .372) @ RX(90)), (rbox(.70, .15, .03, .01), mat('#55636f', rough=.4), T(0, .92, .37)), (cyl(.035, .03, 20), g, T(.24, .92, .395) @ RX(90))] + [(rbox(.05, .025, .02, .006), mat('#cfd6dc', rough=.4), T(-.25 + i * .09, .92, .39)) for i in range(3)]
@lru_cache(None)
def laundry():
    s = room('laundry', 6.4, 5., 3., mat('#8fb0b0', rgb2='#7d9e9f', pat='hex', ps=6, rough=.45), mat('#d9dcdc', rgb2='#5e7480', pat='marble', ps=2.2, rough=.22, mirror=.35), key=(.50, .54, .58)); s.mirror = 0.; [put(s, washer(), T(x, 0, -1.55)) for x in (-2.7, -1.9, -1.1, 1.3, 2.1, 2.9)]; put(s, door(.9, 2.0, '#56646f'), T(.1, 0, -2.47)); put(s, sign('WASH  DRY  FOLD', 2.2, .34, '#2f4450', '#e8ecec', 'OpenSans'), T(-1.9, 2.3, -2.485)); s.add(rbox(2.0, .08, .5, .02), wood('#8a8178', '#6b645c', 6), T(-1.8, .46, 1.0)); [s.add(rbox(.07, .42, .4, .01), mat('#59636d', metal=.7, rough=.4), T(x, .21, 1.0)) for x in (-2.6, -1.0)]
    [s.add(rbox(1.5, .05, .12, .01), mat('#ffffff', emit=(1.7, 2.0, 2.2)), T(x, 2.85, -.4)) for x in (-1.8, 1.8)]; s.light((-1.8, 2.6, -.4), 5, (.78, .92, 1.0), 1.3); s.light((1.8, 2.6, -.4), 5, (.78, .92, 1.0), 1.3); return s
TAGS = ['whistle', 'guitar', 'sneeze', 'joke laugh', 'humming', 'snore', 'hiccup', 'finger snap', 'yawn', 'drumming', 'goodnight', 'shower song', 'sigh', 'boot stomp', 'high five', 'knock knock', 'cheering', 'slurp', 'giggle', 'beatbox', 'footsteps', 'bike bell', 'clapping', 'tongue click', 'cough', 'gasp', 'door slam', 'jingling keys', 'pencil tap', 'ta-da', 'good morning', 'burp', 'chair creak', 'page flip', 'crunch', 'zipper', 'dance steps', 'echo', 'groan', 'howl', 'sniffle', 'toast', 'hooray', 'knuckles', 'chuckle', 'lullaby', 'splash', 'kazoo', 'wink sound', 'big laugh', 'happy birthday']
assert len(TAGS) == 51 and len(set(TAGS)) == 51
def tagpos(i): r, c = divmod(i, 6); return ((c - 2.5) * .285 + (.0 if r % 2 else .03), 2.42 - r * .235, -1.72) # 6 per row, so peg 52 is the last in sight
@lru_cache(None)
def back(): # 51 tags on pegs, and peg 52 is bare
    s = room('back', 3.6, 3.6, 2.9, wood('#7a7773', '#5c5956', 4.4, rough=.8), mat('#6d727a', rgb2='#585d65', pat='plaster', ps=4, rough=.9), key=(.55, .56, .60), amb=.09, base=False); p = mat('#c9ccd0', metal=1, rough=.3); [s.add(cyl(.007, .06, 10), p, T(*tagpos(i)) @ T(0, 0, -.03) @ RX(90)) for i in range(52)]
    for i, t in enumerate(TAGS): put(s, ltag(T(*tagpos(i)) @ RZ((i * 37 % 13) - 6), t, .98))
    s.add(rbox(3.2, .03, .10, .008), wood('#6a645e', '#4d4945', 8), T(0, 2.60, -1.75)); put(s, table(.7, .45, .6), T(-1.35, 0, -1.4)); s.light((.0, 2.5, .3), 5, (.95, .97, 1.0), 1.5); return s
SHELF = [(x, y) for y in (1.02, 1.52, 2.02, 2.52) for x in np.linspace(-2.05, 2.05, 12)]; HERO = (SHELF[12 + 6][0], SHELF[12 + 6][1])
@lru_cache(None)
def office(hero=True):
    s = room('office' + str(hero), 5.2, 5.4, 3.3, wood('#5d6168', '#43464d', 4.6, rough=.7), wood('#6b655f', '#4a4642', 5, rough=.35), key=(.20, .25, .36), amb=.05, front=True, base=False); w = wood('#5a544e', '#3f3b37', 6); [s.add(rbox(4.6, .05, .36, .012), w, T(0, y - .026, -2.45)) for y in (1.02, 1.52, 2.02, 2.52)]; [s.add(rbox(.06, 2.4, .36, .012), w, T(x, 1.75, -2.45)) for x in (-2.3, 2.3)]
    for i, (x, y) in enumerate(SHELF):
        if i == 18: continue
        put(s, jarlite(T(x + .03 * np.sin(i * 5), y, -2.42) @ RY(i * 40), .42 + .30 * ((i * 7) % 5) / 4, .98))
    s.add(rbox(3.4, .92, .55, .03), w, T(0, .46, -.95)); s.add(rbox(3.55, .07, .70, .02), wood('#6d6761', '#4c4843', 5, rough=.25), T(0, .955, -.95)); put(s, sign('TO TAKE ONE,\nLEAVE ONE.', 1.05, .52, '#dcdcd6', '#2e343e'), T(-1.85, 1.75, 2.69) @ RY(180)); put(s, sign('TO TAKE ONE,\nLEAVE ONE.', .62, .32, '#dcdcd6', '#2e343e'), T(-1.05, .52, -.67))
    for x, y in ((-1.6, 1.4), (-.5, 2.3), (.6, 1.4), (1.7, 2.3)): s.light((x, y, -1.95), 4.5, (1., .47, .10), .85)
    s.light((0, 2.9, .9), 6, (.58, .72, 1.0), 1.7); s.light((1.6, 2.2, 1.9), 4, (.5, .64, .95), .8); return s
def piano(): b = mat('#3a4152', rough=.2, coat=.8, spec=.7); o = [(rbox(1.5, 1.15, .42, .025), b, T(0, .575, -.1)), (rbox(1.46, .10, .34, .02), b, T(0, .68, .24)), (rbox(1.54, .05, .5, .015), b, T(0, 1.17, -.08))] + [(rbox(.09, .66, .09, .02), b, T(x * .68, .33, .34)) for x in (-1, 1)]; wk, bk = mat('#f3f2ee', rough=.2, coat=.7), mat('#15171c', rough=.25, coat=.7); return o + [(rbox(.044, .022, .20, .004), wk, T(-.66 + i * .0457, .742, .285)) for i in range(29)] + [(rbox(.024, .026, .12, .005), bk, T(-.637 + i * .0457, .762, .25)) for i in range(28) if i % 7 not in (2, 6)]
@lru_cache(None)
def parlor():
    s = room('parlor', 4.6, 4.2, 2.8, mat('#8d86a6', rgb2='#9c95b4', pat='stripe', ps=4, rough=.85), wood('#6d665f', '#4f4a45', 5), key=(.34, .36, .46)); put(s, piano(), T(0, 0, -1.6)); put(s, window(1., 1.2, .0), T(-1.6, 1.6, -2.07)); put(s, sign('J. BELL\nRECITAL NIGHT', .55, .42, '#dddbe2', '#43405c'), T(.25, 1.75, -2.09)); s.add(rbox(.8, .10, .38, .04), mat('#5e5878', rough=.8), T(0, .47, -.82)); [s.add(rbox(.05, .42, .05, .01), wood(), T(x, .21, z)) for x in (-.34, .34) for z in (-.95, -.69)]; s.add(rbox(2.6, .012, 1.6, .004), mat('#5c5674', rgb2='#7a7496', pat='plaid', ps=1.6, rough=.98), T(0, .006, .1)); s.light((.9, 1.9, -1.1), 4, (.85, .88, 1.0), 1.0); s.light((-1.6, 1.7, -1.5), 3.5, (.5, .62, .95), .7); return s
SETS = dict(street=street, dock=dock, flat=flat, bedroom=bedroom, stairs=stairs, laundry=laundry, back=back, office=office, parlor=parlor)
def getset(k): n, *a = k.split(':'); return SETS[n](*[True if q == 'T' else False if q == 'F' else q for q in a])
