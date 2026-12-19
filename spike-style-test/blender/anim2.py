import sys, time, math, os, bpy
from mathutils import Matrix
sys.path.insert(0, ''+__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'')
import cityset as cs
OUT = cs.D + 'frames2/'; os.makedirs(OUT, exist_ok=True)
FPS = 30; N = 225
s = cs.reset(); s.cycles.samples = 24
s.render.resolution_x = 540; s.render.resolution_y = 960
cam, tgt = cs.camera((0,-8,2), (0,40,3))
O = bpy.data.objects
TAXI8 = []
_orig = cs.taxi
def _tw(loc, *a, **k):
    b = set(O.keys()); _orig(loc, *a, **k)
    if tuple(loc) == (-3,66): TAXI8.extend(set(O.keys()) - b)
cs.taxi = _tw
cs.build_all(cam)
def group(pred, name, origin=(0,0,0)):
    e = O.new(name, None); bpy.context.collection.objects.link(e); e.location = origin
    bpy.context.view_layer.update()
    for o in list(O):
        if o is not e and o.parent is None and pred(o):
            o.parent = e; o.matrix_parent_inverse = e.matrix_world.inverted()
    return e
# rotor spin group
rot = group(lambda o: o.name.startswith(('rotor','hole','hub','lug')), 'rotor_grp', (-4.02,41.45,.38))
# chase taxi group (taxi at (-3,66))
t8 = group(lambda o: o.name in TAXI8, 'taxi8')
officer2 = O['officer2']; driver = O['drv.002']; dig = O['dig']; dig0 = O['dig0']
ease = lambda t: t*t*(3-2*t)
lerp = lambda a,b,t: a + (b-a)*t
def lerp3(a,b,t): return tuple(lerp(a[i],b[i],t) for i in range(3))
def pop(f):
    if f > 9: return 1.0
    t = f/9; return 0.96 + 0.04*t + 0.07*math.sin(t*math.pi)
start = int(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else 0
end = int(sys.argv[sys.argv.index('--')+2]) if '--' in sys.argv else N
for f in range(start, end):
    t = f/FPS; dx, dy = math.sin(t*2.3)*.02, math.cos(t*1.9)*.02
    for o in (officer2, driver): o.scale = (1,1,1)
    officer2.hide_render = True; dig.hide_render = False; dig0.hide_render = True; dig.scale = (1,1,1); dig0.scale = (1,1,1)
    shot, g = f//45, f%45; u = ease(g/44)
    if shot == 0:     # street dolly forward
        cam.location = lerp3((0,-8,1.8),(0,14,1.8),u); cam.location.x += dx; cam.location.z += dy; tgt.location = (0,50,4); cam.data.lens = 20
    elif shot == 1:   # brake rotor macro, spinning
        cam.location = lerp3((-5.1,40.6,.5),(-4.7,41.0,.46),u); tgt.location = (-4.1,41.45,.4); cam.data.lens = 30
        rot.rotation_euler.x = -t*9
    elif shot == 2:   # scoreboard, digit flips 0 -> 2, officer pops in
        cam.location = lerp3((-3.5,44,3.0),(-3.9,46.5,3.3),u); tgt.location = (-8.4,55,5.3); cam.data.lens = 22
        showing2 = g >= 24
        dig.hide_render = not showing2; dig0.hide_render = showing2
        if 20 <= g < 28:   # flip squash
            k = abs(math.cos((g-20)/8*math.pi)); (dig if showing2 else dig0).scale = (1,k,1)
        if g >= 26:
            officer2.hide_render = False; k = pop(g-26); officer2.scale = (k,k,k)
    elif shot == 3:   # sunglasses driver push-in
        cam.location = lerp3((-3.5,8.9,1.5),(-3.5,8.4,1.52),u); cam.location.x += dx; cam.location.z += dy; tgt.location = (-3.5,7.2,1.55); cam.data.lens = 22
        k = pop(g); driver.scale = (k,k,k)
    else:             # front chase: taxi drives toward camera, camera retreats
        t8.location.y = lerp(0,9,g/44); cam.location = (-3+dx, lerp(75,85,g/44), .8+dy); tgt.location = (-3, 66+t8.location.y, 1.2); cam.data.lens = 22
    s.render.filepath = f'{OUT}f_{f:04d}.png'
    t0 = time.time(); bpy.ops.render.render(write_still=True); print('frame', f, round(time.time()-t0,1), flush=True)
print('DONE')
