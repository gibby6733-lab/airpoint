"""Blender scene construction and per-frame pose.  Run inside Blender (bpy)."""
import math, os, sys
import bpy, bmesh
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import geometry as G
import kinematics as K
import materials as MAT
import choreography as C
from engine_params import *

REG = {}          # name -> dict(obj=..., kind=..., n=..., k=...)
SHARED = {}       # shared mesh data


def _bm_fix(me):
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(me)
    bm.free()


def mesh_from(vf, name):
    me = bpy.data.meshes.new(name)
    v, f = vf
    me.from_pydata([tuple(p) for p in v], [], [tuple(x) for x in f])
    me.validate(verbose=False)
    me.update()
    _bm_fix(me)
    for p in me.polygons:
        p.use_smooth = True
    if hasattr(me, 'use_auto_smooth'):
        me.use_auto_smooth = True
        me.auto_smooth_angle = math.radians(32)
    return me


def make_obj(name, me, mat, coll, kind='static', bevel=0.0, **info):
    ob = bpy.data.objects.new(name, me)
    coll.objects.link(ob)
    if mat is not None:
        ob.data.materials.append(mat) if not ob.data.materials else None
    if bevel > 0:
        m = ob.modifiers.new('bevel', 'BEVEL')
        m.width = bevel; m.segments = 2; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(38)
    REG[name] = dict(obj=ob, kind=kind, **info)
    return ob


