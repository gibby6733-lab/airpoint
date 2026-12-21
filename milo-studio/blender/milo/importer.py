"""Asset import adapters (BLEND / GLB / GLTF / FBX / OBJ) + bone mapping + rig-contract validation.

A character asset can replace the procedural one if its armature satisfies CONTRACT (bone names the animation library drives).
Anything else is reported precisely (which bones are missing) instead of failing silently or pretending to work."""
from __future__ import annotations
import json
from pathlib import Path
import bpy

CONTRACT = ["root", "pelvis", "spine", "chest", "neck", "head", "upper_arm.L", "upper_arm.R", "forearm.L", "forearm.R", "thigh.L", "thigh.R",
            "ik_foot.L", "ik_foot.R", "eye_target", "tail_base"]
OPTIONAL = ["jaw", "eyelid.L", "eyelid.R", "ear.L", "ear.R", "brow.L", "brow.R", "mouth_corner.L", "mouth_corner.R", "ATT_paw.L", "ATT_paw.R", "ATT_chest", "ATT_neck", "ATT_body", "ATT_mouth", "ATT_head"]
SUPPORTED = {".blend", ".glb", ".gltf", ".fbx", ".obj"}

def import_file(path: str, collection: bpy.types.Collection | None = None) -> list[bpy.types.Object]:
    p = Path(path); ext = p.suffix.lower()
    if ext not in SUPPORTED: raise ValueError(f"unsupported asset type {ext}; supported: {sorted(SUPPORTED)}")
    before = set(bpy.data.objects)
    if ext == ".blend":
        with bpy.data.libraries.load(str(p), link=False) as (src, dst): dst.objects = list(src.objects)
        for ob in dst.objects:
            if ob is not None: (collection or bpy.context.scene.collection).objects.link(ob)
    elif ext in (".glb", ".gltf"): bpy.ops.import_scene.gltf(filepath=str(p))
    elif ext == ".fbx": bpy.ops.import_scene.fbx(filepath=str(p))
    elif ext == ".obj": bpy.ops.wm.obj_import(filepath=str(p))
    new = [o for o in bpy.data.objects if o not in before]
    if collection:
        for o in new:
            if o.name not in collection.objects:
                for c in list(o.users_collection): c.objects.unlink(o)
                collection.objects.link(o)
    return new

def apply_bone_map(arm: bpy.types.Object, mapping_file: str) -> dict:
    m = json.loads(Path(mapping_file).read_text()); pre = m.get("prefix", ""); renamed, missing = {}, []
    bones = arm.data.bones
    for ext_name, mine in m["map"].items():
        b = bones.get(pre + ext_name) or bones.get(ext_name)
        if b is None: missing.append(ext_name); continue
        renamed[b.name] = mine; b.name = mine
    return {"renamed": renamed, "missing_external": missing}

def validate_contract(arm: bpy.types.Object) -> dict:
    names = set(arm.data.bones.keys())
    return {"missing_required": [b for b in CONTRACT if b not in names], "missing_optional": [b for b in OPTIONAL if b not in names], "ok": all(b in names for b in CONTRACT)}

def load_character_asset(asset: dict, collection):
    """asset: {"path":..., "bone_map": "mixamo"|path|None}. Returns (armature, report)."""
    objs = import_file(asset["path"], collection); arms = [o for o in objs if o.type == "ARMATURE"]
    if not arms: raise RuntimeError(f"{asset['path']}: no armature found")
    arm = arms[0]; rep = {"objects": len(objs)}
    if asset.get("bone_map"):
        f = asset["bone_map"] if Path(asset["bone_map"]).exists() else str(Path(__file__).resolve().parents[2] / "data" / "bone_maps" / f"{asset['bone_map']}.json")
        rep["bone_map"] = apply_bone_map(arm, f)
    rep["contract"] = validate_contract(arm)
    return arm, rep
