"""Reusable environment modules (collections). Each module builds into its own collection and can be saved to
assets/environments/env_library.blend and appended (or rebuilt procedurally) by scenes. All procedural / deterministic."""
from __future__ import annotations
import math, random
import bpy, bmesh
from mathutils import Vector
from . import materials as M
from .util import new_mesh_obj, ellipsoid, tube, collection, link
from .props import make_prop, _box

def _plane(name, size, mat, coll, loc=(0, 0, 0), rot=(0, 0, 0), sub=0):
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=max(1, sub), y_segments=max(1, sub), size=1.0); bmesh.ops.scale(bm, vec=Vector((size[0], size[1], 1)), verts=bm.verts)
    ob = new_mesh_obj(name, bm, mat, coll, smooth=False); ob.location = loc; ob.rotation_euler = [math.radians(r) for r in rot]; return ob

def _light(name, kind, loc, energy, color=(1, .7, .4), size=.5, coll=None, rot=None, spot=None):
    l = bpy.data.lights.new(name, kind); l.energy = energy; l.color = color
    if kind == "AREA": l.size = size
    if kind == "POINT": l.shadow_soft_size = size
    if kind == "SPOT": l.spot_size = math.radians(spot or 70); l.spot_blend = .6; l.shadow_soft_size = size
    ob = bpy.data.objects.new(name, l); ob.location = loc
    if rot: ob.rotation_euler = [math.radians(r) for r in rot]
    link(ob, coll); ob["practical"] = True; ob["base_energy"] = energy; return ob

def _window(name, center, size, coll, lit=True, facing=-1, depth=.12):
    """Wooden frame + glass pane (+ warm emissive interior glow when lit)."""
    fm, gm = M.wood(f"{name}.frame", "#4A2E1B"), M.glass(f"{name}.glass", "#DCEBFF", 1.4, .0)
    cx, cy, cz = center; w, h = size; out = []
    glow = M.emission(f"{name}.glow", "#FFB45C", 4.0)
    if lit: out.append(_plane(f"{name}.interior", (w * .98, h * .98), glow, coll, (cx, cy + .02, cz), (90, 0, 0)))
    out.append(_plane(f"{name}.glass", (w, h), gm, coll, (cx, cy - .0, cz), (90, 0, 0)))
    for nm, sz, loc in (("t", (w + .1, .06, .06), (cx, cy - .03, cz + h / 2)), ("b", (w + .1, .08, .06), (cx, cy - .04, cz - h / 2)), ("l", (.06, .06, h), (cx - w / 2, cy - .03, cz)), ("r", (.06, .06, h), (cx + w / 2, cy - .03, cz)), ("m", (.04, .04, h), (cx, cy - .02, cz)), ("mh", (w, .04, .04), (cx, cy - .02, cz))):
        out.append(_box(f"{name}.f{nm}", sz, fm, coll, loc, bevel=.006))
    return out

def _building(name, x0, width, height, depth, coll, color, y=3.0, windows=2, lit=0.7, seed=1):
    rng = random.Random(seed); brick = M.brick(f"{name}.brick", color)
    b = _box(name, (width, depth, height), brick, coll, (x0 + width / 2, y + depth / 2, height / 2))
    roof = _box(f"{name}.roof", (width + .3, depth + .3, .25), M.new(f"{name}.roofmat", "#3A2E3A", .8), coll, (x0 + width / 2, y + depth / 2, height + .12)); roof.parent = b
    for i in range(windows):
        wx = x0 + width * (i + .5) / windows
        for fl in (1, 2):
            if fl * 1.7 + 1.0 > height: continue
            _window(f"{name}.win{i}{fl}", (wx, y - .02, 1.1 + fl * 1.5), (.7, 1.0), coll, lit=rng.random() < lit)
    return b

# ------------------------------------------------------------------ modules
def street_base(coll, origin=(0, 0, 0), mist=0.0):
    ground = _plane("street.ground", (18, 9), M.stone("street.cobble", "#6A6872", wet=.85, scale=9), coll, (0, .5, 0), sub=1)
    curb = _box("street.curb", (18, .25, .12), M.stone("street.curbstone", "#8A8890", wet=.7, scale=4), coll, (0, 2.45, .06))
    drain = _box("street.drain", (18, .12, .02), M.metal("street.grate", "#2A2A30", .45), coll, (0, 1.15, .005))
    rng = random.Random(4); water = M.new("street.water", "#CDE0F0", .02, **{"coat_weight": 1.0, "transmission_weight": 0.0, "specular_ior_level": 1.0})
    water.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.04, .05, .07, 1)
    puddles = []
    for i in range(7):
        p = ellipsoid(f"street.puddle{i}", (rng.uniform(-4, 4), rng.uniform(-.9, 1.8), .004), (rng.uniform(.35, .8), rng.uniform(.2, .45), .002), water, coll, 20, 6, 0); puddles.append(p)
    return {"ground": ground, "puddles": puddles}

