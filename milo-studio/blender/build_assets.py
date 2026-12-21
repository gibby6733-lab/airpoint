"""build_assets.py -- --char milo|all [--out assets] [--scale .5] [--samples 24] [--no-render] [--quality medium]
Builds assets/characters/<id>/<id>.blend and reference renders (front, back, side, 3/4, happy, sad, crying, surprised)."""
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
from milo import util, expressions as X
from milo.characters import build_character
from milo.rigctl import Ctl
from milo.util import collection, link

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ANGLES = {"front": 0, "three_quarter": 35, "side": 90, "back": 180}
FACES = {"happy": "happy", "sad": "sad", "crying": "crying", "surprised": "surprised"}

def stage(cdef, outfit, quality):
    sc = util.reset_scene(); sc.render.resolution_x, sc.render.resolution_y = 768, 960
    w = bpy.data.worlds.new("W"); w.use_nodes = True; w.node_tree.nodes["Background"].inputs["Color"].default_value = (.62, .64, .7, 1); w.node_tree.nodes["Background"].inputs["Strength"].default_value = .8; sc.world = w
    ch = build_character(cdef, outfit, quality, 0.0, cdef["id"], collection("CH")); ctl = Ctl(ch, 30); X.register(ctl); X.apply_face(ctl, 0, ctl.face)
    H = max(ch.rig.data.bones[n].tail_local.z for n in ("head", "ear.L") if n in ch.rig.data.bones.keys()) * 1.15
    bpy.ops.mesh.primitive_plane_add(size=12); fl = bpy.context.object; fl.name = "ref.floor"; m = bpy.data.materials.new("fl"); m.diffuse_color = (.45, .47, .52, 1); fl.data.materials.append(m)
    def L(n, kind, loc, e, col=(1, 1, 1), size=2):
        l = bpy.data.lights.new(n, kind); l.energy = e; l.color = col
        if kind == "AREA": l.size = size
        ob = bpy.data.objects.new(n, l); ob.location = loc; ob.rotation_euler = (Vector((0, 0, H * .5)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); link(ob, collection("LIGHTS"))
    L("key", "AREA", (H * 2, -H * 3, H * 3), 110, (1, .95, .88), H * 3); L("fill", "AREA", (-H * 3, -H * 2, H * 1.5), 35, (.8, .88, 1), H * 3); L("rim", "AREA", (0, H * 3, H * 2.5), 60, (1, 1, 1), H * 2)
    cd = bpy.data.cameras.new("C"); cd.lens = 85; cd.sensor_fit = "VERTICAL"; cd.sensor_height = 36; cam = bpy.data.objects.new("C", cd); link(cam, collection("CAM")); sc.camera = cam
    dist = (H * 1.25) * 85 / 36; cam.location = (0, -dist, H * .5); cam.rotation_euler = (math.radians(90), 0, 0)
    return sc, ch, ctl, H, cam, dist

def render(sc, path, scale, samples):
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.render.resolution_percentage = int(scale * 100)
    sc.view_settings.view_transform = "Standard"; sc.render.filepath = path; bpy.ops.render.render(write_still=True)

def main():
    a = util.parse(); out = a.get("out", os.path.join(ROOT, "assets")); scale = float(a.get("scale", .5)); samples = int(a.get("samples", 24)); q = a.get("quality", "medium")
    defs = {os.path.splitext(f)[0]: json.load(open(os.path.join(ROOT, "data", "characters", f))) for f in os.listdir(os.path.join(ROOT, "data", "characters")) if f.endswith(".json")}
    ids = list(defs) if a.get("char", "all") == "all" else a["char"].split(",")
    for cid in ids:
        cdef = defs[cid]; sc, ch, ctl, H, cam, dist = stage(cdef, cdef.get("default_outfit"), q)
        d = os.path.join(out, "characters", cid); os.makedirs(d, exist_ok=True)
        ctl.flush(); sc.frame_set(1); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(d, f"{cid}.blend"))
        info = {"id": cid, "bones": len(ch.rig.data.bones), "parts": len(ch.parts), "blend": f"characters/{cid}/{cid}.blend"}
        if not a.get("no_render"):
            rd = os.path.join(out, "references", cid); os.makedirs(rd, exist_ok=True); shots = []
            for name, yaw in ANGLES.items():
                ch.rig.rotation_euler = (0, 0, math.radians(yaw)); render(sc, os.path.join(rd, f"{name}.png"), scale, samples); shots.append(name)
            ch.rig.rotation_euler = (0, 0, math.radians(15))
            for i, (name, ex) in enumerate(FACES.items()):    # face shots: close camera
                ctl.chan.clear(); X.apply_face(ctl, 0, X.NEUTRAL); f = 1
                X.set_expression(ch.uid, ex, 1.0, f, 1, ctl=ctl)
                if ex == "crying": X.crying_fx(ctl, f, f + 30, 1.0)
                ctl.flush(); sc.frame_set(f + 12 if ex == "crying" else f + 1)
                head = ch.rig.matrix_world @ ch.rig.pose.bones["head"].head; cam.location = head + Vector((0, -(H * .85) * 85 / 36, 0)); cam.rotation_euler = (math.radians(90), 0, 0)
                render(sc, os.path.join(rd, f"{name}.png"), scale, samples); shots.append(name)
            info["references"] = shots
        print("ASSET_OK", json.dumps(info))

if __name__ == "__main__": main()
