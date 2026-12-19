"""Merge the per-chunk film clearance results:  python3 src/merge_clearance.py analysis/p3/clearance_*.json -o analysis/p3/clearance_film.json"""
import json, sys
args = sys.argv[1:]; out = args[args.index('-o') + 1]; files = args[:args.index('-o')]
R = [json.load(open(f)) for f in files]
ov = {}
for r in R:
    for k, v in r['intersecting_pairs'].items():
        e = ov.setdefault(k, dict(frames=[], max_polys=0)); e['frames'] += v['frames']; e['max_polys'] = max(e['max_polys'], v['max_polys'])
md = {}
for r in R:
    for c, v in r['min_distance_mm'].items():
        if c not in md or v['mm'] < md[c]['mm']: md[c] = v
cam = min((r['camera_min_distance_mm'] for r in R), key=lambda d: d['mm'])
flo = min((r['camera_min_height_above_floor_mm'] for r in R), key=lambda d: d['mm'])
res = dict(frames=[min(r['frames'][0] for r in R), max(r['frames'][1] for r in R)], pairs_tested_exactly=sum(r['aabb_pairs_tested_exactly'] for r in R),
           intersecting_pairs=ov, camera_closest_to_any_part=cam, camera_lowest_above_floor=flo, min_distance_mm=md,
           chunk_seconds=[r['seconds'] for r in R])
json.dump(res, open(out, 'w'), indent=1)
print('frames', res['frames'], 'pairs', res['pairs_tested_exactly'], 'INTERSECTING', len(ov), 'chunk secs', res['chunk_seconds'])
for k, v in ov.items(): print('  ', k, 'n=%d' % len(v['frames']), v['frames'][:3], '..', v['frames'][-2:], 'max', v['max_polys'])
print('camera closest', cam, '\ncamera above floor', flo)
for c, v in sorted(md.items(), key=lambda kv: kv[1]['mm']): print('  %-46s %8.3f  %s' % (c, v['mm'], v['at']))
