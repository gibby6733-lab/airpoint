import bpy, bmesh, math, random, os
from mathutils import Vector
D = '/tmp/claude-0/s/102028347533/scratchpad/blender/'
random.seed(7)
YEL=(1.0,0.62,0.02); TEAL=(0.05,0.35,0.28); BRICK=(0.45,0.08,0.04)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'
    s.cycles.use_denoising = True
    s.view_settings.view_transform = 'Standard'
    s.view_settings.look = 'None'
    s.render.resolution_x = 360; s.render.resolution_y = 640
    s.cycles.max_bounces = 4; s.cycles.glossy_bounces = 3; s.cycles.transmission_bounces = 2
    s.cycles.sample_clamp_indirect = 8
    return s

_mats = {}
def mat(name, color, rough=0.5, metal=0.0, emit=None, es=1.0, alpha=1.0, coat=0.0):
    if name in _mats: return _mats[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if coat: b.inputs['Coat Weight'].default_value = coat
    if alpha < 1: b.inputs['Alpha'].default_value = alpha
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = es
    _mats[name] = m; return m

def tex_mat(name, img, scale=1/3.0):
    if name in _mats: return _mats[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(D + img)
    t.projection = 'BOX'; t.projection_blend = 0.1; t.interpolation = 'Closest'
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (scale, scale, scale)
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector']); nt.links.new(mp.outputs['Vector'], t.inputs['Vector'])
    nt.links.new(t.outputs['Color'], b.inputs['Base Color']); b.inputs['Roughness'].default_value = 0.45
    _mats[name] = m; return m

def box(name, loc, dim, m, bevel=0.0, rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    o = bpy.context.object; o.name = name; o.scale = (dim[0]/2, dim[1]/2, dim[2]/2)
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(m)
    if bevel:
        bv = o.modifiers.new('b', 'BEVEL'); bv.width = bevel; bv.segments = 3
    return o

def cyl(name, loc, r, depth, m, rot=(0,0,0), verts=24):
    bpy.ops.mesh.primitive_cylinder_add(location=loc, radius=r, depth=depth, rotation=rot, vertices=verts)
    o = bpy.context.object; o.name = name; o.data.materials.append(m); return o

def torus(name, loc, R, r, m, rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(location=loc, major_radius=R, minor_radius=r, rotation=rot, major_segments=28, minor_segments=10)
    o = bpy.context.object; o.name = name; o.data.materials.append(m); return o

def figure(name, png, loc, h=2.4, cam=None):
    w = h/2
    me = bpy.data.meshes.new(name)
    me.from_pydata([(-w/2,0,0),(w/2,0,0),(w/2,0,h),(-w/2,0,h)], [], [(0,1,2,3)])
    me.uv_layers.new(name='uv')
    uv = me.uv_layers[0].data
    for i,(u,v) in enumerate([(0,0),(1,0),(1,1),(0,1)]): uv[i].uv = (u,v)
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.location = loc
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(D + 'figs/' + png + '.png'); t.interpolation = 'Linear'
    em = nt.nodes.new('ShaderNodeEmission'); tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader'); out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(t.outputs['Color'], em.inputs['Color']); nt.links.new(t.outputs['Alpha'], mx.inputs['Fac'])
    nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs['Surface'])
    o.data.materials.append(m)
    if cam:
        c = o.constraints.new('LOCKED_TRACK'); c.target = cam; c.track_axis = 'TRACK_NEGATIVE_Y'; c.lock_axis = 'LOCK_Z'
    return o

def text3d(name, body, loc, size, m, rot=(math.pi/2,0,math.pi/2)):
    bpy.ops.object.text_add(location=loc, rotation=rot)
    o = bpy.context.object; o.name = name; o.data.body = body; o.data.size = size
    o.data.align_x = 'CENTER'; o.data.align_y = 'CENTER'; o.data.extrude = 0.03; o.data.materials.append(m); return o

def world():
    w = bpy.data.worlds.new('w'); w.use_nodes = True; bpy.context.scene.world = w
    nt = w.node_tree; bg = nt.nodes['Background']
    sk = nt.nodes.new('ShaderNodeTexSky'); sk.sky_type = 'MULTIPLE_SCATTERING'
    sk.sun_elevation = math.radians(16); sk.sun_rotation = math.radians(210); sk.sun_intensity = 1.0; sk.air_density = 1.4
    nt.links.new(sk.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = 0.22

NORIM=set()
def wheel(x, y, hero=False):
    black = mat('tire', (0.02,0.02,0.02), .8); rim = mat('rim', (.75,.77,.8), .25, .9)
    torus('tire', (x, y, .38), .28, .1, black, (0, math.pi/2, 0))
    if (round(x,2),round(y,2)) not in NORIM: cyl('rim', (x, y, .38), .2, .06, rim, (0, math.pi/2, 0))

def taxi(loc, body=YEL, roof=True, driver=None, cam=None):
    ox, oy = loc[0], loc[1]
    bm = mat('taxi_'+str(body), body, .25, 0, coat=1.0)
    glass = mat('glass', (.05,.1,.18), .1, alpha=.35)
    dark = mat('dark', (.02,.02,.03), .6)
    box('tbody', (ox,oy,.62), (1.9,4.6,.7), bm, .12)
    if roof:
        box('tcabin', (ox,oy-.25,1.25), (1.7,2.3,.6), glass, .05)
        box('troof', (ox,oy-.25,1.58), (1.8,2.5,.1), bm, .04)
        for sx in (-1,1):
            for sy in (-1,1): box('pillar', (ox+sx*.82, oy-.25+sy*1.1, 1.25), (.08,.08,.62), bm)
        box('toplight', (ox,oy-.25,1.76), (.7,.3,.22), mat('topl',(1,.95,.7),.3,emit=(1,.9,.5),es=3), .05)
    box('tstripe', (ox,oy,.78), (1.92,4.62,.1), mat('chk',(1,1,1),.4), 0)
    for sx in (-1,1):
        for i in range(-12,12):
            if i%2==0: box('c', (ox+sx*.965,oy+i*.19,.78), (.02,.19,.1), dark)
    box('hl1', (ox-.6,oy+2.31,.72), (.4,.05,.2), mat('hl',(1,1,.8),.2,emit=(1,.95,.7),es=6), .02)
    box('hl2', (ox+.6,oy+2.31,.72), (.4,.05,.2), mat('hl',(1,1,.8),.2,emit=(1,.95,.7),es=6), .02)
    box('plate', (ox,oy+2.31,.45), (.5,.04,.14), mat('plate',(.9,.9,.9),.4), .01)
    box('bumper', (ox,oy+2.34,.3), (1.9,.12,.18), dark, .04)
    for sx in (-1,1):
        for sy in (-1,1): wheel(ox+sx*1.12, oy+sy*1.45)
    if driver and roof: figure('drv', driver, (ox-.45, oy+.05, -.38), 2.4, cam)

def rotor(x, y):
    steel = mat('steel', (.5,.52,.58), .35, .6); dark = mat('dk', (.04,.04,.05), .5)
    cyl('rotor', (x+.1, y, .38), .27, .03, steel, (0,math.pi/2,0), 48)
    for i in range(14):
        a = i/14*6.283; cyl('hole', (x+.085, y+math.cos(a)*.17, .38+math.sin(a)*.17), .03, .045, mat('hole',(0,0,0),1), (0,math.pi/2,0), 12)
    cyl('hub', (x+.07, y, .38), .09, .08, steel, (0,math.pi/2,0))
    for i in range(5):
        a = i/5*6.283; cyl('lug', (x+.03, y+math.cos(a)*.055, .38+math.sin(a)*.055), .014, .05, mat('lug',(.8,.8,.85),.2,1), (0,math.pi/2,0), 8)
    box('caliper', (x+.02, y-.2, .5), (.1,.18,.14), mat('cal', (.85,.1,.05), .3), .02)

def car(loc, color):
    ox, oy = loc[0], loc[1]; bm = mat('car_'+str(color), color, .25, 0, coat=1.0); glass = mat('glass', (.05,.1,.18), .1, alpha=.35)
    box('cb', (ox,oy,.6), (1.8,4.2,.65), bm, .12); box('cc', (ox,oy-.2,1.15), (1.6,2.2,.55), glass, .1); box('cr', (ox,oy-.2,1.46), (1.7,2.3,.08), bm, .04)
    for sx in (-1,1):
        for sy in (-1,1): wheel(ox+sx*1.0, oy+sy*1.3)

def convertible(loc, cam=None, driver=None):
    ox, oy = loc[0], loc[1]
    bm = mat('hero', (1.0,.62,.02), .25, coat=1.0); seat = mat('seat', (.55,.55,.6), .5); dash = mat('dash', (.04,.04,.06), .35); dark = mat('dark', (.02,.02,.03), .6)
    box('hood', (ox,oy+1.55,.65), (1.9,1.7,.8), bm, .1); box('trunk', (ox,oy-1.9,.65), (1.9,.9,.8), bm, .1)
    box('floor', (ox,oy-.25,.3), (1.9,2.5,.2), dark)
    for sx in (-1,1): box('door', (ox+sx*.93,oy-.25,.85), (.12,2.5,.6), bm, .04)
    box('dash', (ox,oy+.6,.95), (1.84,.5,.5), dash, .06)
    box('cluster', (ox-.5,oy+.34,1.28), (.5,.08,.18), mat('clus',(.2,.8,1),.2,emit=(.2,.9,1),es=4), .02)
    for sx in (-.5,.5):
        box('seatb', (ox+sx,oy-.4,.55), (.7,.7,.25), seat, .06); box('seatk', (ox+sx,oy-.85,1.0), (.7,.2,.8), seat, .06)
    torus('wheel', (ox-.5,oy+.3,1.12), .21, .028, dash, (1.0,0,0))
    cyl('whub', (ox-.5,oy+.3,1.12), .05, .04, mat('rim',(.75,.77,.8),.25,.9), (1.0,0,0))
    for sx in (-1,1):
        box('apil', (ox+sx*.9,oy+.8,1.4), (.07,.07,.85), bm, rot=(.5,0,0))
    for sx in (-1,1):
        for sy in (-1,1): wheel(ox+sx*1.12, oy+sy*1.45)
    if driver: figure('drv', driver, (ox-.5, oy-.55, -.38), 2.4, cam)

def city():
    asph = mat('asph', (.09,.09,.11), .8); side = mat('side', (.55,.53,.5), .8); grass = mat('lotg', (.12,.13,.15), .9)
    box('ground', (0,60,-.05), (500,500,.1), mat('gnd',(.3,.3,.33),.9))
    box('road', (0,60,.01), (12,400,.04), asph)
    for sx in (-1,1): box('sw', (sx*7.5,60,.08), (3,400,.16), side)
    yw = mat('yl', (1,.75,.05), .6); wh = mat('wl', (.9,.9,.9), .7)
    for i in range(-3,45): box('dash', (0,i*4,.04), (.18,2,.02), yw)
    for i in range(-5,6): box('xw', (i*1.0,60,.04), (.5,3,.02), wh)
    mats = [tex_mat('bt','tex_teal.png'), tex_mat('bb','tex_brick.png'), tex_mat('bc','tex_cream.png')]
    for side_x in (-1,1):
        y = -12; k = 0
        while y < 135:
            w = random.uniform(10,15); h = random.uniform(14,32); d = random.uniform(10,14)
            m = mats[(k+ (0 if side_x<0 else 1)) % 3]
            box('bld', (side_x*(9+d/2), y+w/2, h/2), (d,w,h), m)
            box('cornice', (side_x*(9+d/2), y+w/2, h+.3), (d+.4,w+.4,.6), mat('cor',(.85,.82,.75),.6))
            if k%2==0:
                aw = mat('aw'+str(k%3), [(.8,.1,.1),(.9,.9,.9),(.1,.45,.3)][k%3], .7)
                box('awn', (side_x*(8.4), y+w/2, 3.6), (1.4,w*.7,.15), aw, rot=(0,side_x*.35,0))
            y += w + .6; k += 1
    gl = tex_mat('gl','tex_glass.png', 1/4.0)
    for i,(x,yy,h) in enumerate([(-30,150,95),(-8,165,120),(18,150,85),(40,170,130),(-52,175,110),(2,190,150)]):
        box('sky', (x,yy,h/2), (20,20,h), gl)
    # street furniture
    pole = mat('pole', (.1,.1,.12), .5); lamp = mat('lamp', (1,.9,.6), .3, emit=(1,.85,.5), es=8)
    for sx in (-1,1):
        for yy in range(5,130,22):
            cyl('lp', (sx*6.3,yy,3), .07, 6, pole, verts=10); box('arm', (sx*5.7,yy,6), (1.2,.12,.12), pole); box('bulb', (sx*5.2,yy,5.9), (.5,.25,.1), lamp)
    cone = mat('cone', (1,.3,.02), .5)
    for (x,y) in [(-4.6,28),(-4.6,31),(-4.6,34),(1,12),(4.4,52),(4.4,55)]:
        bpy.ops.mesh.primitive_cone_add(location=(x,y,.3), radius1=.25, radius2=.04, depth=.6, vertices=14); o = bpy.context.object; o.data.materials.append(cone)
        cyl('cb', (x,y,.02), .3, .04, cone, verts=14)
    # traffic light
    cyl('tlp', (6.2,62,2.6), .08, 5.2, pole, verts=10); box('tl', (6.2,62,5.4), (.4,.4,1.1), pole, .05)
    for i,c in enumerate([(1,.1,.1),(1,.7,.1),(.1,1,.2)]):
        cyl('tlc', (6.2-.2,62,5.75-i*.35), .13, .05, mat('tlm'+str(i),(.05,.05,.05),.3,emit=c,es=4 if i==1 else .3), (0,math.pi/2,0), 14)
    # parked cars
    cols = [(.7,.05,.05),(.05,.3,.6),(.85,.85,.88),(.1,.1,.12),(.9,.45,.05),(.05,.5,.3)]
    for i,(x,y) in enumerate([(5.0,12),(5.0,22),(5.0,36),(-5.2,70),(-5.2,82),(5.0,90),(-5.2,100)]): car((x,y), cols[i%6])
    # parking lot for aerial shot
    box('lot', (0,-62,.03), (60,64,.04), mat('lotp',(.14,.14,.17),.9))
    for r in range(8):
        for c in range(9):
            if random.random() < .85: car((-20+c*5, -88+r*7.5), cols[(r*3+c) % 6]) if False else car((-20+c*5.0, -86+r*8.0), cols[(r+c*2) % 6])
    for r in range(8):
        for c in range(10): box('ln', (-22.5+c*5.0, -86+r*8.0, .05), (.15,5.2,.02), wh)
    # billboard
    box('bbp1', (-24,-34,3), (.4,.4,6), pole); box('bbp2', (-34,-34,3), (.4,.4,6), pole)
    box('bb', (-29,-34,8), (14,.4,5), mat('bbm',(.85,.1,.1),.5), .05)
    text3d('bbt', 'SEE YOU SOON', (-29,-34.3,8), 1.2, mat('wtxt',(1,1,1),.4,emit=(1,1,1),es=2), rot=(math.pi/2,0,0))
    # scoreboard sign on left building wall
    box('sg', (-8.7,55,5.5), (.5,7,5), mat('sgm',(.05,.45,.33),.5), .08)
    bulb = mat('bulb', (1,.95,.6), .3, emit=(1,.9,.5), es=10)
    for i in range(28):
        t = i/27
        for (yy,zz) in [(55-3.3+6.6*t, 8.0), (55-3.3+6.6*t, 3.05)]:
            bpy.ops.mesh.primitive_uv_sphere_add(location=(-8.38,yy,zz), radius=.07, segments=8, ring_count=6); bpy.context.object.data.materials.append(bulb)
    wt = mat('wtxt',(1,1,1),.4,emit=(1,1,1),es=2)
    text3d('sgt1', 'DAYS SINCE', (-8.42,55,7.75), .62, wt)
    text3d('sgt2', 'LAST CRASH', (-8.42,55,7.05), .62, wt)
    box('dgb', (-8.42,55,5.1), (.1,3.4,2.5), mat('blk',(.02,.02,.02),.6))
    text3d('dig', '2', (-8.36,55,5.1), 2.0, mat('wtxt',(1,1,1),.4,emit=(1,1,1),es=3))
    text3d('dig0', '0', (-8.36,55,5.1), 2.0, mat('wtxt',(1,1,1),.4,emit=(1,1,1),es=3))

def lights():
    bpy.ops.object.light_add(type='SUN', rotation=(math.radians(68), 0, math.radians(35)))
    s = bpy.context.object; s.data.energy = 2.2; s.data.angle = math.radians(3); s.data.color = (1,.88,.7)

def camera(loc, target, lens=22):
    bpy.ops.object.camera_add(location=loc); c = bpy.context.object; c.data.lens = lens
    e = bpy.data.objects.new('tgt', None); bpy.context.collection.objects.link(e); e.location = target
    t = c.constraints.new('TRACK_TO'); t.target = e; t.track_axis = 'TRACK_NEGATIVE_Z'; t.up_axis = 'UP_Y'
    bpy.context.scene.camera = c; return c, e

def build_all(cam):
    world(); lights(); city()
    NORIM.add((-4.12,41.45)); NORIM.add((-1.88,41.45)); NORIM.add((-4.12,38.55)); NORIM.add((-1.88,38.55))
    taxi((-3,40), driver=None)       # hero for rotor / officer
    rotor(-4.12, 41.45)
    taxi((3,30)); taxi((3,48)); taxi((-3,66), driver='driver_grin', cam=cam)
    convertible((3,20), cam=cam, driver='driver_worry')
    convertible((-3,8), cam=cam, driver='driver_shades')
    figure('officer', 'officer', (-1.35,40,0), 2.3, cam)
    figure('officer2', 'officer_smile', (-7.0,53.0,.16), 2.0, cam)
    figure('rep', 'reporter', (6.6,26,.16), 2.0, cam)
