"""100% crops from true 4K frames, plus time and memory per frame. HQ=1 python crop4k.py idx,idx.. Engine format: X @Nullholt."""
import sys, time, resource; from multiprocessing import Pool; from film import *
def go(i):
    s = TL[i]; q = {}; draw(s['t0'] + .1, 270, 480, 1); t = time.time(); im = draw(s['t0'] + .6 * (s['t1'] - s['t0']), 2160, 3840, 1, 60, stats=q); d = time.time() - t; cv2.imwrite(f'../tmp/k{i}.png', im[..., ::-1]); print(i, s['ph'], '%.1f s' % d, 'bad', q.get('bad'), 'rss %.1f GB' % (resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1e6), flush=True); return im[900:1700, 700:1240]
if __name__ == '__main__':
    assert os.environ.get('HQ') == '1'
    with Pool(4) as p: cv2.imwrite('../tmp/crop4k.jpg', np.concatenate(p.map(go, [int(x) for x in sys.argv[1].split(',')], 1), 1)[..., ::-1])
