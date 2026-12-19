"""Procedural physically based materials (no image textures)."""
import bpy


def _metal(name, color, rough, aniso=0.0, scratch=0.04, rough_var=0.08, metallic=1.0, brush_scale=(1.0, 40.0, 40.0)):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != 'OUTPUT_MATERIAL':
            nt.nodes.remove(n)
    out = nt.nodes['Material Output']
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Base Color'].default_value = (*color, 1.0)
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Roughness'].default_value = rough
    if 'Anisotropic' in bsdf.inputs:
        bsdf.inputs['Anisotropic'].default_value = aniso
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = brush_scale          # stretched noise = machining / brushing direction
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    nz = nt.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 0.9
    nz.inputs['Detail'].default_value = 6.0
    nt.links.new(mp.outputs['Vector'], nz.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeMapRange')
    ramp.inputs['To Min'].default_value = max(rough - rough_var, 0.02)
    ramp.inputs['To Max'].default_value = rough + rough_var
    nt.links.new(nz.outputs['Fac'], ramp.inputs['Value'])
    nt.links.new(ramp.outputs['Result'], bsdf.inputs['Roughness'])
    if scratch > 0:
        nz2 = nt.nodes.new('ShaderNodeTexNoise')
        nz2.inputs['Scale'].default_value = 2.2
        nz2.inputs['Detail'].default_value = 3.0
        nt.links.new(mp.outputs['Vector'], nz2.inputs['Vector'])
        bump = nt.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = scratch
        bump.inputs['Distance'].default_value = 0.2
        nt.links.new(nz2.outputs['Fac'], bump.inputs['Height'])
        nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return m


def make_all():
    mats = {
        'alu': _metal('brushed_aluminium', (0.80, 0.81, 0.83), 0.34, aniso=0.5),
        'alu_dark': _metal('anodised_graphite', (0.16, 0.17, 0.18), 0.38, aniso=0.3, metallic=1.0),
        'steel': _metal('polished_steel', (0.72, 0.73, 0.75), 0.14, scratch=0.03, rough_var=0.05),
        'steel_dark': _metal('blackened_steel', (0.10, 0.10, 0.11), 0.30, scratch=0.03),
        'bronze': _metal('bronze', (0.80, 0.50, 0.24), 0.26, scratch=0.02),
    }
    f = bpy.data.materials.new('floor')
    f.use_nodes = True
    b = f.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (0.045, 0.047, 0.05, 1.0)
    b.inputs['Roughness'].default_value = 0.38
    b.inputs['Metallic'].default_value = 0.0
    nt = f.node_tree
    out = nt.nodes['Material Output']
    pos = nt.nodes.new('ShaderNodeNewGeometry'); ln = nt.nodes.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'
    mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = 3500.0; mr.inputs['From Max'].default_value = 9000.0
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (0.012, 0.013, 0.015, 1.0); em.inputs['Strength'].default_value = 1.0
    mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(pos.outputs['Position'], ln.inputs[0]); nt.links.new(ln.outputs['Value'], mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'], mx.inputs['Fac']); nt.links.new(b.outputs['BSDF'], mx.inputs[1]); nt.links.new(em.outputs['Emission'], mx.inputs[2])
    nt.links.new(mx.outputs['Shader'], out.inputs['Surface'])
    mats['floor'] = f
    return mats