def shop_row(coll, origin=(-3.4, 2.9, 0)):
    cols = ["#8A4B3B", "#7C5A44", "#9B6B4E", "#6F4B50"]; x = origin[0]; out = []
    for i, (w, h) in enumerate(((1.9, 3.6), (1.6, 4.4), (2.0, 3.9))):
        out.append(_building(f"shop{i}", x, w, h, 1.6, coll, cols[i % 4], y=origin[1], windows=1 if w < 1.8 else 2, seed=i + 3)); x += w + .05
    return out

def bakery_front(coll, origin=(0, 2.6, 0)):
    ox, oy, _ = origin; w, h, d = 3.6, 3.7, 1.6
    wall = M.brick("bakery.brick", "#B5714C"); trim = M.wood("bakery.trim", "#5B3A22", .5); out = []
    body = _box("bakery.body", (w, d, h), wall, coll, (ox, oy + d / 2 + .0, h / 2)); out.append(body)
    # storefront opening is represented by big glass windows + door; interior glow behind
    out.append(_plane("bakery.interior_glow", (w * .92, 1.7), M.emission("bakery.glow", "#FFAA55", 3.2), coll, (ox + .55, oy - .035, 1.0 + .75 + .02), (90, 0, 0)))
    out.append(_box("bakery.stall", (w * .94, .5, .9), M.wood("bakery.stall", "#6B4426"), coll, (ox + .1, oy - .26, .45), bevel=.01))
    dm = make_prop("door", "bakery.door", coll); dm.location = (ox - .45 - 0.55, oy - .06, 0); dm["hinge"] = True; out.append(dm)
    out += _window("bakery.winL", (ox + 1.2, oy - .03, 1.55), (1.25, 1.1), coll, lit=True); out += _window("bakery.winR", (ox - 1.2, oy - .03, 1.55), (1.0, 1.1), coll, lit=True)
    # bread display + shelves visible through window
    rng = random.Random(8)
    for i in range(7):
        b = make_prop("bread_loaf" if i % 2 else "bread", f"bakery.disp{i}", coll, .8); b.location = (ox + .35 + i * .17, oy + .22, 1.1 + (.0 if i < 4 else .45)); b.rotation_euler = (0, 0, rng.uniform(-.4, .4)); out.append(b)
    out.append(_box("bakery.dispshelf", (1.4, .3, .03), M.wood("bakery.shelf"), coll, (ox + .85, oy + .22, 1.02)))
    # sign
    sign = _box("bakery.sign", (1.9, .08, .45), M.wood("bakery.signwood", "#7A4F2B"), coll, (ox, oy - .12, 2.95), bevel=.02); out.append(sign)
    cu = bpy.data.curves.new("bakery.signtext", "FONT"); cu.body = "BAKERY"; cu.size = .28; cu.align_x = "CENTER"; cu.extrude = .012; cu.offset_y = -.1
    tx = bpy.data.objects.new("bakery.signtext", cu); tx.data.materials.append(M.new("bakery.letters", "#F4D58A", .3, metallic=.6)); tx.location = (ox, oy - .17, 2.88); tx.rotation_euler = (math.radians(90), 0, 0); link(tx, coll); out.append(tx)
    for sd in (-1, 1): out.append(_box(f"bakery.bracket{sd}", (.05, .25, .05), M.metal("bakery.iron", "#2A2A30", .4), coll, (ox + sd * .8, oy - .08, 3.15)))
    # door handle + bell + step + flowerpots
    out.append(_box("bakery.step", (1.3, .45, .12), M.stone("bakery.stepstone", "#8E8A86", wet=.6, scale=6), coll, (ox - .45 - .05, oy - .28, .06), bevel=.01))
    bell = ellipsoid("bakery.bell", (ox - .45 - .1, oy - .12, 2.08), (.035, .035, .04), M.metal("bakery.bellmat", "#C9A24B", .25), coll, 12, 8, 1); out.append(bell); bell["bell"] = True
    for i, sx in enumerate((-1.45, 1.55)):
        pot = _box(f"bakery.pot{i}", (.22, .22, .24), M.new("bakery.terracotta", "#B5603A", .85), coll, (ox + sx, oy - .5, .12), bevel=.02); out.append(pot)
        for k in range(5): out.append(ellipsoid(f"bakery.flower{i}{k}", (ox + sx + (k - 2) * .05, oy - .5 + (k % 2) * .04, .3 + (k % 3) * .04), (.045, .045, .03), M.new(f"bakery.petal{k}", ["#E85A71", "#F7B731", "#F8F0E3", "#C86DD7", "#FF8C42"][k], .7), coll, 8, 6, 1))
        out.append(ellipsoid(f"bakery.foliage{i}", (ox + sx, oy - .5, .3), (.14, .14, .07), M.new("bakery.leaf", "#3E7A3B", .8), coll, 10, 7, 1))
    out.append(_box("bakery.awning", (w * .9, .7, .06), M.cloth("bakery.awnmat", "#B5413A"), coll, (ox + .1, oy - .45, 2.65)))
    # practical lights (warm window spill, key for the cold/warm contrast)
    out.append(_light("bakery.spill_front", "AREA", (ox + .55, oy - .5, 1.5), 260, (1, .62, .3), 2.4, coll, (90, 0, 0)))
    out.append(_light("bakery.door_spot", "SPOT", (ox - .5, oy - .35, 2.4), 110, (1, .66, .35), .3, coll, (20, 0, 0), spot=100))
    return out

