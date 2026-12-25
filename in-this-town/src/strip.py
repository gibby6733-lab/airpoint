"""Motion check: python strip.py VIDEO shot,shot.. -> 6 consecutive moments of each shot in a row."""
import sys; from film import *
c = cv2.VideoCapture(sys.argv[1]); fps = c.get(5); I = [int(x) for x in sys.argv[2].split(',')]; R = []
for i in I:
    s = TL[i]; row = []
    for u in np.linspace(.03, .95, 6): c.set(1, int((s['t0'] + u * (s['t1'] - s['t0'])) * fps)); ok, f = c.read(); row.append(cv2.resize(f, (180, 320)) if ok else np.zeros((320, 180, 3), 'u1'))
    r = np.concatenate(row, 1); cv2.putText(r, str(i), (6, 24), 0, .7, (0, 255, 255), 2); R.append(r)
R += [np.zeros_like(R[0])] * (len(R) % 2); cv2.imwrite('../tmp/strip.jpg', np.concatenate([np.concatenate(R[k:k + 2], 1) for k in range(0, len(R), 2)]))
