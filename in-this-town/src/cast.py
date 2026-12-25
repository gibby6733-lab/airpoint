"""Cast approval sheet: full bodies, close-ups, expressions and story props."""
import sys, os, time
from multiprocessing import Pool
from chars import *
OUT = os.path.join(HERE, '..', 'out'); os.makedirs(OUT, exist_ok=True); SS = int(os.environ.get('SS', 2))
def studio():
    s = Set('studio'); a = np.linspace(0, np.pi / 2, 14); pr = [(8, 0)] + [(-2.4 - 1.4 * np.sin(k), 1.4 - 1.4 * np.cos(k)) for k in a] + [(-3.8, 6)]
    P = np.array([[(x, y, z) for z, y in pr] for x in (-7, 7)], float); d = np.gradient(P[0], axis=0); N = norm(np.stack([0 * d[:, 0], -d[:, 2], d[:, 1]], -1)); N = np.stack([N, N]); s.add(grid(P, N, np.zeros(P.shape[:2] + (2,))), mat('#8a94a3', rough=.7, spec=.3, pat='plaster', ps=3, rgb2='#7f899a', pa=.3))
    s.sun = ((-.45, -.75, -.72), (.74, .64, .53)); s.fill = ((.75, -.45, -.55), (.13, .17, .24)); s.zen, s.hor, s.gnd = (.27, .30, .36), (.22, .235, .27), (.10, .095, .095); s.bounds = ((-3, 0, -3.2), (3, 3.2, 3)); s.cell = .4; s.light((1.3, 2.3, -1.6), 5, '#cfe0ff', 1.3); s.light((-1.5, 2.0, -1.5), 5, '#ffe6cf', .8); return s
def shot(a):
    n, W, H, who, kw, eye, look, fov = a; st = bake(studio(), threads=1); d, L = [], []
    if who == 'props':
        d, L = jar(T(-.30, 0, 0), 1.6, phase=1.3); d = d + tag(T(.33, .42, .05) @ RY(-10), 2.6) + notepad(T(.02, .135, .22) @ RY(-6) @ RX(-16) @ S(1.25), 'Thief.')
    elif who:
        d, J = person(who, RY(kw.pop('yaw', 0)), **kw)
        if who == 'collector' and H > W: p = J['R'][:3, 3]; j, L = jar(T(p[0], p[1] + .035, p[2] + .02), 1.0, phase=.4); d = d + j
    st_ = {}; im = frame(st, d, Cam(eye, look, fov), W, H, SS, focus=float(np.linalg.norm(np.subtract(eye, look))) - .2, dof=6, shr=1.8, shc=(0, .8, 0), seed=3, lights=L, stats=st_); return n, im, st_['bad'], st_['tri']
def _hair(n): hair(n); return n
def _bake(): bake(studio(), threads=4); return 1
def main():
    J = []; P = dict(kid=dict(expr='neutral', yaw=10, aL=(38, 10, 62), aR=(6, 9, 14), head=(4, 0, 3)), theo=dict(expr='soft', yaw=-10, head=(6, 2, -3), aR=(8, 9, 20), aL=(-4, 9, 12)), collector=dict(expr='neutral', yaw=8, aR=(34, 8, 62), look=(-.4, .2)), mom=dict(expr='smile', yaw=-8, head=(0, 0, 5), aL=(20, 12, 70), aR=(6, 10, 18)), bell=dict(expr='smile', yaw=8, aL=(30, 4, 70), aR=(30, 4, 70)), baker=dict(expr='laugh', yaw=-8, aL=(-14, 30, 78), aR=(10, 14, 20)))
    for w in CAST: k = CAST[w]['h']; J.append(('full_' + w, 400, 760, w, P[w], (0, 1.14, 5.6), (0, .96, 0), 23.5)); y = (.60 + .53 + .055 + HY) * k; J.append(('close_' + w, 400, 400, w, dict(expr={'theo': 'neutral', 'collector': 'suspicious'}.get(w, 'soft'), yaw=14), (0, y + .04, 2.6), (0, y + (.05 if w in ('bell', 'baker') else 0), 0), (20.5 if w in ('bell', 'baker') else 17.5) * k ** .5))
    for e in ('smile', 'shock', 'cry', 'laugh', 'angry', 'blink'): y = 1.41 * .8; J.append(('ex_' + e, 400, 400, 'kid', dict(expr=e, yaw=-8, tears=.8 if e == 'cry' else 0), (0, y + .02, 2.6), (0, y - .01, 0), 14))
    J.append(('props', 800, 400, 'props', {}, (0, .75, 2.6), (0, .21, .06), 17)); only = sys.argv[1:]; J = [j for j in J if not only or j[0] in only]; t = time.time()
    with Pool(4) as p: # sculpt and bake once in parallel; every worker then reads the cache
        p.map(_hair, list(HAIR), 1); p.apply(_bake)
        R = {n: im for n, im, b, k in p.imap_unordered(shot, J, 1) if not print(f'{n} tris={k} bad={b}', flush=True)}
    print('rendered', len(R), 'in', round(time.time() - t, 1), 's')
    if only: cv2.imwrite(os.path.join(OUT, 'castpart.png'), np.concatenate([cv2.resize(R[j[0]], (int(j[1] * 760 / j[2]), 760)) for j in J], 1)[..., ::-1]); return
    s, c = canvas(2400 + 140, 2150); c.clear(skia.Color(24, 27, 34)); ink = pt('#f2efe8'); dim = pt('#9aa3b2'); big = skia.Font(typeface('OpenSans', 800), 54); f1 = skia.Font(typeface('OpenSans', 700), 30); f2 = skia.Font(typeface('OpenSans', 500), 23)
    def put(im, x, y): a = np.dstack([im, np.full(im.shape[:2], 255, 'u1')]); c.drawImage(skia.Image.fromarray(np.ascontiguousarray(a), skia.kRGBA_8888_ColorType), x, y)
    c.drawString('THE SOUND COLLECTOR  /  cast sheet', 20, 72, big, ink); c.drawString('Rendered in code on CPU. Engine format: X @Nullholt', 1880, 68, f2, dim)
    for i, w in enumerate(CAST): x = 20 + i * 420; put(R['full_' + w], x, 110); put(R['close_' + w], x, 880); c.drawString(NAMES[w], x + 8, 1318, f1, ink)
    for i, e in enumerate(('smile', 'shock', 'cry', 'laugh', 'angry', 'blink')): x = 20 + i * 280; put(cv2.resize(R['ex_' + e], (270, 270), interpolation=cv2.INTER_AREA), x, 1370); c.drawString(e, x + 8, 1676, f2, dim)
    put(R['props'], 1720, 1350); c.drawString('Sound jar (gold), debt tag (red), notepad', 1728, 1790, f2, dim); c.drawString("The Girl's six expressions", 20, 1740, f1, ink); im = pix(s)[:1810, :, :3]; cv2.imwrite(os.path.join(OUT, 'cast.jpg'), im[..., ::-1], [1, 93]); print('cast.jpg', im.shape)
if __name__ == '__main__': main()
