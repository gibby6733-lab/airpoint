import sys, time, math, os, bpy
sys.path.insert(0, ''+__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'')
import cityset as cs
OUT = cs.D + 'frames/'; os.makedirs(OUT, exist_ok=True)
FPS = 30; N = 150
s = cs.reset(); s.cycles.samples = 14
s.render.resolution_x = 540; s.render.resolution_y = 960
cam, tgt = cs.camera((0,-8,2), (0,40,3))
cs.build_all(cam)
# moving car for aerial shot
before = set(bpy.data.objects.keys())
cs.car((0,0), (.05,.3,.6))
mover = bpy.data.objects.new('mover', None); bpy.context.collection.objects.link(mover)
for n in set(bpy.data.objects.keys()) - before - {'mover'}: bpy.data.objects[n].parent = mover
mover.location = (0, -30, 0)
# walking officer images
imgs = {k: bpy.data.images.load(cs.D + f'figs/{k}.png') for k in ('officer','officer_a','officer_b')}
tex = [n for n in bpy.data.materials['officer'].node_tree.nodes if n.type == 'TEX_IMAGE'][0]
officer = bpy.data.objects['officer']; driver = bpy.data.objects['drv.001']
for o in bpy.data.objects:   # hide the aerial-only mover from other shots handled by location
    pass
ease = lambda t: t*t*(3-2*t)
lerp = lambda a,b,t: a + (b-a)*t
def lerp3(a,b,t): return tuple(lerp(a[i],b[i],t) for i in range(3))
def pop(f):   # squash/pop-in scale
    if f > 9: return 1.0
    t = f/9; return 0.8 + 0.2*t + 0.14*math.sin(t*math.pi)
start = int(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else 0
end = int(sys.argv[sys.argv.index('--')+2]) if '--' in sys.argv else N
for f in range(start, end):
    t = f/FPS
    dx, dy = math.sin(t*2.3)*.02, math.cos(t*1.9)*.02
    officer.scale = (1,1,1); driver.scale = (1,1,1)
    if f < 45:       # A: driver close-up push-in
        u = ease(f/44); L = (2.5,20.55,1.5); l2 = (2.5,19.95,1.52)
        cam.location = tuple(a+b for a,b in zip(lerp3(L,l2,u),(dx,dy*.3,dy))); tgt.location = (2.5,19.2,1.55); cam.data.lens = 24
        k = pop(f); driver.scale = (k,k,k); driver.location.z = -.38 + math.sin(t*9)*.015
        mover.location.y = -30
    elif f < 90:     # B: aerial push-down, car driving
        g = f-45; u = ease(g/44)
        cam.location = lerp3((0,-104,52),(0,-92,40),u); tgt.location = lerp3((0,-62,0),(0,-58,0),u); cam.data.lens = 24
        mover.location.y = lerp(-30,-84,g/44)
    else:            # C: officer walking beside taxi, low tracking
        g = f-90; u = g/59; oy = lerp(36.5,42.0,u)
        officer.location = (-1.35, oy, 0.0 + abs(math.sin(g*.55))*.05)
        tex.image = imgs['officer_a' if (g//5)%2==0 else 'officer_b']
        cam.location = (1.0+dx, oy-5.5, .7+dy); tgt.location = (-1.8, oy+1.8, 1.25); cam.data.lens = lerp(22,25,u)
        k = pop(g); officer.scale = (k,k,k); mover.location.y = -30
    s.render.filepath = f'{OUT}f_{f:04d}.png'
    t0 = time.time(); bpy.ops.render.render(write_still=True); print('frame', f, round(time.time()-t0,1), flush=True)
print('DONE')
