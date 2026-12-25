"""Review sheets from a rendered video: two frames of every shot. python review.py VIDEO. Engine format: X @Nullholt."""
import sys; from film import *
c = cv2.VideoCapture(sys.argv[1]); fps = c.get(5); R = []
for i, s in enumerate(TL):
    p = []
    for u in (.12, .85): c.set(1, int((s['t0'] + u * (s['t1'] - s['t0'])) * fps)); ok, f = c.read(); assert ok, i; p.append(cv2.resize(f, (180, 320), interpolation=3))
    p = np.concatenate(p, 1); cv2.putText(p, str(i), (5, 20), 0, .6, (0, 255, 255), 2); R.append(p)
for n, k in enumerate(range(0, len(R), 30)): B = R[k:k + 30]; B += [np.zeros_like(R[0])] * (-len(B) % 6); cv2.imwrite(f'../tmp/review{n}.jpg', np.concatenate([np.concatenate(B[j:j + 6], 1) for j in range(0, len(B), 6)]))