def street_lamps(coll, origin=(0, 0, 0)):
    out = []
    for i, x in enumerate((-4.2, 4.6)):
        post = tube(f"lamp{i}.post", [Vector((x, 2.2, 0)), Vector((x, 2.2, 2.4))], [.04, .028], M.metal(f"lamp{i}.iron", "#222228", .4), coll, 10, 1); out.append(post)
        head = ellipsoid(f"lamp{i}.bulb", (x, 2.2, 2.5), (.1, .1, .13), M.emission(f"lamp{i}.glow", "#FFCB7A", 9.0), coll, 12, 8, 1); out.append(head)
        out.append(_light(f"lamp{i}.light", "POINT", (x, 2.0, 2.45), 160, (1, .75, .42), .12, coll))
    return out

def shelter(coll, origin=(-1.6, 1.9, 0)):
    ox, oy, _ = origin; cb = M.cardboard("shelter.cardboard"); out = []
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0); bmesh.ops.scale(bm, vec=Vector((1.0, .85, .62)), verts=bm.verts)
    front = [f for f in bm.faces if f.normal.y < -.5]; bmesh.ops.delete(bm, geom=front, context="FACES_ONLY")          # open front
    top = [f for f in bm.faces if f.normal.z > .5]
    box = new_mesh_obj("shelter.box", bm, cb, coll, smooth=False); box.location = (ox, oy, .31); box.modifiers.new("Solid", "SOLIDIFY").thickness = .018; out.append(box)
    for k, (sx, rz) in enumerate(((-.3, 12), (.28, -9))):      # torn, curled flaps
        fl = _box(f"shelter.flap{k}", (.4, .015, .3), cb, coll, (ox + sx, oy - .43, .64), bevel=.004); fl.rotation_euler = (math.radians(-40), 0, math.radians(rz)); out.append(fl)
    out.append(_box("shelter.torn", (.18, .02, .1), M.cardboard("shelter.torn", "#8F6C42"), coll, (ox + .42, oy - .4, .5)))
    bl = make_prop("blanket", "shelter.blanket", coll, 1.5); bl.location = (ox, oy - .05, .035); bl.rotation_euler = (0, 0, math.radians(8)); out.append(bl)
    eb = make_prop("empty_bowl", "shelter.bowl", coll); eb.location = (ox + .62, oy - .75, 0); out.append(eb)
    # wooden lean-to supports
    for k, sx in enumerate((-.62, .62)): out.append(_box(f"shelter.post{k}", (.06, .06, 1.1), M.wood("shelter.wood", "#5E3E24"), coll, (ox + sx, oy + .1, .55)))
    out.append(_box("shelter.roofplank", (1.6, .7, .04), M.wood("shelter.plank", "#6B4A2C"), coll, (ox, oy - .1, 1.12)))
    out.append(_light("shelter.dim", "AREA", (ox, oy - 1.2, 1.0), 30, (.6, .7, 1.0), 1.5, coll, (80, 0, 0)))
    return out

