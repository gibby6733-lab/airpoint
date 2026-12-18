#!/usr/bin/env python3
"""Frame QC for a rendered frame folder. usage: qc.py <frames_dir> <cuts.json> [out.json]
cuts.json = list of cut times in seconds (shot boundaries). Exit code 1 if any finding.
Finds: undecodable/black/white-flash frames, brightness jumps away from cuts, flicker (frame-to-frame
oscillation in regions that should be steady), sudden pops (a region changing hard for 1-3 frames then reverting)."""
import sys, json, glob
import numpy as np
from PIL import Image
d, cuts = sys.argv[1], json.load(open(sys.argv[2])); FPS = 30
fs = sorted(glob.glob(d + '/f*.png')); F = []; bad = []; L = []
for f in fs:
    try: im = Image.open(f); im.load(); a = np.asarray(im.convert('L').resize((135, 240)), dtype=np.float32)
    except Exception: bad.append(f); a = F[-1] if F else np.zeros((240, 135), np.float32)
    F.append(a); L.append(a.mean())
near_cut = lambda i, w=14: any(abs(i / FPS - c) * FPS <= w for c in cuts)
find = []
if bad: find.append(('undecodable', bad))
for i, l in enumerate(L):
    if l < 12 and not near_cut(i): find.append(('black frame away from a cut', i, round(float(l))))
    if l > 215 and not near_cut(i, 4): find.append(('white flash', i, round(float(l))))
for i in range(1, len(F)):
    dm = np.abs(F[i] - F[i - 1]).mean()
    if dm > 14 and not near_cut(i): find.append(('big frame jump away from a cut', i, round(float(dm), 1)))
# flicker: tile grid, look for A-B-A patterns (frame i differs from both neighbours but neighbours agree)
H, W = F[0].shape; th, tw = H // 8, W // 6
for i in range(1, len(F) - 1):
    if near_cut(i): continue
    for ty in range(8):
        for tx in range(6):
            s = (slice(ty * th, (ty + 1) * th), slice(tx * tw, (tx + 1) * tw))
            a, b, c = F[i - 1][s], F[i][s], F[i + 1][s]
            ab, bc, ac = np.abs(a - b).mean(), np.abs(b - c).mean(), np.abs(a - c).mean()
            gm = max(1.0, (np.abs(F[i] - F[i - 1]).mean() + np.abs(F[i + 1] - F[i]).mean()) / 2)  # camera-motion baseline
            if ab > max(9, 4 * gm) and bc > max(9, 4 * gm) and ac < ab * .35 and (b.mean() - a.mean()) * (b.mean() - c.mean()) > 4: find.append(('flicker/pop in region', i, (ty, tx), round(float(ab), 1)))
print('frames', len(fs), 'findings', len(find))
for x in find[:80]: print(' ', x)
json.dump([list(map(str, x)) for x in find], open(sys.argv[3] if len(sys.argv) > 3 else '/tmp/qc_findings.json', 'w'))
sys.exit(1 if find else 0)
