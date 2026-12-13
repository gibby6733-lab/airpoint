#!/usr/bin/env python3
"""Frame-by-frame video QC. usage: qc_video.py video.mp4 [shots.json] [--fps N] [--out report.json]
Decodes EVERY frame (downscaled), then checks: dropped/duplicate/black frames, sudden changes between
consecutive frames (away from shot cuts), one-frame glitches (frame differs from both neighbours but the
neighbours match each other), and a flicker score (temporal 2nd difference) per shot and per screen cell."""
import sys, json, subprocess, numpy as np, argparse
ap = argparse.ArgumentParser(); ap.add_argument('video'); ap.add_argument('shots', nargs='?'); ap.add_argument('--fps', type=float, default=0); ap.add_argument('--out')
a = ap.parse_args()
pr = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,r_frame_rate,nb_frames,codec_name,pix_fmt,bit_rate', '-of', 'json', a.video]))['streams'][0]
num, den = map(int, pr['r_frame_rate'].split('/')); fps = a.fps or num / den
W, H = 216, 384
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', a.video, '-vf', f'scale={W}:{H}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
F = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.float32); N = len(F)
shots = json.load(open(a.shots)) if a.shots else []
cuts = {s['f0'] for s in shots} | {s['f0'] + s['n'] for s in shots}
def shot_of(i):
    for s in shots:
        if s['f0'] <= i < s['f0'] + s['n']: return s['id']
    return '?'
g = F.mean(3); ts = lambda i: f'{i / fps:6.2f}s'
d = np.abs(g[1:] - g[:-1]).mean((1, 2)); d = np.concatenate([[0], d])          # d[i] = change from i-1 to i
rep = {'file': a.video, 'frames': N, 'fps': fps, 'size': f"{pr['width']}x{pr['height']}", 'codec': pr['codec_name'], 'pix_fmt': pr['pix_fmt'], 'issues': []}
def add(sev, kind, i, msg): rep['issues'].append({'sev': sev, 'kind': kind, 'frame': int(i), 't': round(i / fps, 3), 'shot': shot_of(i), 'msg': msg})
lum = g.mean((1, 2)); sd = g.std((1, 2))
for i in range(N):
    if sd[i] < 3 and lum[i] > 6 and i < N - 4: add('high', 'flat-frame', i, f'near-uniform frame (std {sd[i]:.1f})')
    if lum[i] < 6 and i < N - 6 and i > 2: add('high', 'black-frame', i, f'black frame (lum {lum[i]:.1f})')
# sudden change away from cuts
for i in range(2, N - 2):
    if i in cuts: continue
    loc = np.median(d[max(1, i - 6):i + 7]); 
    if d[i] > max(3.0 * loc, 4.0) and d[i] > 1.8 * max(d[i - 1], d[i + 1]): add('med', 'sudden-change', i, f'diff {d[i]:.1f} vs local median {loc:.1f}')
# one-frame glitch: i differs from both neighbours while i-1 ~ i+1
for i in range(1, N - 1):
    if i in cuts or i + 1 in cuts: continue
    A, B, C = d[i], d[i + 1], np.abs(g[i + 1] - g[i - 1]).mean()
    if min(A, B) > max(2.5 * C, 2.5): add('high', 'one-frame-glitch', i, f'frame differs from both neighbours ({A:.1f},{B:.1f}) but neighbours match ({C:.1f})')
# frozen / duplicated frames inside moving shots
for i in range(1, N):
    if d[i] < .02 and i not in cuts and i < N - 12 and d[max(0, i - 3):i + 3].max() > .5: add('low', 'duplicate-frame', i, 'identical to previous frame inside a moving shot')
# flicker: temporal second difference, excluding cuts, per shot and per 4x4 screen cell
s2 = np.abs(g[2:] - 2 * g[1:-1] + g[:-2]); ok = np.array([not any(c in (i, i + 1, i + 2) for c in cuts) for i in range(N - 2)])
flick = s2.mean((1, 2)); rep['flicker_median'] = float(np.median(flick[ok])); rep['flicker_p95'] = float(np.percentile(flick[ok], 95))
rep['per_shot'] = {}
for s in shots:
    sel = [i for i in range(s['f0'], s['f0'] + s['n'] - 2) if ok[i]]
    if sel: rep['per_shot'][s['id']] = {'motion': round(float(d[s['f0'] + 1:s['f0'] + s['n']].mean()), 2), 'flicker': round(float(flick[sel].mean()), 2), 'flicker_p95': round(float(np.percentile(flick[sel], 95)), 2)}
rep['motion_median'] = float(np.median(d[1:]))
cells = s2.reshape(-1, 4, H // 4, 4, W // 4).mean((2, 4)); cm = np.median(cells[ok], 0); rep['cell_flicker_median_4x4'] = [[round(float(x), 2) for x in r] for r in cm]
rep['luma_range'] = [round(float(lum.min()), 1), round(float(lum.max()), 1)]
rep['counts'] = {k: sum(1 for x in rep['issues'] if x['kind'] == k) for k in sorted({x['kind'] for x in rep['issues']})}
print(json.dumps({k: v for k, v in rep.items() if k not in ('issues', 'per_shot')}, indent=1))
for x in rep['issues'][:60]: print(f"[{x['sev']:4}] {x['t']:6.2f}s f{x['frame']:4} {x['shot']:8} {x['kind']:17} {x['msg']}")
if a.out: json.dump(rep, open(a.out, 'w'), indent=1)