def alley(coll, origin=(0, 0, 0)):
    out = []; wallm = M.brick("alley.brick", "#6E4338")
    out.append(_plane("alley.ground", (9, 5), M.stone("alley.cobble", "#4F4E57", wet=.9, scale=8), coll, (0, .8, 0), sub=1))
    out.append(_box("alley.wallL", (9, .3, 4.2), wallm, coll, (0, 3.0, 2.1))); out.append(_box("alley.wallR", (.3, 5, 4.2), wallm, coll, (-3.6, 1.0, 2.1))); out.append(_box("alley.wallE", (.3, 5, 4.2), wallm, coll, (4.0, 1.0, 2.1)))
    stack = [(-.8, 1.5, 0, 1), (-.8, 1.5, .4, 1), (-1.45, 1.55, 0, 1), (.15, 1.6, 0, 1), (-.4, 1.95, 0, 1), (-1.1, 2.1, .4, 1), (2.8, 2.4, 0, 1), (3.3, 2.2, 0, 1), (2.9, 2.35, .4, 1)]
    for i, (x, y, z, s) in enumerate(stack):
        c = make_prop("crate", f"alley.crate{i}", coll); c.location = (x, y, z); c.rotation_euler = (0, 0, math.radians((i * 37) % 25 - 12)); out.append(c)
    out.append(_box("alley.barrel", (.5, .5, .7), M.wood("alley.barrelwood", "#5A3D26"), coll, (3.5, 1.3, .35), bevel=.05))
    water = M.new("alley.water", "#CDE0F0", .02, **{"coat_weight": 1.0}); water.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.03, .04, .06, 1)
    for i in range(5): out.append(ellipsoid(f"alley.puddle{i}", (-2 + i * 1.1, .2 + (i % 2) * .6, .004), (.5, .25, .002), water, coll, 18, 6, 0))
    out.append(_light("alley.far_glow", "AREA", (4.0, 1.0, 1.6), 60, (1, .6, .3), 1.5, coll, (0, 90, 0)))
    out.append(_light("alley.sky", "AREA", (0, 0, 4.4), 80, (.45, .5, .9), 5, coll, (180, 0, 0)))
    return out

def bakery_interior(coll, origin=(0, 0, 0)):
    out = []; wood = M.wood("int.wood", "#8A5A34"); wall = M.new("int.wall", "#E7CFA6", .85); plaster = M.new("int.plaster", "#F0DDB9", .9)
    out.append(_plane("int.floor", (7.2, 6), M.wood("int.floor", "#A8743F", .45, 34), coll, (0, 1.2, 0), sub=1))
    out.append(_box("int.backwall", (7.2, .2, 3.2), wall, coll, (0, 3.6, 1.6))); out.append(_box("int.wallR", (.2, 5, 3.2), wall, coll, (3.5, 1.2, 1.6)))
    out.append(_box("int.wallL", (.2, 5, 3.2), wall, coll, (-3.6, 1.2, 1.6))); out.append(_box("int.ceiling", (7.2, 5, .15), plaster, coll, (0, 1.2, 3.2)))
    for i in range(3):      # shelves with bread + baskets
        out.append(_box(f"int.shelf{i}", (2.4, .5, .05), wood, coll, (-1.8, 3.3, .8 + i * .75)))
        for k in range(6):
            b = make_prop(["bread_loaf", "bread", "bread"][k % 3], f"int.s{i}b{k}", coll, .85); b.location = (-2.7 + k * .38, 3.3, .82 + i * .75 + .05); b.rotation_euler = (0, 0, (k * .7) % .6 - .3); out.append(b)
        out.append(_box(f"int.shelfpost{i}", (.06, .5, 2.4), wood, coll, (-3.0 + i * 1.2, 3.3, 1.2)))
    cm = M.new("int.croissant", "#D79B4A", .6)
    out.append(_box("int.counter", (3.2, .8, .95), wood, coll, (0, 1.8, .475), bevel=.02)); out.append(_box("int.counter_top", (3.3, .9, .05), M.new("int.marble", "#EDE7DD", .25), coll, (0, 1.8, .97)))
    out.append(_box("int.display", (2.9, .6, .5), M.glass("int.dispglass", "#E8F4FF", 1.3, .0), coll, (0, 1.75, 1.25)))
    for i in range(5):
        cr = ellipsoid(f"int.croissant{i}", (-1.0 + i * .5, 1.75, 1.05), (.09, .06, .05), cm, coll, 12, 8, 1); cr.rotation_euler = (0, 0, i * .4); out.append(cr)
        ck = ellipsoid(f"int.cookie{i}", (-.9 + i * .5, 1.95, 1.0), (.05, .05, .012), M.new("int.cookiemat", "#9A6A38", .8), coll, 12, 6, 0); out.append(ck)
    tbl = _box("int.table", (1.1, .8, .5), wood, coll, (1.3, .9, .25), bevel=.02); out.append(tbl)
    for k, (cx, cy) in enumerate(((.5, .9), (2.1, .9))): out.append(_box(f"int.chair{k}", (.3, .3, .3), wood, coll, (cx, cy, .15), bevel=.02))
    for k in range(3):
        bk = _box(f"int.basket{k}", (.35, .3, .18), M.new("int.wicker", "#B98A4A", .9), coll, (2.6, 1.9 + k * .45, .09), bevel=.03); out.append(bk)
        b = make_prop("bread_loaf", f"int.basket_bread{k}", coll, .8); b.location = (2.6, 1.9 + k * .45, .22); out.append(b)
    for k in range(3): out.append(_box(f"int.flour{k}", (.3, .2, .42), M.paper(f"int.flourmat{k}"), coll, (3.1, 2.7 + k * .0 + (k % 2) * .2, .21 + k * .0), bevel=.03))
    for k, x in enumerate((-.6, .6)):
        out.append(tube(f"int.cord{k}", [Vector((x, 1.8, 3.2)), Vector((x, 1.8, 2.5))], [.008, .008], M.metal("int.cordmat", "#2A2A30"), coll, 6, 0))
        out.append(ellipsoid(f"int.lamp{k}", (x, 1.8, 2.45), (.16, .16, .13), M.emission(f"int.lampglow{k}", "#FFD08A", 6), coll, 14, 8, 1)); out.append(_light(f"int.lamplight{k}", "POINT", (x, 1.7, 2.3), 140, (1, .72, .4), .18, coll))
    out.append(_box("int.oven", (1.4, .8, 1.4), M.metal("int.ovenmat", "#4A3A32", .5), coll, (3.0, 3.2, .7)))
    out.append(_plane("int.ovenglow", (.8, .5), M.emission("int.ovenfire", "#FF7A2A", 6), coll, (3.0, 2.79, .6), (90, 0, 0))); out.append(_light("int.ovenlight", "AREA", (3.0, 2.6, .6), 90, (1, .45, .15), .8, coll, (90, 0, 0)))
    # window + open door on the left wall with a slice of sunny street outside
    out += _window("int.win", (3.38, 1.6, 1.7), (1.2, 1.1), coll, lit=False);
    out.append(_plane("int.doorway_view", (1.0, 2.0), M.emission("int.outside", "#FFE8B0", 2.2), coll, (-3.8, .8, 1.0), (90, 0, 90)))
    out.append(_light("int.fill", "AREA", (0, -1.0, 2.6), 200, (1, .8, .55), 4, coll, (0, 0, 0)))
    return out

