import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
out = {"blender": bpy.app.version_string, "engines": [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items], "cycles_devices": [], "compute_types": []}
try:
    cp = bpy.context.preferences.addons["cycles"].preferences
    for t in ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI"):
        try:
            cp.compute_device_type = t; cp.get_devices(); gp = [f"{d.type}:{d.name}" for d in cp.devices if d.type != "CPU"]
            if gp: out["compute_types"].append(t); out["cycles_devices"] += gp
        except Exception: pass
    out["cycles_cpu"] = [d.name for d in cp.devices if d.type == "CPU"] or ["CPU"]
except Exception as e: out["error"] = str(e)
out["gpu_rendering_available"] = bool(out["cycles_devices"])
print("PROBE_OK" + json.dumps(out))
