"""Procedural mesh generators for every engine part.  Pure Python (math only): each builder returns
(verts, faces) in the part's local frame, in millimetres.  Blender-specific code lives in scene.py.

Local frames (bank parts): x = engine X, y = lateral w (negative toward the valley), z = bore axis u.
"""
import math
from engine_params import *
import kinematics as K


class MB:
    """Mesh accumulator: concatenates solids (overlaps are fused later by being one object)."""
    def __init__(self):
        self.v, self.f = [], []

    def add(self, vf, move=None):
        v, f = vf
        if move:
            v = [move(p) for p in v]
        o = len(self.v)
        self.v += v
        self.f += [tuple(i + o for i in fc) for fc in f]
        return self

    def get(self):
        return self.v, self.f


def lathe(profile, seg=48, loop=False):
    """Revolve (r, z) points about the z axis.  Open profiles must start and end on the axis (r=0) or be loops."""
    verts, ring = [], []
    for r, z in profile:
        if r < 1e-9:
            verts.append((0.0, 0.0, z)); ring.append([len(verts) - 1] * seg)
        else:
            idx = []
            for k in range(seg):
                t = 2 * math.pi * k / seg
                verts.append((r * math.cos(t), r * math.sin(t), z)); idx.append(len(verts) - 1)
            ring.append(idx)
    faces, n = [], len(profile)
    for i in (range(n) if loop else range(n - 1)):
        a, b = ring[i], ring[(i + 1) % n]
        for k in range(seg):
            k2 = (k + 1) % seg
            quad, f = [a[k], a[k2], b[k2], b[k]], []
            for q in quad:
                if not f or f[-1] != q:
                    f.append(q)
            if len(f) > 1 and f[0] == f[-1]:
                f.pop()
            if len(f) >= 3:
                faces.append(tuple(f))
    return verts, faces


def solid_cyl(r, z0, z1, seg=48, ch=0.8):
    c = min(ch, r * 0.4, (z1 - z0) * 0.4)
    return lathe([(0, z0), (r - c, z0), (r, z0 + c), (r, z1 - c), (r - c, z1), (0, z1)], seg)


def tube(r_in, r_out, z0, z1, seg=48, ch=0.6):
    c = min(ch, (r_out - r_in) * 0.4, (z1 - z0) * 0.4)
    prof = [(r_in, z0), (r_out - c, z0), (r_out, z0 + c), (r_out, z1 - c), (r_out - c, z1), (r_in, z1)]
    return lathe(prof, seg, loop=True)


