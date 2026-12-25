"""Timeline, camera rig, captions and draw(t). Engine format: X @Nullholt (CC-BY-4.0)."""
import json, re, sys
from kit import *
import shots1, shots2, shots3
AU = os.path.join(HERE, '..', 'audio'); WORDS = json.load(open(os.path.join(AU, 'words.json'))); DUR = round(WORDS[-1]['b'] + 2.6, 2)
nw = lambda w: re.sub(r"[^a-z0-9'-]", '', w.lower())
def timeline():
    i = 0
    for s in SHOTS:
        t = [nw(w) for w in s['ph'].split()]
        for j in range(i, len(WORDS)):
            if [nw(w['w']) for w in WORDS[j:j + len(t)]] == t: break
        else: raise SystemExit(f"phrase not found after word {i}: {s['ph']}")
        assert j == i or s['ph'] == '', f"words skipped before '{s['ph']}': {' '.join(w['w'] for w in WORDS[i:j])}"
        s['t0'] = max(0, WORDS[j]['a'] - s['lead']) if j else 0.; s['w'] = (j, j + len(t)); i = j + len(t)
    assert i == len(WORDS), 'uncovered words: ' + ' '.join(w['w'] for w in WORDS[i:]); X = []
    for a, b in zip(SHOTS, SHOTS[1:] + [None]):
        a['t1'] = b['t0'] if b else DUR; X.append(a)
        end, cur, at = a['t1'], a, a['t0'] # follow-up angles: seconds after the previous cut, or before the end if negative
        for dt, kw in a['f'].__dict__.get('after', []):
            at = end + dt if dt < 0 else at + dt; n = dict(a, **kw); n['t0'], n['t1'], n['ph'] = at, end, '~' + a['ph']; cur['t1'] = at; X.append(n); cur = n
    return X
TL = timeline(); assert all(s['t1'] - s['t0'] > .2 for s in TL), [(s['ph'], s['t1'] - s['t0']) for s in TL if s['t1'] - s['t0'] <= .2]; assert all(abs(a['t1'] - b['t0']) < 1e-6 for a, b in zip(TL, TL[1:]))
def cam_at(s, t):
    u = (t - s['t0']) / max(s['t1'] - s['t0'], .01); k = s['push'] * (.35 * ease(u) + .65 * u); e = s['eye'] + (s['look'] - s['eye']) * k; h = .0045 * s['shake'] * np.linalg.norm(s['look'] - s['eye']); g = s['t0'] * 3 + (t - s['t0']); n = lambda a: np.sin(g * 2.1 + a) * .6 + np.sin(g * 3.7 + a * 2.3) * .3 + np.sin(g * 7.1 + a * 1.7) * .12
    l = s['look'] + h * np.array([n(0), n(2), 0]); e = e + h * .6 * np.array([n(4), n(6), n(5)]); r = s['roll'] * (.4 + .6 * u) + .25 * n(1)
    if s['jolt'] and t - s['t0'] < .14: q = (1 - (t - s['t0']) / .14) * .05 * np.linalg.norm(s['look'] - s['eye']); l = l + q * np.array([np.sin(t * 160), np.cos(t * 130), 0])
    if s['whip'] and t - s['t0'] < .16: l = l + np.array([1, 0, 0]) * s['whip'] * (1 - ease((t - s['t0']) / .16))
    return Cam(e, l, s['fov'] - s['zoom'] * u, r)
def caption(im, t, W, H):
    w = next((x for x in reversed(WORDS) if x['a'] - .02 <= t), None)
    if w is None: return im
    i = WORDS.index(w); end = min(WORDS[i + 1]['a'] - .02 if i + 1 < len(WORDS) else 1e9, w['b'] + .38); big = w['w'].startswith('MINE'); end = w['b'] + .75 if big else end
    if t > end: return im
    k = W / 720; a = t - w['a'] + .02; s, c = canvas(W, H); c.clear(0); tx_ = w['w'].strip('.,') if not big else 'MINE'; f = skia.Font(typeface('OpenSans', 800), (92 if big else 47) * k); f.setEdging(skia.Font.Edging.kAntiAlias); z = (1.35 - .35 * ease(a / .12)) if big else (.86 + .14 * ease(a / .10)); wd = f.measureText(tx_); y = H * .585
    c.translate(W / 2, y); c.scale(z, z); x, b = -wd / 2, (32 if big else 16) * k; c.drawString(tx_, x, b + 3 * k, f, pt('#000000', .45, (9 if big else 8) * k, 5 * k)); c.drawString(tx_, x, b, f, pt('#4a2a08' if big else '#0d0f14', 1, (13 if big else 12.8) * k)); c.drawString(tx_, x, b, f, pt('#ffcc40' if big else '#ffffff')); o = pix(s).astype('f4'); A = o[..., 3:] / 255; return (im * (1 - A) + o[..., :3] + .5).clip(0, 255).astype('u1')
def draw(t, W, H, ss=2, fps=30, cap=True, stats=None):
    s = next((x for x in TL if x['t0'] <= t < x['t1']), TL[-1]); c = Ctx(t - s['t0'], s['t0'], s['t1'] - s['t0']); s['f'](c, (t - s['t0']) / (s['t1'] - s['t0']), t - s['t0']); cam = cam_at(s, t); pv = cam_at(s, max(t - .5 / fps, s['t0'])); d = np.linalg.norm(cam.look - cam.eye); st = getset(s['set'])
    if s['face'] or s['wide'] is False: # soft cool face light near the lens in the dark sets
        k = next((v for n, v in (('night', .85), ('rain', .75), ('dusk', .35), ('office', .62), ('stairs', .55), ('back', .75), ('dawn', .22)) if n in s['set']), 0) * (1 if s['face'] else .45)
        if k: r_ = np.cross(cam.look - cam.eye, (0, 1, 0)); r_ /= np.linalg.norm(r_); c.light(cam.look + (cam.eye - cam.look) * .75 + r_ * .5 + np.array([0, .45, 0]), 3.2, (.86, .92, 1.0), k)
    im = frame(st, c.inst, cam, W, H, ss, focus=(cam.look - cam.eye) @ (np.array(c.J[s['focus']]['head'])[:3, 3] - cam.eye) / d - .16 if isinstance(s['focus'], str) else d * s['focus'] if s['focus'] else d - .2 if s['face'] else d, dof=s['dof'] * (.45 if s['wide'] else 1), prev=pv, shr=float(np.clip(d * 1.25, 1.6, 9)), shc=s['look'], lights=c.lights, glows=c.glows, seed=int(round(t * fps)) % 997, stats=stats); return caption(im, t, W, H) if cap else im
if __name__ == '__main__':
    D = [s['t1'] - s['t0'] for s in TL]; print(len(TL), 'shots, film', DUR, 's, avg', round(np.mean(D), 2), 'max', round(max(D), 2), TL[int(np.argmax(D))]['ph'], '| min', round(min(D), 2), TL[int(np.argmin(D))]['ph']); W = [s['ph'] for a, s in zip(TL, TL[1:]) if a['wide'] and s['wide']]; print('back-to-back wides:', W or 'none')
