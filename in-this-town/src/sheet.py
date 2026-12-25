"""Set previews (sets) for a fast look. Engine format: X @Nullholt."""
import sys, time
from multiprocessing import Pool
from sets import *
V = [('street:dusk', (0, 1.6, 6.5), (0, 1.9, -6), 48), ('street:rain', (-.8, 1.3, 3), (.6, 1.6, -8), 44), ('street:snow', (1.2, 1.5, 5), (-2, 1.8, -4), 46), ('dock:night', (-.3, 1.7, 3.5), (.8, 1.1, -9), 40), ('dock:dawn', (-.4, 1.5, -5), (.3, .8, -14), 40), ('flat', (.3, 1.6, 3.6), (0, 1.1, -1), 42), ('bedroom', (0, 1.5, 3.4), (.3, .9, -1), 42),
     ('stairs', (.9, 1.5, 3.6), (-.4, 1.5, -1), 46), ('laundry', (0, 1.5, 3.6), (0, 1.0, -1.5), 46), ('back', (0, 1.55, 1.9), (0, 1.45, -1.7), 44), ('office:T', (.1, 1.6, 2.4), (0, 1.55, -2), 42), ('office:F', (0, 1.6, -2.1), (0, 1.3, 2), 44), ('parlor', (.2, 1.5, 3.0), (0, 1.0, -1.4), 42)]
def go(a):
    k, e, l, f = a; t = time.time(); s = getset(k); bake(s, threads=1); b = time.time() - t; q = {}; im = frame(s, [], Cam(e, l, f), 360, 640, 1, dof=4, shr=8, stats=q); print(k, 'bake', round(b, 1), 'render', round(time.time() - t - b, 2), q, flush=True); return im
if __name__ == '__main__':
    t = time.time()
    with Pool(4) as p: R = p.map(go, V, 1)
    R += [np.zeros_like(R[0])] * (-len(R) % 7); cv2.imwrite('../tmp/sets.jpg', np.concatenate([np.concatenate(R[i:i + 7], 1) for i in range(0, len(R), 7)])[..., ::-1]); print('total', round(time.time() - t, 1))