def sunny_dressing(coll, origin=(0, 0, 0)):
    out = []; rng = random.Random(21)
    cols = ["#E85A71", "#F7B731", "#F8F0E3", "#C86DD7", "#FF8C42", "#6AB04C"]
    for i in range(24):
        x, y = rng.uniform(-4.5, 4.5), rng.uniform(1.9, 2.3)
        out.append(tube(f"sun.stem{i}", [Vector((x, y, 0)), Vector((x + .01, y, .2))], [.006, .005], M.new("sun.stem", "#3E7A3B", .8), coll, 5, 0))
        out.append(ellipsoid(f"sun.flower{i}", (x + .01, y, .22), (.04, .04, .025), M.new(f"sun.petal{i % 6}", cols[i % 6], .7), coll, 8, 6, 1))
    for i in range(3):
        out.append(_box(f"sun.bench{i}", (.9, .3, .05), M.wood("sun.bench"), coll, (-3.4 + i * 3.3, 1.0, .4), bevel=.01)); out.append(_box(f"sun.benchlegs{i}", (.8, .25, .4), M.wood("sun.benchl", "#5E3E24"), coll, (-3.4 + i * 3.3, 1.0, .2)))
    out.append(_light("sun.sky", "AREA", (0, -2, 5), 500, (1, .95, .85), 8, coll, (0, 0, 0)))
    return out

MODULES = {"street_base": street_base, "shop_row": shop_row, "bakery_front": bakery_front, "street_lamps": street_lamps, "shelter": shelter, "alley": alley, "bakery_interior": bakery_interior, "sunny_dressing": sunny_dressing}

def build_modules(env: dict, parent=None) -> dict:
    """Instantiate an environment definition (data/environments.json entry)."""
    built = {}
    for name, origin in env["modules"]:
        coll = collection(f"ENV_{name}", parent)
        fn = MODULES[name]
        built[name] = fn(coll, tuple(origin)) if name != "street_base" else fn(coll, tuple(origin))
    return built

def sunny_street_ground(coll):
    for ob in coll.all_objects:
        if ob.name.startswith("street.cobble") or ob.name == "street.ground":
            ob.data.materials.clear(); ob.data.materials.append(M.stone("street.clean", "#B6AFA3", wet=0.0, scale=8))
