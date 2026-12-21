"""render_scene.py -- --blend scene.blend --out dir [--mode draft|final|preview] [--frames 0,40,80 | --start A --end B --step S]
[--engine auto|cycles|eevee] [--device cpu|gpu|auto] [--scale 1.0] [--report rep.json]
Writes <out>/frame_%05d.png. Engine choice is reported honestly: Eevee needs a GPU/GL context, Cycles runs anywhere."""
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from milo import util

MODES = {   # samples, denoise, scale, bounces
    "preview": dict(samples=12, scale=.35, bounces=3),
    "draft": dict(samples=24, scale=.5, bounces=4),
    "final": dict(samples=96, scale=1.0, bounces=6),
}

def pick_engine(want):
    ids = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
    eevee = next((i for i in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE") if i in ids), None)
    if want == "eevee" and eevee: return eevee
    return "CYCLES"

def setup_devices(sc, want):
    info = {"requested": want, "used": "CPU", "devices": []}
    try:
        cp = bpy.context.preferences.addons["cycles"].preferences
        for t in ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI"):
            try:
                cp.compute_device_type = t; cp.get_devices()
                gpus = [d for d in cp.devices if d.type != "CPU"]
                if gpus:
                    info["devices"] = [f"{d.type}:{d.name}" for d in gpus]
                    if want in ("gpu", "auto"):
                        for d in cp.devices: d.use = d.type != "CPU"
                        sc.cycles.device = "GPU"; info["used"] = f"GPU/{t}"; return info
                    break
            except Exception: continue
    except Exception as e: info["error"] = str(e)
    sc.cycles.device = "CPU"; info["used"] = "CPU" + (" (no GPU found; falling back)" if want == "gpu" else ""); return info

def main():
    a = util.parse(); bpy.ops.wm.open_mainfile(filepath=a["blend"]); sc = bpy.context.scene
    mode = MODES[a.get("mode", "draft")]; eng = pick_engine(a.get("engine", "cycles")); sc.render.engine = eng
    scale = float(a.get("scale", mode["scale"])); sc.render.resolution_percentage = max(5, int(round(scale * 100)))
    dev = {"used": "n/a"}
    if eng == "CYCLES":
        sc.cycles.samples = int(a.get("samples", mode["samples"])); sc.cycles.use_denoising = True
        try: sc.cycles.denoiser = "OPENIMAGEDENOISE"
        except Exception: pass
        sc.cycles.max_bounces = mode["bounces"]; sc.cycles.diffuse_bounces = 2; sc.cycles.glossy_bounces = 2; sc.cycles.transmission_bounces = 2; sc.cycles.volume_bounces = 0
        sc.cycles.use_adaptive_sampling = True; sc.cycles.sample_clamp_indirect = 8
        dev = setup_devices(sc, a.get("device", "auto")); sc.render.threads_mode = "AUTO"
    else:
        try: sc.eevee.taa_render_samples = int(mode["samples"])
        except Exception: pass
    sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGB"; sc.render.film_transparent = False
    out = a["out"]; os.makedirs(out, exist_ok=True)
    if "frames" in a: frames = [int(x) for x in str(a["frames"]).split(",") if x != ""]
    else: frames = list(range(int(a.get("start", sc.frame_start)), int(a.get("end", sc.frame_end)) + 1, int(a.get("step", 1))))
    t0 = time.time(); per = []
    for f in frames:
        fp = os.path.join(out, f"frame_{f:05d}.png")
        if a.get("skip_existing") and os.path.exists(fp): continue
        t = time.time(); sc.frame_set(f); sc.render.filepath = fp; bpy.ops.render.render(write_still=True); per.append(round(time.time() - t, 2))
    rep = {"blend": a["blend"], "engine": eng, "device": dev, "frames_rendered": len(per), "samples": sc.cycles.samples if eng == "CYCLES" else None, "resolution": [sc.render.resolution_x * sc.render.resolution_percentage // 100, sc.render.resolution_y * sc.render.resolution_percentage // 100],
           "frames": len(frames), "seconds": round(time.time() - t0, 1), "per_frame": per}
    if a.get("report"): json.dump(rep, open(a["report"], "w"), indent=1)
    print("RENDER_OK", json.dumps(rep))

if __name__ == "__main__": main()