def boolean_cut(vf, cutter_vf):
    coll = bpy.context.scene.collection
    a = bpy.data.objects.new('_a', mesh_from(vf, '_a')); b = bpy.data.objects.new('_b', mesh_from(cutter_vf, '_b'))
    coll.objects.link(a); coll.objects.link(b)
    m = a.modifiers.new('cut', 'BOOLEAN')
    m.operation = 'DIFFERENCE'; m.operand_type = 'OBJECT'; m.object = b; m.solver = 'EXACT'
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(a.evaluated_get(dg))
    out = ([tuple(v.co) for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
    for o in (a, b):
        bpy.data.objects.remove(o)
    bpy.data.meshes.remove(me)
    return out


def bank_matrix(beta):
    u, w = bank_frame(beta)
    return Matrix(((1, 0, 0, 0), (0, w[0], u[0], 0), (0, w[1], u[1], 0), (0, 0, 0, 1)))


def to_world(beta):
    u, w = bank_frame(beta)
    return lambda p: (p[0], p[1] * w[0] + p[2] * u[0], p[1] * w[1] + p[2] * u[1])


def T(x=0, y=0, z=0):
    return Matrix.Translation((x, y, z))


def Rx(a):
    return Matrix.Rotation(a, 4, 'X')


def build(clear=True):
    if clear:
        bpy.ops.wm.read_factory_settings(use_empty=True)
    REG.clear()
    sc = bpy.context.scene
    M = MAT.make_all()
    col = bpy.data.collections.new('engine'); sc.collection.children.link(col)

    # ---------------------------------------------------------- moving parts (shared mesh data)
    sh = {}
    def share(key, fn):
        if key not in sh:
            sh[key] = mesh_from(fn(), key)
        return sh[key]

    make_obj('crank', mesh_from(G.crankshaft(), 'crank'), M['steel'], col, 'moving', 0.5, role='crank')
    make_obj('camshaft', mesh_from(G.camshaft(), 'cam'), M['steel'], col, 'moving', 0.0, role='cam')
    for n in range(1, 9):
        make_obj('rod_%d' % n, share('rod', G.conrod), M['steel'], col, 'moving', 0.5, role='rod', n=n)
        make_obj('rodbrg_%d' % n, share('rodbrg', G.rod_bearing), M['bronze'], col, 'moving', 0.0, role='rodbrg', n=n)
        make_obj('rodcap_%d' % n, share('rodcap', G.conrod_cap), M['steel'], col, 'moving', 0.5, role='rodcap', n=n)
        make_obj('capbrg_%d' % n, share('capbrg', G.cap_bearing), M['bronze'], col, 'moving', 0.0, role='capbrg', n=n)
        make_obj('piston_%d' % n, share('piston', G.piston), M['alu'], col, 'moving', 0.4, role='piston', n=n)
        make_obj('pin_%d' % n, share('pin', G.wristpin), M['steel'], col, 'moving', 0.0, role='pin', n=n)
        for k in 'IE':
            tag = '%d%s' % (n, k)
            make_obj('valve_' + tag, share('valve' + k, lambda k=k: G.valve(k)), M['steel'], col, 'moving', 0.0, role='valve', n=n, k=k)
            make_obj('spring_' + tag, share('spring', G.spring), M['steel_dark'], col, 'moving', 0.0, role='spring', n=n, k=k)
            make_obj('lifter_' + tag, share('lifter', G.lifter), M['steel_dark'], col, 'moving', 0.4, role='lifter', n=n, k=k)
            make_obj('pushrod_' + tag, share('pushrod', G.pushrod), M['steel'], col, 'moving', 0.0, role='pushrod', n=n, k=k)
            make_obj('rocker_' + tag, share('rocker', G.rocker), M['alu_dark'], col, 'moving', 0.35, role='rocker', n=n, k=k)

    # ---------------------------------------------------------- static frame
    # cylinder heads and rocker shafts (bank-local geometry, placed by the bank matrix)
    for beta, side in ((45.0, 'A'), (-45.0, 'B')):
        plate, cut, rest, pxs = G.head_pieces(beta)
        pv, pf = boolean_cut(plate, cut)
        mb = G.MB(); mb.add((pv, pf)); mb.add(rest)
        make_obj('head_' + side, mesh_from(mb.get(), 'head_' + side), M['alu'], col, 'static', 0.5, role='head', beta=beta)
        REG['head_' + side]['obj'].matrix_world = bank_matrix(beta)
        shaft, _ = G.rocker_shaft(beta)
        mbs = G.MB(); mbs.add(shaft); mbs.add(G.rocker_pedestals(beta))
        make_obj('rockershaft_' + side, mesh_from(mbs.get(), 'shaft_' + side), M['steel'], col, 'static', 0.0, role='shaft', beta=beta)
        REG['rockershaft_' + side]['obj'].matrix_world = bank_matrix(beta) @ T(0, ROCKER_PIVOT_W, ROCKER_PIVOT_U)

    # block: both banks, cam carriers and pylons fused into one casting (world coordinates)
    blk = G.MB()
    for beta in (45.0, -45.0):
        solids, deck, deck_cut, valley, valley_cut, xs = G.block_pieces(beta)
        tw = to_world(beta)
        blk.add(solids, tw)
        blk.add(boolean_cut(deck, deck_cut), tw)
        blk.add(boolean_cut(valley, valley_cut), tw)
        for px in G.pylon_x(beta):
            blk.add(G.box(px - 5.0, px + 5.0, 35.0, 55.0, 61.0, 118.0), tw)
        for xj, ln in G.CAM_JOURNALS:
            blk.add(G.box(xj - 7.0, xj + 7.0, K.W_CAM - 7.0, K.W_CAM + 7.0, K.U_CAM + 28.0, K.U_CAM + 43.5), tw)
    for xj, ln in G.CAM_JOURNALS:
        blk.add(G.ax_x(G.tube(CAM_JOURNAL_R + 0.15, 30.0, -7.0, 7.0, 56, 0.5)), lambda p, xj=xj: (p[0] + xj, p[1], p[2] + CAM_Z))
    make_obj('block', mesh_from(blk.get(), 'block'), M['alu'], col, 'static', 0.6, role='block')

    # bedplate: main bearing rings, mount pads for the pylons, lugs and a keel plate
    bed = G.MB(); brg = G.MB()
    for (xm, ln), wd in zip(G.MAIN_X, (24.0, 30.0, 30.0, 30.0, 24.0)):
        bed.add(G.ax_x(G.tube(MAIN_R + BEARING_T + 0.1, 70.0, -wd / 2, wd / 2, 72, 0.8)), G.shift(xm, 0, 0))
        brg.add(G.ax_x(G.tube(MAIN_R + 0.05, MAIN_R + BEARING_T, -wd / 2 + 0.2, wd / 2 - 0.2, 64, 0.3)), G.shift(xm, 0, 0))
        bed.add(G.box(xm - wd / 2, xm + wd / 2, -28.0, 28.0, -100.0, -60.0))
    bed.add(G.box(-245.0, 245.0, -60.0, 60.0, -108.0, -98.0))
    for beta in (45.0, -45.0):
        tw = to_world(beta)
        for px in G.pylon_x(beta):
            bed.add(G.box(px - 5.0, px + 5.0, 35.0, 55.0, 48.0, 60.9), tw)
    make_obj('bedplate', mesh_from(bed.get(), 'bedplate'), M['alu_dark'], col, 'static', 0.6, role='bedplate')
    make_obj('mainbearings', mesh_from(brg.get(), 'mainbrg'), M['bronze'], col, 'static', 0.0, role='mainbrg')

    # ---------------------------------------------------------- studio
    studio(sc, M)
    apply_pose(0.0)
    return REG


def studio(sc, M):
    sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
    sc.render.fps = FPS
    sc.render.engine = 'CYCLES'
    cy = sc.cycles
    cy.device = 'CPU'; cy.use_denoising = False
    cy.samples = 64
    cy.max_bounces = 8; cy.glossy_bounces = 6; cy.diffuse_bounces = 3; cy.transmission_bounces = 2
    cy.sample_clamp_indirect = 8.0
    cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.02
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'None'
    sc.view_settings.exposure = 0.0
    # world: dark graphite
    w = bpy.data.worlds.new('studio'); w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.012, 0.013, 0.015, 1.0); bg.inputs['Strength'].default_value = 1.0
    sc.world = w
    # floor
    bpy.ops.mesh.primitive_plane_add(size=80000, location=(0, 0, -110.0))
    fl = bpy.context.object; fl.name = 'floor'; fl.data.materials.append(M['floor'])
    REG['floor'] = dict(obj=fl, kind='stage')
    # softboxes (area lights): warm key front-left high, cool rim from behind, low fill, top strip for steel highlights
    def area(name, loc, target, size, energy, color, shape='RECTANGLE', sy=None):
        d = bpy.data.lights.new(name, 'AREA'); d.energy = energy; d.shape = shape; d.size = size
        if sy: d.size_y = sy
        d.color = color
        ob = bpy.data.objects.new(name, d); sc.collection.objects.link(ob); ob.location = loc
        direction = Vector(target) - Vector(loc)
        ob.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
        REG[name] = dict(obj=ob, kind='stage')
    area('key', (-900, -1100, 900), (0, 0, 80), 900, 1.1e7, (1.0, 0.86, 0.72))
    area('rim', (1000, 900, 700), (0, 0, 100), 700, 9.0e6, (0.72, 0.84, 1.0))
    area('fill', (-1300, 800, 200), (0, 0, 60), 1100, 3.0e6, (0.9, 0.92, 1.0))
    area('top', (0, 0, 1500), (0, 0, 100), 1000, 5.0e6, (1.0, 1.0, 1.0), 'RECTANGLE', 300)
    cam = bpy.data.cameras.new('cam'); ob = bpy.data.objects.new('camera', cam); sc.collection.objects.link(ob)
    cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 36.0; cam.lens = 70.0
    cam.clip_start = 10; cam.clip_end = 20000
    cam.dof.use_dof = True; cam.dof.focus_distance = 2000.0; cam.dof.aperture_fstop = 8.0
    sc.camera = ob
    REG['camera'] = dict(obj=ob, kind='stage')


def look_at(loc, target, lens=None):
    ob = REG['camera']['obj']
    ob.location = loc
    ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    if lens:
        ob.data.lens = lens


def apply_pose(phi):
    """Place every moving part for crank angle phi (degrees).  Everything derives from phi."""
    R = REG
    R['crank']['obj'].matrix_world = Rx(-phi * D2R)
    R['camshaft']['obj'].matrix_world = T(0, 0, CAM_Z) @ Rx(-K.cam_angle(phi) * D2R)
    for n in range(1, 9):
        beta = cyl_bank(n)
        Mb = bank_matrix(beta)
        st = K.rod_state(n, phi)
        xc = cyl_x(n)
        R['piston_%d' % n]['obj'].matrix_world = Mb @ T(xc, 0, st['s'])
        R['pin_%d' % n]['obj'].matrix_world = Mb @ T(xc, 0, st['s'])
        Mr = Mb @ T(xc, st['w_pin'], st['u_pin']) @ Rx(st['gamma'])
        R['rod_%d' % n]['obj'].matrix_world = Mr
        R['rodbrg_%d' % n]['obj'].matrix_world = Mr
        R['rodcap_%d' % n]['obj'].matrix_world = Mr
        R['capbrg_%d' % n]['obj'].matrix_world = Mr
        for k in 'IE':
            tag = '%d%s' % (n, k)
            vs = K.valvetrain_state(n, k, phi)
            xv = valve_x(n, k)
            R['valve_' + tag]['obj'].matrix_world = Mb @ T(xv, 0, VALVE_HEAD_U - vs['lift'])
            R['spring_' + tag]['obj'].matrix_world = Mb @ T(xv, 0, SPRING_BASE_U) @ Matrix.Scale((SPRING_LEN - vs['lift']) / SPRING_LEN, 4, Vector((0, 0, 1)))
            R['lifter_' + tag]['obj'].matrix_world = Mb @ T(xv, K.W_CAM, vs['lifter_u'])
            bu, bw = vs['B']; su, sw = vs['S']
            R['pushrod_' + tag]['obj'].matrix_world = Mb @ T(xv, bw, bu) @ Rx(math.atan2(-(sw - bw), su - bu))
            R['rocker_' + tag]['obj'].matrix_world = Mb @ T(xv, ROCKER_PIVOT_W, ROCKER_PIVOT_U) @ Rx(-vs['rho'])


LIGHT_RIG = {   # name: (offset of the lamp from the camera target, offset of its aim point, energy W, size, size_y)
    'key': ((-900, -1100, 815), (0, 0, -5), 1.1e7, 900, None),
    'rim': ((1000, 900, 615), (0, 0, 15), 9.0e6, 700, None),
    'fill': ((-1300, 800, 115), (0, 0, -25), 3.0e6, 1100, None),
    'top': ((0, 0, 1415), (0, 0, 15), 5.0e6, 1000, 300),
}


def set_camera(t):
    loc, tgt, lens, fst = C.camera(t)
    look_at(loc, tgt, lens)
    cam = REG['camera']['obj']
    dist = (Vector(tgt) - Vector(loc)).length
    cam.data.dof.focus_distance = dist
    cam.data.dof.aperture_fstop = fst
    # the light rig travels with the subject (camera target) and shrinks toward it for close shots, so the crank unit
    # and the exploded stacks are lit like the opening hero view; energy follows the square of the scale (equal illuminance)
    s = min(1.0, max(0.45, dist / 1800.0))
    for name, (off, aim, energy, size, sy) in LIGHT_RIG.items():
        ob = REG[name]['obj']
        ob.location = Vector(tgt) + Vector(off) * s
        ob.rotation_euler = ((Vector(tgt) + Vector(aim) * s) - ob.location).to_track_quat('-Z', 'Y').to_euler()
        ob.data.energy = energy * s * s
        ob.data.size = size * s
        if sy: ob.data.size_y = sy * s
    return loc, tgt, lens


def pose_t(t):
    """Place every object for film time t (seconds).  Pure function of t."""
    S = C.state(t)
    R = REG
    dz = -C.DIST['bed'] * S['bed']
    Tb = T(0, 0, dz)
    R['crank']['obj'].matrix_world = Tb @ Rx(-S['phi'] * D2R)
    R['bedplate']['obj'].matrix_world = Tb
    R['mainbearings']['obj'].matrix_world = Tb
    R['floor']['obj'].location.z = -110.0 + dz
    R['camshaft']['obj'].matrix_world = T(0, 0, CAM_Z) @ Rx(-K.cam_angle(S['phi_cam']) * D2R)
    for side, beta in (('A', 45.0), ('B', -45.0)):
        Mb = bank_matrix(beta)
        R['head_' + side]['obj'].matrix_world = Mb @ T(0, 0, C.DIST['head'] * S['head'][side])
        R['rockershaft_' + side]['obj'].matrix_world = Mb @ T(0, 0, C.DIST['rocker'] * S['rocker'][side]) @ T(0, ROCKER_PIVOT_W, ROCKER_PIVOT_U)
    for n in range(1, 9):
        side = C.BANK_OF[n]
        beta = cyl_bank(n)
        Mb = bank_matrix(beta)
        xc = cyl_x(n)
        st = K.rod_state(n, S['phi_pist'][n])
        Op = T(0, 0, C.piston_travel(n) * S['piston'][n])
        R['piston_%d' % n]['obj'].matrix_world = Mb @ Op @ T(xc, 0, st['s'])
        R['pin_%d' % n]['obj'].matrix_world = Mb @ Op @ T(xc, 0, st['s'])
        Mr = Mb @ Op @ T(xc, st['w_pin'], st['u_pin']) @ Rx(st['gamma'])
        R['rod_%d' % n]['obj'].matrix_world = Mr
        R['rodbrg_%d' % n]['obj'].matrix_world = Mr
        # the cap drops along -u from the crank pin; once dropped it rides with the crank unit
        pc = S['cap'][n]
        cdu, cdw = C.cap_vec(pc)
        Mc = (Tb if pc > 0 else Matrix.Identity(4)) @ Mb @ T(0, cdw, cdu) @ T(xc, st['w_pin'], st['u_pin']) @ Rx(st['gamma'])
        R['rodcap_%d' % n]['obj'].matrix_world = Mc
        R['capbrg_%d' % n]['obj'].matrix_world = Mc
        OH = T(0, 0, C.DIST['head'] * S['head'][side])
        OR = T(0, 0, C.DIST['rocker'] * S['rocker'][side])
        for k in 'IE':
            v = (n, k)
            tag = '%d%s' % (n, k)
            vs = K.valvetrain_state(n, k, S['phi_vt'][v])
            xv = valve_x(n, k)
            R['valve_' + tag]['obj'].matrix_world = Mb @ OH @ T(xv, 0, VALVE_HEAD_U - vs['lift'])
            R['spring_' + tag]['obj'].matrix_world = Mb @ OH @ T(xv, 0, SPRING_BASE_U) @ Matrix.Scale((SPRING_LEN - vs['lift']) / SPRING_LEN, 4, Vector((0, 0, 1)))
            R['lifter_' + tag]['obj'].matrix_world = Mb @ T(0, 0, C.DIST['lifter'] * S['lifter'][v]) @ T(xv, K.W_CAM, vs['lifter_u'])
            bu, bw = vs['B']; su, sw = vs['S']
            du, dw = C.pushrod_vec(S['pushrod'][v], v)
            R['pushrod_' + tag]['obj'].matrix_world = Mb @ T(0, dw, du) @ T(xv, bw, bu) @ Rx(math.atan2(-(sw - bw), su - bu))
            R['rocker_' + tag]['obj'].matrix_world = Mb @ OR @ T(xv, ROCKER_PIVOT_W, ROCKER_PIVOT_U) @ Rx(-vs['rho'])
    return S
