"""Procedural material library. Every function returns a bpy Material; shaders are Cycles+EEVEE compatible."""
from __future__ import annotations
import bpy
from .util import hex_rgba

_cache: dict[str, bpy.types.Material] = {}

def _set(node, name, val):
    for k in ([name] if isinstance(name, str) else name):
        if k in node.inputs:
            try: node.inputs[k].default_value = val; return True
            except Exception: pass
    return False

def new(name, color="#CCCCCC", rough=0.5, **kw):
    key = f"{name}"
    if key in _cache and _cache[key].name in bpy.data.materials: return _cache[key]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF"); c = hex_rgba(color) if isinstance(color, str) else color
    _set(bsdf, "Base Color", c); _set(bsdf, "Roughness", rough)
    m.diffuse_color = c
    for k, v in kw.items():
        _set(bsdf, k.replace("_", " ").title().replace("Ior", "IOR"), v)
    _cache[key] = m; return m

def emission(name, color, strength=5.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    for n in list(nt.nodes): nt.nodes.remove(n)
    e = nt.nodes.new("ShaderNodeEmission"); e.inputs["Color"].default_value = hex_rgba(color); e.inputs["Strength"].default_value = strength
    o = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(e.outputs[0], o.inputs[0]); return m

def fur(name, base, tip=None, rough=0.75, messy=0.0, dirt=0.0, wet=0.0, rings=0, ring_color=None, scale=40.0, seed=0.0):
    """Stylised fur shader: noise colour variation + bump + sheen (+ wetness & dirt & tail rings)."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; L = nt.links
    bsdf = N["Principled BSDF"]; tc = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (scale, scale, scale); mp.inputs["Location"].default_value = (seed, seed, seed)
    L.new(tc.outputs["Object"], mp.inputs["Vector"])
    noise = N.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value = 1.0; noise.inputs["Detail"].default_value = 6.0; noise.inputs["Roughness"].default_value = 0.7
    L.new(mp.outputs[0], noise.inputs["Vector"])
    ramp = N.new("ShaderNodeValToRGB"); ramp.color_ramp.elements[0].color = hex_rgba(base); ramp.color_ramp.elements[1].color = hex_rgba(tip or base)
    ramp.color_ramp.elements[0].position = 0.3; ramp.color_ramp.elements[1].position = 0.7
    L.new(noise.outputs["Fac"], ramp.inputs["Fac"]); col = ramp.outputs["Color"]
    # soft large-scale shading variation
    n2 = N.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 3.0; L.new(tc.outputs["Object"], n2.inputs["Vector"])
    mix = N.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.blend_type = "MULTIPLY"; mix.inputs[0].default_value = 0.18 + 0.25 * messy
    L.new(col, mix.inputs[6]); L.new(n2.outputs["Color"], mix.inputs[7]); col = mix.outputs[2]
    if dirt > 0:
        n3 = N.new("ShaderNodeTexNoise"); n3.inputs["Scale"].default_value = 6.0; n3.inputs["Detail"].default_value = 8
        L.new(tc.outputs["Object"], n3.inputs["Vector"])
        cr = N.new("ShaderNodeMapRange"); cr.inputs["From Min"].default_value = 0.45; cr.inputs["From Max"].default_value = 0.75
        L.new(n3.outputs["Fac"], cr.inputs["Value"])
        dm = N.new("ShaderNodeMix"); dm.data_type = "RGBA"; dm.inputs[7].default_value = hex_rgba("#4A3A2C")
        mulf = N.new("ShaderNodeMath"); mulf.operation = "MULTIPLY"; mulf.inputs[1].default_value = dirt
        L.new(cr.outputs[0], mulf.inputs[0]); L.new(mulf.outputs[0], dm.inputs[0])
        L.new(col, dm.inputs[6]); col = dm.outputs[2]
    if rings and ring_color:
        sep = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["Generated"], sep.inputs[0])
        w = N.new("ShaderNodeMath"); w.operation = "MULTIPLY"; w.inputs[1].default_value = rings * 3.14159 * 2; L.new(sep.outputs["Z"], w.inputs[0])
        s = N.new("ShaderNodeMath"); s.operation = "SINE"; L.new(w.outputs[0], s.inputs[0])
        st = N.new("ShaderNodeMath"); st.operation = "GREATER_THAN"; st.inputs[1].default_value = 0.45; L.new(s.outputs[0], st.inputs[0])
        rm = N.new("ShaderNodeMix"); rm.data_type = "RGBA"; rm.inputs[7].default_value = hex_rgba(ring_color)
        L.new(st.outputs[0], rm.inputs[0]); L.new(col, rm.inputs[6]); col = rm.outputs[2]
    # animatable wetness (keyframe nodes["Wetness"].outputs[0].default_value)
    wv = N.new("ShaderNodeValue"); wv.name = "Wetness"; wv.label = "Wetness"; wv.outputs[0].default_value = wet
    wd = N.new("ShaderNodeMix"); wd.data_type = "RGBA"; wd.blend_type = "MULTIPLY"; wd.inputs[7].default_value = (0.55, 0.52, 0.55, 1)
    L.new(wv.outputs[0], wd.inputs[0]); L.new(col, wd.inputs[6]); col = wd.outputs[2]
    L.new(col, bsdf.inputs["Base Color"])
    bump = N.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.25; bump.inputs["Distance"].default_value = 0.002
    nb = N.new("ShaderNodeTexNoise"); nb.inputs["Scale"].default_value = 220.0; nb.inputs["Detail"].default_value = 3.0; L.new(tc.outputs["Object"], nb.inputs["Vector"])
    L.new(nb.outputs["Fac"], bump.inputs["Height"]); L.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    rmap = N.new("ShaderNodeMapRange"); rmap.inputs["To Min"].default_value = rough; rmap.inputs["To Max"].default_value = max(rough - 0.4, 0.2)
    L.new(wv.outputs[0], rmap.inputs["Value"]); L.new(rmap.outputs[0], bsdf.inputs["Roughness"])
    cmap = N.new("ShaderNodeMath"); cmap.operation = "MULTIPLY"; cmap.inputs[1].default_value = 0.55
    L.new(wv.outputs[0], cmap.inputs[0]); L.new(cmap.outputs[0], bsdf.inputs["Coat Weight"])
    _set(bsdf, ["Sheen Weight", "Sheen"], 0.5); _set(bsdf, "Sheen Roughness", 0.5)
    _set(bsdf, ["Subsurface Weight", "Subsurface"], 0.12); _set(bsdf, "Subsurface Radius", (0.8, 0.3, 0.2)); _set(bsdf, "Subsurface Scale", 0.02)
    _set(bsdf, ["Coat Roughness", "Clearcoat Roughness"], 0.12)
    m.diffuse_color = hex_rgba(base); m["wetness"] = wet
    return m

def eye(name, iris="#43B883", pupil=1.0, iris_dark="#0F4A34"):
    """Procedural iris (radial gradient + pupil slit-round) on an object-space sphere facing -Y."""
    key = f"eye:{name}:{iris}"
    if key in _cache and _cache[key].name in bpy.data.materials: return _cache[key]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links
    bsdf = N["Principled BSDF"]; tc = N.new("ShaderNodeTexCoord")
    nz = N.new("ShaderNodeVectorMath"); nz.operation = "NORMALIZE"; L.new(tc.outputs["Object"], nz.inputs[0])
    dt = N.new("ShaderNodeVectorMath"); dt.operation = "DOT_PRODUCT"; dt.inputs[1].default_value = (0, -1, 0); L.new(nz.outputs[0], dt.inputs[0])
    ramp = N.new("ShaderNodeValToRGB"); cr = ramp.color_ramp
    cr.elements[0].position = 0.40; cr.elements[0].color = (0.004, 0.012, 0.01, 1)             # dark rim
    e1 = cr.elements.new(0.62); e1.color = hex_rgba(iris_dark)
    e2 = cr.elements.new(0.80); e2.color = hex_rgba(iris)
    e3 = cr.elements.new(0.90 - 0.04 * pupil); e3.color = hex_rgba("#BFF3D5")
    e4 = cr.elements.new(0.935 - 0.035 * pupil); e4.color = (0.0, 0.0, 0.0, 1)                  # pupil
    cr.elements[-1].position = 1.0; cr.elements[-1].color = (0, 0, 0, 1)
    pv = N.new("ShaderNodeValue"); pv.name = "Pupil"; pv.label = "Pupil"; pv.outputs[0].default_value = 1.0   # animatable dilation
    sub = N.new("ShaderNodeMath"); sub.operation = "SUBTRACT"; sub.inputs[1].default_value = 1.0; L.new(pv.outputs[0], sub.inputs[0])
    mul = N.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = 0.07; L.new(sub.outputs[0], mul.inputs[0])
    add = N.new("ShaderNodeMath"); add.operation = "ADD"; L.new(dt.outputs["Value"], add.inputs[0]); L.new(mul.outputs[0], add.inputs[1])
    L.new(add.outputs[0], ramp.inputs["Fac"]); L.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    _set(bsdf, "Roughness", 0.05); _set(bsdf, ["Coat Weight", "Clearcoat"], 1.0); _set(bsdf, ["Coat Roughness", "Clearcoat Roughness"], 0.0)
    _set(bsdf, "Specular IOR Level", 0.8)
    m.diffuse_color = hex_rgba(iris); _cache[key] = m; return m

def glass(name, color="#DDEEFF", ior=1.45, rough=0.02):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    _set(b, "Base Color", hex_rgba(color)); _set(b, "Roughness", rough); _set(b, ["Transmission Weight", "Transmission"], 1.0); _set(b, "IOR", ior)
    m.diffuse_color = (*hex_rgba(color)[:3], 0.25); return m

def woven(name, color, scale=120.0, rough=0.9):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N["Principled BSDF"]
    tc = N.new("ShaderNodeTexCoord"); br = N.new("ShaderNodeTexBrick"); br.inputs["Scale"].default_value = scale
    br.inputs["Color1"].default_value = hex_rgba(color); br.inputs["Color2"].default_value = tuple(c * 0.82 for c in hex_rgba(color)[:3]) + (1,)
    br.inputs["Mortar Size"].default_value = 0.0; br.inputs["Brick Width"].default_value = 0.5; br.inputs["Row Height"].default_value = 0.25
    L.new(tc.outputs["UV"] if False else tc.outputs["Object"], br.inputs["Vector"]); L.new(br.outputs["Color"], b.inputs["Base Color"])
    bump = N.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.4; L.new(br.outputs["Fac"], bump.inputs["Height"]); L.new(bump.outputs[0], b.inputs["Normal"])
    _set(b, "Roughness", rough); _set(b, ["Sheen Weight", "Sheen"], 0.8); m.diffuse_color = hex_rgba(color); return m

def wood(name, color="#8A5A34", rough=0.55, scale=22.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N["Principled BSDF"]
    tc = N.new("ShaderNodeTexCoord"); w = N.new("ShaderNodeTexWave"); w.wave_type = "BANDS"; w.inputs["Scale"].default_value = scale
    w.inputs["Distortion"].default_value = 6; w.inputs["Detail"].default_value = 3; L.new(tc.outputs["Object"], w.inputs["Vector"])
    r = N.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].color = tuple(c * .55 for c in hex_rgba(color)[:3]) + (1,); r.color_ramp.elements[1].color = hex_rgba(color)
    L.new(w.outputs["Color"], r.inputs["Fac"]); L.new(r.outputs[0], b.inputs["Base Color"]); _set(b, "Roughness", rough); m.diffuse_color = hex_rgba(color); return m

def stone(name, color="#6C6A70", wet=0.0, scale=7.0, cobble=True):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N["Principled BSDF"]
    tc = N.new("ShaderNodeTexCoord"); vo = N.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value = scale * 3.0; L.new(tc.outputs["Object"], vo.inputs["Vector"])
    r = N.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].color = tuple(c * .45 for c in hex_rgba(color)[:3]) + (1,); r.color_ramp.elements[1].color = hex_rgba(color)
    r.color_ramp.elements[0].position = 0.02; r.color_ramp.elements[1].position = 0.14
    vo.feature = "DISTANCE_TO_EDGE"; L.new(vo.outputs["Distance"], r.inputs["Fac"]); L.new(r.outputs[0], b.inputs["Base Color"])
    n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 4; L.new(tc.outputs["Object"], n.inputs["Vector"])
    mr = N.new("ShaderNodeMapRange"); mr.interpolation_type = "SMOOTHERSTEP"; mr.inputs["From Max"].default_value = 0.09; L.new(vo.outputs["Distance"], mr.inputs["Value"])
    bump = N.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.35; bump.inputs["Distance"].default_value = 0.012; L.new(mr.outputs[0], bump.inputs["Height"]); L.new(bump.outputs[0], b.inputs["Normal"])
    rough = N.new("ShaderNodeMapRange"); rough.inputs["To Min"].default_value = 0.85 - 0.75 * wet; rough.inputs["To Max"].default_value = 0.95 - 0.5 * wet
    L.new(n.outputs["Fac"], rough.inputs["Value"]); L.new(rough.outputs[0], b.inputs["Roughness"])
    _set(b, ["Coat Weight", "Clearcoat"], wet * 0.8); _set(b, ["Coat Roughness", "Clearcoat Roughness"], 0.03); m.diffuse_color = hex_rgba(color); return m

def brick(name, color="#8E4B3A"):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N["Principled BSDF"]
    tc = N.new("ShaderNodeTexCoord"); br = N.new("ShaderNodeTexBrick"); br.inputs["Scale"].default_value = 5.0
    br.inputs["Color1"].default_value = hex_rgba(color); br.inputs["Color2"].default_value = hex_rgba("#A25C45"); br.inputs["Mortar"].default_value = hex_rgba("#B8B2A6"); br.inputs["Mortar Size"].default_value = 0.012
    L.new(tc.outputs["Object"], br.inputs["Vector"]); L.new(br.outputs["Color"], b.inputs["Base Color"])
    bump = N.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.8; L.new(br.outputs["Fac"], bump.inputs["Height"]); L.new(bump.outputs[0], b.inputs["Normal"])
    _set(b, "Roughness", 0.85); m.diffuse_color = hex_rgba(color); return m

def cardboard(name="Cardboard", color="#B88B58"):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N["Principled BSDF"]
    tc = N.new("ShaderNodeTexCoord"); w = N.new("ShaderNodeTexWave"); w.inputs["Scale"].default_value = 90; w.inputs["Distortion"].default_value = 1.5
    L.new(tc.outputs["Object"], w.inputs["Vector"]); r = N.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].color = tuple(c * .8 for c in hex_rgba(color)[:3]) + (1,); r.color_ramp.elements[1].color = hex_rgba(color)
    L.new(w.outputs["Fac"], r.inputs["Fac"]); L.new(r.outputs[0], b.inputs["Base Color"]); _set(b, "Roughness", 0.95); m.diffuse_color = hex_rgba(color); return m

def bread_crust(name="Crust", color="#B9772F"):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, L = nt.nodes, nt.links; b = N["Principled BSDF"]
    tc = N.new("ShaderNodeTexCoord"); n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 18; n.inputs["Detail"].default_value = 8; L.new(tc.outputs["Object"], n.inputs["Vector"])
    r = N.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].color = hex_rgba("#8A4E1B"); r.color_ramp.elements[1].color = hex_rgba("#E0A75A"); L.new(n.outputs["Fac"], r.inputs["Fac"]); L.new(r.outputs[0], b.inputs["Base Color"])
    bump = N.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.5; bump.inputs["Distance"].default_value = 0.004; L.new(n.outputs["Fac"], bump.inputs["Height"]); L.new(bump.outputs[0], b.inputs["Normal"])
    _set(b, "Roughness", 0.7); _set(b, ["Subsurface Weight", "Subsurface"], 0.1); m.diffuse_color = hex_rgba(color); return m

def milk(name="Milk"):
    return new(name, "#FBF8F0", 0.25, **{"subsurface_weight": 0.3, "coat_weight": 0.5})

def water_drop(name="Tear"):
    m = glass(name, "#F4FAFF", 1.33, 0.0); return m

def metal(name, color="#9A9AA2", rough=0.35):
    return new(name, color, rough, metallic=1.0)

def paper(name, color="#EDE4D0"): return new(name, color, 0.9)
def cloth(name, color, rough=0.9): return new(name, color, rough, **{"sheen_weight": 0.1})
