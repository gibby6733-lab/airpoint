"""Print the choreography timeline as a markdown table (seconds and frames), straight from choreography.py:
   python3 src/timeline_report.py > analysis/p3/timeline_table.md"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import choreography as C
F = C.FPS
def row(what, a, b, note=''):
    return '| %s | %.2f – %.2f | %d – %d | %s |' % (what, a, b, round(a * F), round(b * F), note)
print('| Action | Time (s) | Frames | Notes |\n|---|---|---|---|')
print(row('Engine runs, coasts to rest (crank 0 → 1440°)', 0, 5, 'push-in; ends at a multiple of 720°'))
for g, label, note in (('rocker', 'Rocker assemblies (rockers + shaft + pedestals) lift', '360 mm along each bank bore axis; bank A then B'),
                       ('pushrod', 'Pushrods withdraw', '200 mm: 40 mm along own axis, then along bore axis; staggered front to rear'),
                       ('head', 'Cylinder heads lift (with valves and springs)', '300 mm; bank A then B'),
                       ('lifter', 'Lifters withdraw from their guides', '110 mm along bore axis')):
    (d0, d1), (r0, r1) = C.WIN[g]
    print(row(label, d0, d1, note))
for r, (ph, cs) in enumerate(C.ROUNDS_OUT):
    a = C.R_OUT0 + C.RD * r
    print(row('Round %d out: crank turns to %d° (BDC of cyl %s), caps drop, piston sets rise' % (r + 1, ph, ' & '.join(map(str, cs))), a, a + C.RD, 'turn %.1f s, cap drop %.2f s, rise 0.9 s' % (0.4, 0.35)))
print(row('Crank unit (bedplate + main bearings + crank + caps) drops 300 mm', *C.WIN['bed'][0], 'cam frozen: timing drive disengaged'))
print(row('Crank macro: crank turns 2160° (3 engine cycles), crank only', *C.MACRO, 'camera orbits crank pins and counterweights'))
print(row('Crank unit rises and re-seats', *C.WIN['bed'][1]))
for q, (ph, cs) in enumerate(C.ROUNDS_IN):
    a = C.R_IN0 + C.RD * q
    print(row('Round %d in: sets descend onto BDC of cyl %s at %d°, caps rise' % (q + 1, ' & '.join(map(str, cs)), ph), a, a + 1.2, 'then crank turns %s' % ('90°' if q < 3 else '135° to park at 4320°')))
for g, label in (('lifter', 'Lifters seat'), ('head', 'Cylinder heads lower'), ('pushrod', 'Pushrods seat'), ('rocker', 'Rocker assemblies lower')):
    print(row(label, *C.WIN[g][1]))
print(row('Hero hold: engine spins up and winds down to rest', C.SPINUP, 60.0, 'sound decays with it'))