def prism(poly, z0, z1):
    """Extrude a simple polygon [(a,b)] from z0 to z1 along z."""
    n = len(poly)
    v = [(a, b, z0) for a, b in poly] + [(a, b, z1) for a, b in poly]
    f = [tuple(range(n))[::-1], tuple(range(n, 2 * n))]
    f += [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return v, f


def box(x0, x1, y0, y1, z0, z1):
    return prism([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z0, z1)


def tapered_box(x0, x1, wb, wt, z0, z1):
    """Box centred on y=0 whose y-width goes linearly from wb (at z0) to wt (at z1)."""
    v = [(x0, -wb / 2, z0), (x1, -wb / 2, z0), (x1, wb / 2, z0), (x0, wb / 2, z0),
         (x0, -wt / 2, z1), (x1, -wt / 2, z1), (x1, wt / 2, z1), (x0, wt / 2, z1)]
    f = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return v, f


def sphere(r, seg=24, rings=12):
    prof = [(r * math.sin(math.pi * i / rings), -r * math.cos(math.pi * i / rings)) for i in range(rings + 1)]
    prof[0] = (0, -r); prof[-1] = (0, r)
    return lathe(prof, seg)


def helix(r_coil, r_wire, z0, z1, turns, seg_per_turn=28, wire_seg=8):
    """Coil spring: circle swept along a helix (centreline z0..z1)."""
    n = int(turns * seg_per_turn) + 1
    verts, faces = [], []
    for i in range(n):
        t = i / (n - 1)
        ang = 2 * math.pi * turns * t
        cz = z0 + (z1 - z0) * t
        c = (r_coil * math.cos(ang), r_coil * math.sin(ang), cz)
        radial = (math.cos(ang), math.sin(ang), 0.0)
        # tangent for orienting the wire section: the section plane is spanned by radial and z
        for k in range(wire_seg):
            a = 2 * math.pi * k / wire_seg
            verts.append((c[0] + r_wire * math.cos(a) * radial[0], c[1] + r_wire * math.cos(a) * radial[1], cz + r_wire * math.sin(a)))
    for i in range(n - 1):
        for k in range(wire_seg):
            k2 = (k + 1) % wire_seg
            faces.append((i * wire_seg + k, i * wire_seg + k2, (i + 1) * wire_seg + k2, (i + 1) * wire_seg + k))
    faces.append(tuple(range(wire_seg))[::-1]); faces.append(tuple((n - 1) * wire_seg + k for k in range(wire_seg)))
    return verts, faces


def hull2d(pts):
    pts = sorted(set(pts))
    def cross(o, a, b): return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo = []
    for p in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    up = []
    for p in reversed(pts):
        while len(up) >= 2 and cross(up[-2], up[-1], p) <= 0: up.pop()
        up.append(p)
    return lo[:-1] + up[:-1]


# ---- axis helpers ---------------------------------------------------------------------------
def ax_x(vf):
    """Re-axis a z-axis solid so its axis runs along +X:  (x,y,z) -> (z,x,y)."""
    v, f = vf
    return [(p[2], p[0], p[1]) for p in v], f


def shift(dx=0.0, dy=0.0, dz=0.0):
    return lambda p: (p[0] + dx, p[1] + dy, p[2] + dz)


def prism_x(poly_yz, x0, x1):
    """Polygon in (y,z) extruded along X."""
    v, f = prism(poly_yz, x0, x1)           # (a=y, b=z, extrusion=x) ...
    return [(p[2], p[0], p[1]) for p in v], f


# ---------------------------------------------------------------- crankshaft
MAIN_X = ((-215.0, 30.0), (-110.0, 40.0), (0.0, 40.0), (110.0, 40.0), (215.0, 30.0))


def crankshaft():
    m = MB()
    for xc, ln in MAIN_X:
        m.add(ax_x(solid_cyl(MAIN_R, xc - ln / 2, xc + ln / 2, 64, 1.2)))
    m.add(ax_x(solid_cyl(25.0, -262.0, -229.0, 48)))                       # front snout
    m.add(ax_x(solid_cyl(CW_R, 229.0, 250.0, 72, 1.5)))                    # rear flywheel flange
    for i, (xp, th) in enumerate(zip(PIN_X, PIN_ANGLE)):
        t = th * D2R
        py, pz = R_CRANK * math.sin(t), R_CRANK * math.cos(t)
        m.add(ax_x(solid_cyl(PIN_R, xp - PIN_LEN / 2, xp + PIN_LEN / 2, 64, 1.0)), shift(0, py, pz))
        # two webs per pin; each is the hull of the main-journal disc, the pin boss and a counterweight sector
        pts = []
        for a in range(0, 360, 10):
            pts.append((38 * math.sin(a * D2R), 38 * math.cos(a * D2R)))
            pts.append((py + 34 * math.sin(a * D2R), pz + 34 * math.cos(a * D2R)))
        opp = th + 180.0
        for a in range(-55, 56, 5):
            ang = (opp + a) * D2R
            pts.append((CW_R * math.sin(ang), CW_R * math.cos(ang)))
        poly = hull2d(pts)
        for sgn in (-1, 1):
            x0 = xp + sgn * PIN_LEN / 2
            x1 = xp + sgn * (PIN_LEN / 2 + WEB_T)
            m.add(prism_x(poly, min(x0, x1), max(x0, x1)))
    return m.get()


# ---------------------------------------------------------------- rod, bearing, piston, pin
def half_ring(r_in, r_out, x0, x1, upper=True, n=48, gap_deg=1.5):
    """Half of a bearing ring (axis along X) in the (y, z) plane; upper = +z half.  A thin slit is left at the split."""
    a0, a1 = (gap_deg, 180.0 - gap_deg) if upper else (180.0 + gap_deg, 360.0 - gap_deg)
    arc = [math.radians(a0 + (a1 - a0) * i / (n - 1)) for i in range(n)]
    poly = [(r_out * math.cos(a), r_out * math.sin(a)) for a in arc] + [(r_in * math.cos(a), r_in * math.sin(a)) for a in reversed(arc)]
    return prism_x(poly, x0, x1)


def conrod():
    """Local origin at the big-end centre, +z toward the small end, bores along X.  The big end is split on the
    centre line: this is the rod half (upper); the cap is conrod_cap().  The rod leaves the crank pin radially."""
    m = MB()
    hw = ROD_W / 2
    m.add(half_ring(PIN_R + BEARING_T + 0.1, 36.0, -hw, hw, True))                 # big end, upper half
    m.add(ax_x(tube(WRISTPIN_R + 0.05, 15.5, -hw, hw, 48)), shift(0, 0, ROD_L))      # small end
    m.add(tapered_box(-2.0, 2.0, 22.0, 14.0, 33.5, 139.0))                          # web
    m.add(tapered_box(-hw, -hw + 4.0, 22.0, 14.0, 33.5, 139.0))                     # flanges
    m.add(tapered_box(hw - 4.0, hw, 22.0, 14.0, 33.5, 139.0))
    return m.get()


def conrod_cap():
    hw = ROD_W / 2
    return half_ring(PIN_R + BEARING_T + 0.1, 36.0, -hw, hw, False)


def rod_bearing():
    """Upper bearing shell (goes with the rod)."""
    return half_ring(PIN_R + 0.05, PIN_R + BEARING_T, -ROD_W / 2 + 0.1, ROD_W / 2 - 0.1, True)


def cap_bearing():
    """Lower bearing shell (goes with the cap)."""
    return half_ring(PIN_R + 0.05, PIN_R + BEARING_T, -ROD_W / 2 + 0.1, ROD_W / 2 - 0.1, False)


def piston():
    """Local origin at the wrist pin centre, crown toward +z."""
    ro, ri = PISTON_D / 2, PISTON_D / 2 - 5.0
    prof = [(0, PISTON_COMP_H), (ro - 3.0, PISTON_COMP_H), (ro - 1.0, PISTON_COMP_H - 1.0), (ro - 0.3, PISTON_COMP_H - 3.0)]
    top = PISTON_COMP_H - 3.0
    for z0, z1 in ((30.0, 32.0), (26.5, 28.5), (23.0, 25.0)):                       # three ring grooves
        prof += [(ro - 0.3, z1), (ro - 3.5, z1), (ro - 3.5, z0), (ro - 0.3, z0)]
    prof += [(ro, 18.0), (ro, -PISTON_SKIRT + 1.0), (ro - 1.0, -PISTON_SKIRT), (ri, -PISTON_SKIRT), (ri, 27.0), (0, 27.0)]
    m = MB()
    m.add(lathe(prof, 72))
    for sgn in (-1, 1):
        x0, x1 = (10.6, 43.5) if sgn > 0 else (-43.5, -10.6)
        m.add(ax_x(tube(WRISTPIN_R + 0.05, 18.0, x0, x1, 40, 0.5)))                   # pin bosses
        m.add(box(x0, x1, -6.0, 6.0, 14.0, 27.5))                                      # gussets to the crown
    return m.get()


def wristpin():
    return ax_x(solid_cyl(WRISTPIN_R, -40.5, 40.5, 40, 1.0))


# ---------------------------------------------------------------- camshaft
CAM_JOURNALS = ((-220.0, 18.0), (-109.5, 18.0), (0.5, 18.0), (110.5, 18.0), (220.0, 18.0))


def camshaft():
    m = MB()
    for xc, ln in CAM_JOURNALS:
        m.add(ax_x(solid_cyl(CAM_JOURNAL_R, xc - ln / 2, xc + ln / 2, 56, 0.8)))
    m.add(ax_x(solid_cyl(CAM_JOURNAL_R - 2, -236.0, -229.0, 40)))
    m.add(ax_x(solid_cyl(CAM_JOURNAL_R - 4, -229.0, 229.0, 48)))       # core shaft between journals and lobes
    for n in range(1, 9):
        for kind in 'IE':
            poly = K.lobe_polygon(kind, K.lobe_psi(n, kind), 360)
            xc = valve_x(n, kind)
            m.add(prism_x(poly, xc - LOBE_W / 2, xc + LOBE_W / 2))
    return m.get()


# ---------------------------------------------------------------- valve train
def valve(kind):
    """Local origin at the closed valve head bottom face; stem along +z; retainer included."""
    rv = VALVE_HEAD_D[kind] / 2
    prof = [(0, 0), (rv - 1.5, 0), (rv, 1.5), (rv, 3.0), (4.0, 9.0), (4.0, VALVE_LEN - 1.0), (3.2, VALVE_LEN), (0, VALVE_LEN)]
    m = MB().add(lathe(prof, 56))
    rt = [(4.05, RETAINER_Z), (14.0, RETAINER_Z), (14.0, RETAINER_Z + 2.0), (9.0, RETAINER_Z + 3.0), (9.0, RETAINER_Z + 6.0), (4.05, RETAINER_Z + 6.0)]
    m.add(lathe(rt, 56, loop=True))
    # tip 0.03 below the rocker pad: lash is a gap in the geometry only
    return [(p[0], p[1], p[2] - LASH) if p[2] > VALVE_LEN - 2 else p for p in m.v], m.f


def spring():
    n_turns, rw = 6.5, 1.7
    return helix(12.0, rw, 0.15 + rw, SPRING_LEN - 0.15 - 0.3 - rw, n_turns)


def lifter():
    top = LIFTER_LEN_FACE_TO_SOCKET - LASH - 4.5 - 0.1
    return solid_cyl(LIFTER_R, 0.0, top, 56, 1.0)


def pushrod():
    m = MB()
    m.add(sphere(4.5, 24, 12))
    m.add(sphere(4.5, 24, 12), shift(0, 0, K.PUSHROD_L))
    m.add(lathe([(0, 2.0), (2.6, 2.0), (2.6, K.PUSHROD_L - 2.0), (0, K.PUSHROD_L - 2.0)], 24))
    return m.get()


def rocker():
    """Local frame (x, w, u) with the origin on the pivot.  Valve pad toward +w, pushrod seat toward -w."""
    hw = 6.0
    m = MB()
    m.add(ax_x(tube(9.1, 12.0, -hw, hw, 40, 0.4)))
    m.add(box(-hw, hw, 10.5, 45.0, -4.4, 4.4))
    m.add(box(-hw, hw, -33.0, -10.5, -4.4, 4.4))
    m.add(ax_x(solid_cyl(PAD_R, -hw, hw, 32, 0.5)), shift(0, ROCKER_PAD_ARM, 0))
    return m.get()


# ---------------------------------------------------------------- static frame parts (bank-local coords: x, w, u)
def bank_cylinders(beta):
    return [n for n in range(1, 9) if cyl_bank(n) == beta]


def rocker_pedestal_x(beta):
    cyls = bank_cylinders(beta)
    xs = sorted([valve_x(n, k) for n in cyls for k in 'IE'])
    out = [xs[0] - 26.0]
    for a, b in zip(xs[1::2], xs[2::2]):
        out.append((a + b) / 2.0)
    out.append(xs[-1] + 26.0)
    return out


def head_pieces(beta):
    """Returns (plate_mesh, cutter_mesh, rest_mesh) for one cylinder head in bank-local coordinates.
    The plate is cut by a Boolean in scene.py with the cutters (valve pockets and stem holes)."""
    cyls = bank_cylinders(beta)
    x0 = cyl_x(cyls[0]) - 60.0
    x1 = cyl_x(cyls[-1]) + 60.0
    plate = box(x0, x1, -62.0, 62.0, HEAD_BOTTOM_U, HEAD_TOP_U)
    cut = MB()
    for n in cyls:
        for kind in 'IE':
            rv = VALVE_HEAD_D[kind] / 2
            xc = valve_x(n, kind)
            prof = [(0, HEAD_BOTTOM_U - 1), (rv + 0.4, HEAD_BOTTOM_U - 1), (rv + 0.4, VALVE_HEAD_U + 3.6), (4.4, VALVE_HEAD_U + 9.6),
                    (4.1, VALVE_HEAD_U + 9.6), (4.1, HEAD_TOP_U + 1), (0, HEAD_TOP_U + 1)]
            cut.add(lathe(prof, 48), shift(xc, 0, 0))
    rest = MB()
    for n in cyls:
        for kind in 'IE':
            xc = valve_x(n, kind)
            tw = [(4.1, HEAD_TOP_U - 1), (10.0, HEAD_TOP_U - 1), (10.0, SPRING_BASE_U - 4.0), (18.0, SPRING_BASE_U - 4.0), (18.0, SPRING_BASE_U), (4.1, SPRING_BASE_U)]
            rest.add(lathe(tw, 48, loop=True), shift(xc, 0, 0))
    pxs = rocker_pedestal_x(beta)          # the pedestals now belong to the rocker assembly (see rocker_pedestals)
    return plate, cut.get(), rest.get(), pxs


def rocker_pedestals(beta):
    """Pedestals that carry the rocker shaft, in the shaft frame (origin on the shaft axis).  They lift off the
    head together with the shaft and the rockers; the foot sits 0.05 mm above the head's top face."""
    pxs = rocker_pedestal_x(beta)
    mb = MB()
    for px in pxs:
        mb.add(ax_x(tube(9.05, 15.0, -6.0, 6.0, 40, 0.5)), shift(px, 0, 0))
        mb.add(box(px - 6.0, px + 6.0, -13.0, 13.0, HEAD_TOP_U + 0.05 - ROCKER_PIVOT_U, -14.0))
    return mb.get()


def rocker_shaft(beta):
    pxs = rocker_pedestal_x(beta)
    return ax_x(solid_cyl(9.0, pxs[0] - 8.0, pxs[-1] + 8.0, 40, 0.6)), pxs


def block_pieces(beta):
    """Bank block in bank-local coordinates: sleeves, deck plate (+ cutters), valley plate (+ cutters), lifter tubes, pylons."""
    cyls = bank_cylinders(beta)
    xs = [cyl_x(n) for n in cyls]
    sol = MB()
    deck_lo = DECK_U - 14.0
    for xc in xs:
        sol.add(tube(SLEEVE_ID / 2, SLEEVE_OD / 2, SLEEVE_BOTTOM_U, deck_lo, 72, 0.8), shift(xc, 0, 0))
    deck = box(xs[0] - 60.0, xs[-1] + 60.0, -62.0, 62.0, deck_lo, DECK_U)
    deck_cut = MB()
    for xc in xs:
        deck_cut.add(solid_cyl(SLEEVE_ID / 2, deck_lo - 1, DECK_U + 1, 72, 0.0), shift(xc, 0, 0))
    vx = sorted([valve_x(n, k) for n in cyls for k in 'IE'])
    VU0, VU1 = K.U_CAM + 42.5, K.U_CAM + 48.0              # plate underside is above the lobe nose radius (40.6 mm)
    valley = box(xs[0] - 80.0, xs[-1] + 80.0, K.W_CAM - 17.9, -52.0, VU0, VU1)
    valley_cut = MB()
    for xv in vx:
        valley_cut.add(solid_cyl(LIFTER_R + 0.15, VU0 - 8.0, VU1 + 4.0, 48, 0.0), shift(xv, K.W_CAM, 0))
    for xv in vx:
        sol.add(tube(LIFTER_R + 0.15, LIFTER_R + 3.5, VU1 - 0.5, VU1 + 48.5, 48, 0.6), shift(xv, K.W_CAM, 0))
    return sol.get(), deck, deck_cut.get(), valley, valley_cut.get(), xs


def pylon_x(beta):
    xs = [cyl_x(n) for n in bank_cylinders(beta)]
    return [(a + b) / 2.0 for a, b in zip(xs[:-1], xs[1:])]
