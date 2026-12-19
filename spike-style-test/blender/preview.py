import sys, time, bpy
sys.path.insert(0, ''+__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'')
import cityset as cs
s = cs.reset(); s.cycles.samples = 20
cam, tgt = cs.camera((0,-8,2), (0,40,3))
cs.build_all(cam)
shots = {
 1: ((2.5,20.2,1.5),(2.5,19.2,1.55),24),   # driver closeup
 2: ((0,-100,50),(0,-62,0),24),             # aerial lot
 3: ((0,-8,1.8),(0,50,4),20),               # street dolly
 4: ((.6,33,.7),(-2.2,41,1.3),20),          # officer tracking low
 5: ((-5.1,40.6,.5),(-4.1,41.45,.4),30),   # rotor macro
 6: ((-3.5,44,3.0),(-8.4,55,5.3),22),       # scoreboard
 7: ((-3.5,8.2,1.5),(-3.5,7.2,1.55),24),    # sunglasses driver
 8: ((-3,76,.8),(-3,66,1.2),22),            # front chase taxi
}
only = [int(a) for a in sys.argv[sys.argv.index('--')+1:]] if '--' in sys.argv else list(shots)
for k in only:
    loc, tg, lens = shots[k]
    cam.location = loc; tgt.location = tg; cam.data.lens = lens
    s.render.filepath = f'{cs.D}prev_{k}.png'
    t = time.time(); bpy.ops.render.render(write_still=True); print('shot', k, round(time.time()-t,1), 's', flush=True)
