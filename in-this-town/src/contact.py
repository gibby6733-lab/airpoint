"""Contact sheet: one frame of every shot (or named indices). python contact.py [idx,idx..]. Engine format: X @Nullholt."""
import sys, time
from multiprocessing import Pool
from film import *
def warm(k): bake(getset(k), threads=1)
def go(i):
    s = TL[i]; t = s['t0'] + .62 * (s['t1'] - s['t0']); q = {}
    try: im = draw(t, 270, 480, 2, stats=q)
    except Exception as e: import traceback; traceback.print_exc(); return i, np.full((480, 270, 3), 90, 'u1'), str(e)
    im = im.copy(); cv2.putText(im, str(i), (6, 22), 0, .6, (0, 0, 0), 4); cv2.putText(im, str(i), (6, 22), 0, .6, (255, 255, 255), 1); return i, im, q.get('bad', 0)
if __name__ == '__main__':
    t = time.time(); I = [int(x) for x in sys.argv[1].split(',')] if len(sys.argv) > 1 else list(range(len(TL)))
    with Pool(4) as p:
        p.map(warm, sorted({TL[i]['set'] for i in I}), 1); print('bakes', round(time.time() - t, 1), flush=True); R = p.map(go, sorted(I, key=lambda i: TL[i]['set']), 2)
    R.sort(key=lambda r: r[0]); print('problems:', [(r[0], r[2]) for r in R if r[2]] or 'none')
    for n, k in enumerate(range(0, len(R), 24)):
        B = [r[1] for r in R[k:k + 24]]; B += [np.zeros_like(B[0])] * (-len(B) % 8); cv2.imwrite(f'../tmp/contact{n}.jpg', np.concatenate([np.concatenate(B[i:i + 8], 1) for i in range(0, len(B), 8)])[..., ::-1])
    print('total', round(time.time() - t, 1))
