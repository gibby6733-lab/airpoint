"""Phase 4 review metrics from rendered frames and the camera path.
  python3 -I src/review_metrics.py renders/p3prev/f_ analysis/p4/review_metrics.json
Per frame: mean luma, % crushed black, % clipped white, frame-to-frame change (flicker spikes), subject fill of the frame.
Per camera path: speed (mm/s) and look-direction rate (deg/s)."""
import json, math, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import choreography as C
prefix, out = sys.argv[1], sys.argv[2]
rows, prev = [], None
for f in range(C.NFRAMES):
    im = np.asarray(Image.open('%s%04d.png' % (prefix, f)).convert('L'), dtype=np.float32)
    mean = float(im.mean()); black = float((im < 6).mean() * 100); white = float((im > 250).mean() * 100)
    diff = float(np.abs(im - prev).mean()) if prev is not None else 0.0
    # subject fill: bounding box of pixels clearly brighter than the background (floor excluded by a column/row test is not possible, so use a high threshold)
    ys, xs = np.nonzero(im > 70)
    fill = float((xs.max() - xs.min()) / im.shape[1] * (ys.max() - ys.min()) / im.shape[0]) if len(xs) > 50 else 0.0
    cx = float(xs.mean() / im.shape[1]) if len(xs) > 50 else -1; cy = float(ys.mean() / im.shape[0]) if len(xs) > 50 else -1
    rows.append(dict(f=f, t=round(f / 30, 3), mean=round(mean, 2), black=round(black, 2), white=round(white, 3), diff=round(diff, 3), fill=round(fill, 3), cx=round(cx, 3), cy=round(cy, 3)))
    prev = im
cam = []
for f in range(1, C.NFRAMES):
    (l0, t0, _a, _b), (l1, t1, _c, _d) = C.camera((f - 1) / 30), C.camera(f / 30)
    v = math.dist(l0, l1) * 30
    d0 = np.array(t0) - np.array(l0); d1 = np.array(t1) - np.array(l1)
    ang = math.degrees(math.acos(max(-1, min(1, d0 @ d1 / (np.linalg.norm(d0) * np.linalg.norm(d1)))))) * 30
    cam.append(dict(f=f, speed_mm_s=round(v, 1), look_deg_s=round(ang, 2)))
json.dump(dict(frames=rows, camera=cam), open(out, 'w'))
m = np.array([r['mean'] for r in rows]); d = np.array([r['diff'] for r in rows])
print('luma mean min/mean/max %.1f %.1f %.1f' % (m.min(), m.mean(), m.max()))
print('worst dark frames (mean luma):', [(r['f'], r['mean']) for r in sorted(rows, key=lambda r: r['mean'])[:6]])
print('frame-to-frame change: median %.2f, 99.5th pct %.2f, top:' % (np.median(d), np.percentile(d, 99.5)), [(r['f'], r['diff']) for r in sorted(rows, key=lambda r: -r['diff'])[:8]])
print('white-clipped >0.5%% of pixels:', [(r['f'], r['white']) for r in rows if r['white'] > 0.5][:10])
sp = sorted(cam, key=lambda c: -c['speed_mm_s'])[:4]; la = sorted(cam, key=lambda c: -c['look_deg_s'])[:4]
print('camera top speeds', sp); print('camera top look rates', la)
