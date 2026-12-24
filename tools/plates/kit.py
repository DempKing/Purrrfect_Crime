"""Shared parts for the loot and prop renders (see loot.py and props.py): materials, simple shapes, furniture
from art/models, a night city, and rendering. Lengths are meters; z is up and cameras look along +y."""
import json
import math
import os
import random

import bpy
from mathutils import Vector

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
MODELS = os.environ.get('MODELS', '/tmp/glb')  # plain (uncompressed) copies of art/models/*.glb
OUT = os.path.join(ROOT, 'art', 'plates')


def reset(world=(0.004, 0.006, 0.02), strength=1.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 6
    s.cycles.sample_clamp_indirect = 4
    s.view_settings.view_transform = 'AgX'
    w = bpy.data.worlds.new('w')
    s.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground')
    out = w.node_tree.nodes.get('World Output') or w.node_tree.nodes.new('ShaderNodeOutputWorld')
    w.node_tree.links.new(bg.outputs[0], out.inputs[0])
    bg.inputs[0].default_value = (*world, 1)
    bg.inputs[1].default_value = strength
    return s


def rgb(h):
    """A hex color as linear light."""
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c) + (1,)


def _bsdf(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = m.node_tree.nodes
    b = next((x for x in n if x.type == 'BSDF_PRINCIPLED'), None)
    if not b:
        b = n.new('ShaderNodeBsdfPrincipled')
        o = n.new('ShaderNodeOutputMaterial')
        m.node_tree.links.new(b.outputs[0], o.inputs[0])
    return m, b


def mat(color, rough=0.7, metal=0.0, bump=0.0, scale=12.0, vary=0.25, stretch=(1, 1, 1), color2=None):
    """A solid stuff with a little unevenness in its color and surface."""
    m, b = _bsdf('m')
    t = m.node_tree
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    co = t.nodes.new('ShaderNodeTexCoord')
    mp = t.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = stretch
    t.links.new(co.outputs['Object'], mp.inputs[0])
    nz = t.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = scale
    nz.inputs['Detail'].default_value = 8
    t.links.new(mp.outputs[0], nz.inputs['Vector'])
    ramp = t.nodes.new('ShaderNodeValToRGB')
    a = rgb(color)
    c2 = rgb(color2) if color2 is not None else tuple(v * (1 - vary) for v in a[:3]) + (1,)
    ramp.color_ramp.elements[0].color = c2
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[1].color = a
    ramp.color_ramp.elements[1].position = 0.65
    t.links.new(nz.outputs[0], ramp.inputs[0])
    t.links.new(ramp.outputs[0], b.inputs['Base Color'])
    if bump:
        bp = t.nodes.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = bump
        bp.inputs['Distance'].default_value = 0.02
        t.links.new(nz.outputs[0], bp.inputs['Height'])
        t.links.new(bp.outputs[0], b.inputs['Normal'])
    return m


def brick(color, color2, mortar, scale=1.0, w=0.24, h=0.08, rough=0.85, gap=0.012, offset=0.5, bump=0.5):
    """Bricks, blocks or floorboards."""
    m, b = _bsdf('brick')
    t = m.node_tree
    b.inputs['Roughness'].default_value = rough
    co = t.nodes.new('ShaderNodeTexCoord')
    # Walls run along x or y: put whichever it is across the bricks.
    geo = t.nodes.new('ShaderNodeSeparateXYZ')
    t.links.new(co.outputs['Object'], geo.inputs[0])
    nrm = t.nodes.new('ShaderNodeSeparateXYZ')
    t.links.new(co.outputs['Normal'], nrm.inputs[0])
    ax = t.nodes.new('ShaderNodeMath'); ax.operation = 'ABSOLUTE'
    t.links.new(nrm.outputs[0], ax.inputs[0])
    az = t.nodes.new('ShaderNodeMath'); az.operation = 'ABSOLUTE'
    t.links.new(nrm.outputs[2], az.inputs[0])
    def mix(f, a, c):
        n = t.nodes.new('ShaderNodeMix')
        t.links.new(f, n.inputs[0]); t.links.new(a, n.inputs[2]); t.links.new(c, n.inputs[3])
        return n.outputs[0]
    u = mix(ax.outputs[0], geo.outputs[0], geo.outputs[1])
    v = mix(az.outputs[0], geo.outputs[2], geo.outputs[1])
    cb = t.nodes.new('ShaderNodeCombineXYZ')
    t.links.new(u, cb.inputs[0]); t.links.new(v, cb.inputs[1])
    br = t.nodes.new('ShaderNodeTexBrick')
    br.inputs['Scale'].default_value = scale
    br.inputs['Brick Width'].default_value = w
    br.inputs['Row Height'].default_value = h
    br.inputs['Mortar Size'].default_value = gap
    br.inputs['Color1'].default_value = rgb(color)
    br.inputs['Color2'].default_value = rgb(color2)
    br.inputs['Mortar'].default_value = rgb(mortar)
    br.offset = offset
    t.links.new(cb.outputs[0], br.inputs['Vector'])
    nz = t.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 9
    nz.inputs['Detail'].default_value = 8
    t.links.new(co.outputs['Object'], nz.inputs['Vector'])
    mul = t.nodes.new('ShaderNodeMixRGB'); mul.blend_type = 'MULTIPLY'; mul.inputs[0].default_value = 0.7
    t.links.new(br.outputs['Color'], mul.inputs[1]); t.links.new(nz.outputs[0], mul.inputs[2])
    t.links.new(mul.outputs[0], b.inputs['Base Color'])
    bp = t.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = bump
    bp.inputs['Distance'].default_value = 0.012
    bp.invert = True
    t.links.new(br.outputs['Fac'], bp.inputs['Height'])
    t.links.new(bp.outputs[0], b.inputs['Normal'])
    return m


def glow(color, strength):
    m = bpy.data.materials.new('glow')
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    e = t.nodes.new('ShaderNodeEmission')
    e.inputs[0].default_value = rgb(color)
    e.inputs[1].default_value = strength
    o = t.nodes.new('ShaderNodeOutputMaterial')
    t.links.new(e.outputs[0], o.inputs[0])
    return m


def glass(color=0xbfd4ff, alpha=0.12):
    m, b = _bsdf('glass')
    b.inputs['Base Color'].default_value = rgb(color)
    b.inputs['Roughness'].default_value = 0.05
    b.inputs['Alpha'].default_value = alpha
    return m


def _add(o, m, bevel=0.0, smooth=False):
    if m:
        o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width = bevel
        b.segments = 3
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
    return o


def _solid(at, verts, faces, m, bevel=0.0, rot=(0, 0, 0), smooth=False):
    o = mesh(verts, faces, m)
    o.location = at
    o.rotation_euler = rot
    if bevel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width = bevel
        b.segments = 3
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = abs(p.normal.z) < 0.95
    return o


def box(at, size, m, bevel=0.0, rot=0.0, tilt=(0, 0)):
    """A box standing on `at` (the middle of its underside)."""
    x, y, z = (v / 2 for v in size)
    v = [(sx * x, sy * y, sz * z) for sz in (-1, 1) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    f = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return _solid((at[0], at[1], at[2] + z), v, f, m, bevel, (tilt[0], tilt[1], rot))


def cyl(at, r, h, m, r2=None, n=48, rot=(0, 0, 0), bevel=0.0):
    """A cylinder or a cone, standing on `at`."""
    r2 = r if r2 is None else r2
    ang = [i / n * math.tau for i in range(n)]
    v = [(math.cos(a) * q, math.sin(a) * q, z) for q, z in ((r, -h / 2), (r2, h / 2)) for a in ang]
    f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    f += [tuple(reversed(range(n))), tuple(range(n, 2 * n))]
    return _solid((at[0], at[1], at[2] + h / 2), v, f, m, bevel, rot, smooth=n > 12)


def ball(at, r, m, squash=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=r, location=at)
    o = bpy.context.object
    o.scale = squash
    return _add(o, m, smooth=True)


def ring(at, r, thick, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=r, minor_radius=thick, major_segments=96, minor_segments=16, location=at, rotation=rot
    )
    return _add(bpy.context.object, m, smooth=True)


def mesh(verts, faces, m, smooth=False):
    d = bpy.data.meshes.new('x')
    d.from_pydata(verts, [], faces)
    d.update()
    o = bpy.data.objects.new('x', d)
    bpy.context.collection.objects.link(o)
    return _add(o, m, smooth=smooth)


def cloth(w, h, m, at, rot=0.0, folds=9, deep=0.05, gather=1.0, seed=1):
    """A hanging curtain, top at `at`."""
    rnd = random.Random(seed)
    ph = [rnd.random() * 6 for _ in range(4)]
    nu, nv = folds * 10, 30
    vs, fs = [], []
    for j in range(nv + 1):
        v = j / nv
        for i in range(nu + 1):
            u = i / nu
            s = (u - 0.5) * w * (1 - (1 - gather) * math.sin(v * math.pi * 0.62))
            d = math.sin(u * folds * 6.28 + ph[0]) * deep * (0.6 + 0.4 * v)
            d += math.sin(u * folds * 2.7 + ph[1] + v * 1.3) * deep * 0.6
            vs.append((s * math.cos(rot) - d * math.sin(rot) + at[0], s * math.sin(rot) + d * math.cos(rot) + at[1], at[2] - v * h))
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            fs.append((a, a + 1, a + nu + 2, a + nu + 1))
    o = mesh(vs, fs, m, smooth=True)
    s = o.modifiers.new('s', 'SOLIDIFY')
    s.thickness = 0.008
    return o


def model(name, at, height=None, rot=0.0, width=None, tint=None):
    """A piece of furniture from art/models, scaled to a height or width, standing on `at`."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS, name + '.glb'))
    new = [o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in new if o.type == 'MESH' for c in o.bound_box]
    lo = Vector([min(p[i] for p in pts) for i in range(3)])
    hi = Vector([max(p[i] for p in pts) for i in range(3)])
    size = hi - lo
    s = height / size.z if height else width / max(size.x, size.y) if width else 1
    root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(root)
    for o in new:
        if o.parent is None:
            o.parent = root
            o.matrix_parent_inverse.identity()
            o.location -= Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
    root.scale = (s, s, s)
    root.rotation_euler = (0, 0, rot)
    root.location = at
    if tint is not None:
        for o in new:
            for sl in getattr(o, 'material_slots', []):
                b = next((x for x in sl.material.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'), None)
                if b and b.inputs['Base Color'].links:
                    t = sl.material.node_tree
                    src = b.inputs['Base Color'].links[0].from_socket
                    mx = t.nodes.new('ShaderNodeMixRGB')
                    mx.blend_type = 'MULTIPLY'
                    mx.inputs[0].default_value = 1
                    mx.inputs[2].default_value = rgb(tint)
                    t.links.new(src, mx.inputs[1])
                    t.links.new(mx.outputs[0], b.inputs['Base Color'])
    return root


def light(kind, at, color, power, size=0.2, to=None, spot=1.0, blend=0.6):
    d = bpy.data.lights.new('l', kind)
    d.color = rgb(color)[:3]
    d.energy = power
    if kind == 'AREA':
        d.size = size
    elif kind == 'SUN':
        d.angle = size
    else:
        d.shadow_soft_size = size
    if kind == 'SPOT':
        d.spot_size = spot
        d.spot_blend = blend
    o = bpy.data.objects.new('l', d)
    o.location = at
    if to is not None:
        o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.collection.objects.link(o)
    return o


def unseen(o):
    """Lights the scene without showing itself."""
    o.visible_camera = False
    return o


# The night city


def windows(seed, warm=True, lit=0.35, bright=2.2):
    """Walls with rows of windows, some of them lit."""
    m, b = _bsdf('tower')
    t = m.node_tree
    b.inputs['Base Color'].default_value = rgb([0x2a2f4a, 0x343044, 0x262b3e, 0x3a3340][seed % 4])
    b.inputs['Roughness'].default_value = 0.8
    N, L = t.nodes.new, t.links.new
    co = N('ShaderNodeTexCoord')
    sp = N('ShaderNodeSeparateXYZ')
    L(co.outputs['Object'], sp.inputs[0])
    def mt(op, a, c=None, d=None):
        n = N('ShaderNodeMath')
        n.operation = op
        for i, v in enumerate((a, c, d)):
            if v is None:
                continue
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                L(v, n.inputs[i])
        return n.outputs[0]
    w, h = [(1.5, 2.9), (1.9, 3.3), (1.25, 2.7), (2.3, 3.1)][seed % 4]
    along = mt('ADD', sp.outputs[0], sp.outputs[1])
    u = mt('DIVIDE', along, w)
    v = mt('DIVIDE', sp.outputs[2], h)
    fu, fv = mt('FRACT', u), mt('FRACT', v)
    inside = mt('MULTIPLY', mt('COMPARE', fu, 0.5, 0.21), mt('COMPARE', fv, 0.5, 0.27))
    cb = N('ShaderNodeCombineXYZ')
    L(mt('FLOOR', u), cb.inputs[0]); L(mt('FLOOR', v), cb.inputs[1])
    cb.inputs[2].default_value = seed * 3.7
    wn = N('ShaderNodeTexWhiteNoise')
    L(cb.outputs[0], wn.inputs['Vector'])
    on = mt('LESS_THAN', wn.outputs['Value'], lit)
    ramp = N('ShaderNodeValToRGB')
    e = ramp.color_ramp
    e.elements[0].color = rgb(0xff9a3c if warm else 0x9db8ff)
    e.elements[1].color = rgb(0xffdf9e if warm else 0xffc987)
    sep = N('ShaderNodeSeparateColor')
    L(wn.outputs['Color'], sep.inputs[0])
    L(sep.outputs[1], ramp.inputs[0])
    L(ramp.outputs[0], b.inputs['Emission Color'])
    up = N('ShaderNodeSeparateXYZ')
    L(co.outputs['Normal'], up.inputs[0])
    side = mt('LESS_THAN', mt('ABSOLUTE', up.outputs[2]), 0.5)
    L(mt('MULTIPLY', mt('MULTIPLY', mt('MULTIPLY', inside, on), side), mt('MULTIPLY', sep.outputs[2], bright)), b.inputs['Emission Strength'])
    return m


def tower(x, y, base, w, d, h, m, roof, style, rnd):
    box((x, y, base), (w, d, h), m)
    top = base + h
    if style == 0:  # stepped back, with a spire
        box((x, y, top), (w * 0.66, d * 0.66, h * 0.16), m)
        box((x, y, top + h * 0.16), (w * 0.36, d * 0.36, h * 0.1), m)
        cyl((x, y, top + h * 0.26), w * 0.12, h * 0.2, roof, r2=0.02, n=8)
    elif style == 1:  # a pitched roof with chimneys
        r = w * 0.45
        mesh(
            [(x - w / 2, y - d / 2, top), (x + w / 2, y - d / 2, top), (x + w / 2, y + d / 2, top), (x - w / 2, y + d / 2, top), (x - w * 0.3, y, top + r), (x + w * 0.3, y, top + r)],
            [(0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)],
            roof,
        )
        box((x + w * 0.25, y, top), (w * 0.09, w * 0.09, r * 1.35), roof)
    elif style == 2:  # a dome
        cyl((x, y, top), w * 0.36, w * 0.18, m)
        ball((x, y, top + w * 0.18), w * 0.34, roof, (1, 1, 1.1))
        cyl((x, y, top + w * 0.52), w * 0.05, w * 0.3, roof, r2=0.01, n=8)
    elif style == 3:  # a gothic steeple
        cyl((x, y, top), w * 0.62, w * (1.1 + rnd.random() * 0.7), roof, r2=0.01, n=4, rot=(0, 0, math.pi / 4))
        for sx in (-1, 1):
            cyl((x + sx * w * 0.42, y - d * 0.42, top), w * 0.1, w * 0.7, roof, r2=0.01, n=6)
    else:  # flat, with a parapet and a water tank
        box((x, y, top), (w * 1.04, d * 1.04, 0.5), roof)
        if rnd.random() < 0.6:
            cyl((x + w * 0.2, y, top + 1.6), w * 0.13, 2.4, roof, n=16)
            cyl((x + w * 0.2, y, top + 4), w * 0.15, 1.0, roof, r2=0.02, n=16)


def city(level=-26.0, near=38.0, far=330.0, seed=4, gap=(0, 0), spread=1.15, tall=1.0):
    """A city below and behind: rows of buildings, taller and mistier the farther they are."""
    rnd = random.Random(seed)
    mats = [windows(i, warm=i % 5 != 4, lit=0.34 + 0.06 * (i % 4)) for i in range(10)]
    roofs = [mat(c, 0.7, vary=0.3, scale=0.4) for c in (0x2b2f45, 0x30283a, 0x283a45)]
    y = near
    while y < far:
        w0 = 7 + y * 0.03
        x = -y * spread
        while x < y * spread:
            w = w0 * (0.75 + rnd.random() * 0.8)
            up = (8 + rnd.random() ** 2 * 22 + y * 0.085 * rnd.random()) * tall
            a = x / y
            if gap[0] < a < gap[1]:
                up *= 0.55
            tower(x + w / 2, y + rnd.random() * 6, level, w, w * (0.8 + rnd.random() * 0.5), up, rnd.choice(mats), rnd.choice(roofs), rnd.choice([0, 0, 1, 1, 1, 2, 3, 4, 4, 4]), rnd)
            x += w + 0.6 + rnd.random() * w0 * 0.35
        y += w0 * 1.35
    bpy.ops.mesh.primitive_plane_add(size=2000, location=(0, 0, level))
    _add(bpy.context.object, mat(0x15182a, 0.4))


def moon(direction, size_deg, strength=3.0, dist=900.0, color=0xfdf3d8):
    """A full moon with its seas and craters. `direction` is from the camera's spot."""
    d = Vector(direction).normalized()
    r = math.tan(math.radians(size_deg / 2)) * dist
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=r, location=d * dist)
    o = bpy.context.object
    for p in o.data.polygons:
        p.use_smooth = True
    m = bpy.data.materials.new('moon')
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    N, L = t.nodes.new, t.links.new
    co = N('ShaderNodeTexCoord')
    a = N('ShaderNodeTexNoise')
    a.inputs['Scale'].default_value = 1.7 / r
    a.inputs['Detail'].default_value = 7
    a.inputs['Roughness'].default_value = 0.62
    L(co.outputs['Object'], a.inputs['Vector'])
    ramp = N('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.4
    ramp.color_ramp.elements[0].color = rgb(0x9c9a9e)
    ramp.color_ramp.elements[1].position = 0.56
    ramp.color_ramp.elements[1].color = rgb(color)
    L(a.outputs[0], ramp.inputs[0])
    vo = N('ShaderNodeTexVoronoi')
    vo.inputs['Scale'].default_value = 6 / r
    L(co.outputs['Object'], vo.inputs['Vector'])
    r2 = N('ShaderNodeValToRGB')
    r2.color_ramp.elements[0].position = 0.06
    r2.color_ramp.elements[0].color = (0.75, 0.75, 0.78, 1)
    r2.color_ramp.elements[1].position = 0.13
    r2.color_ramp.elements[1].color = (1, 1, 1, 1)
    L(vo.outputs['Distance'], r2.inputs[0])
    mx = N('ShaderNodeMixRGB')
    mx.blend_type = 'MULTIPLY'
    mx.inputs[0].default_value = 0.8
    L(ramp.outputs[0], mx.inputs[1]); L(r2.outputs[0], mx.inputs[2])
    e = N('ShaderNodeEmission')
    e.inputs[1].default_value = strength
    L(mx.outputs[0], e.inputs[0])
    out = N('ShaderNodeOutputMaterial')
    L(e.outputs[0], out.inputs[0])
    o.data.materials.append(m)
    for v in ('visible_diffuse', 'visible_glossy', 'visible_shadow'):
        setattr(o, v, False)
    return o


def sky(low=0x3b4a86, high=0x070a22, moon_dir=None, halo=0.5):
    """The night sky as the world: a gradient, clouds lit by the moon, and stars."""
    w = bpy.context.scene.world
    t = w.node_tree
    N, L = t.nodes.new, t.links.new
    bg = next(n for n in t.nodes if n.type == 'BACKGROUND')
    co = N('ShaderNodeTexCoord')
    sp = N('ShaderNodeSeparateXYZ')
    L(co.outputs['Generated'], sp.inputs[0])
    g = N('ShaderNodeValToRGB')
    g.color_ramp.elements[0].position = 0.0
    g.color_ramp.elements[0].color = rgb(low)
    g.color_ramp.elements[1].position = 0.42
    g.color_ramp.elements[1].color = rgb(high)
    L(sp.outputs[2], g.inputs[0])
    last = g.outputs[0]
    # Stars.
    st = N('ShaderNodeTexVoronoi')
    st.inputs['Scale'].default_value = 130
    L(co.outputs['Generated'], st.inputs['Vector'])
    sr = N('ShaderNodeValToRGB')
    sr.color_ramp.elements[0].position = 0.0
    sr.color_ramp.elements[0].color = (0.9, 0.95, 1.2, 1)
    sr.color_ramp.elements[1].position = 0.05
    sr.color_ramp.elements[1].color = (0, 0, 0, 1)
    L(st.outputs['Distance'], sr.inputs[0])
    add = N('ShaderNodeMixRGB'); add.blend_type = 'ADD'; add.inputs[0].default_value = 0.6
    L(last, add.inputs[1]); L(sr.outputs[0], add.inputs[2])
    # Clouds, flattened toward the horizon, brighter near the moon.
    mp = N('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (1.6, 1.6, 5.5)
    L(co.outputs['Generated'], mp.inputs[0])
    nz = N('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 2.1
    nz.inputs['Detail'].default_value = 9
    nz.inputs['Roughness'].default_value = 0.58
    nz.inputs['Distortion'].default_value = 0.35
    L(mp.outputs[0], nz.inputs['Vector'])
    cr = N('ShaderNodeValToRGB')
    cr.color_ramp.elements[0].position = 0.47
    cr.color_ramp.elements[0].color = (0, 0, 0, 1)
    cr.color_ramp.elements[1].position = 0.72
    cr.color_ramp.elements[1].color = (0.85, 0.85, 0.85, 1)
    L(nz.outputs[0], cr.inputs[0])
    cc = N('ShaderNodeMixRGB')
    cc.inputs[1].default_value = rgb(0x2c3768)
    cc.inputs[2].default_value = rgb(0xa9b6e6)
    if moon_dir:
        d = Vector(moon_dir).normalized()
        dot = N('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
        L(co.outputs['Generated'], dot.inputs[0]); dot.inputs[1].default_value = d
        near = N('ShaderNodeMapRange')
        near.inputs[1].default_value = 0.86; near.inputs[2].default_value = 1.0
        L(dot.outputs['Value'], near.inputs[0])
        pw = N('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 2.0
        L(near.outputs[0], pw.inputs[0])
        L(pw.outputs[0], cc.inputs[0])
        hl = N('ShaderNodeMixRGB'); hl.blend_type = 'ADD'
        ml = N('ShaderNodeMath'); ml.operation = 'MULTIPLY'; ml.inputs[1].default_value = halo
        L(pw.outputs[0], ml.inputs[0]); L(ml.outputs[0], hl.inputs[0])
        L(add.outputs[0], hl.inputs[1]); hl.inputs[2].default_value = rgb(0x8ea2e8)
        base = hl.outputs[0]
    else:
        cc.inputs[0].default_value = 0.1
        base = add.outputs[0]
    mx = N('ShaderNodeMixRGB')
    L(cr.outputs[0], mx.inputs[0]); L(base, mx.inputs[1]); L(cc.outputs[0], mx.inputs[2])
    L(mx.outputs[0], bg.inputs[0])


def mist(size, at, density, color=0x8ea0e0):
    """Haze in the air: distance turns blue and lamps get their glow."""
    o = box(at, size, None)
    m = bpy.data.materials.new('mist')
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    v = t.nodes.new('ShaderNodeVolumePrincipled')
    v.inputs['Color'].default_value = rgb(color)
    v.inputs['Density'].default_value = density
    out = t.nodes.new('ShaderNodeOutputMaterial')
    t.links.new(v.outputs[0], out.inputs['Volume'])
    o.data.materials.append(m)
    return o


# Cameras and rendering


def camera(at, to, fov, focus=None, fstop=2.0):
    """`fov` is the vertical angle in degrees, as three.js has it."""
    d = bpy.data.cameras.new('c')
    d.sensor_fit = 'VERTICAL'
    d.angle = math.radians(fov)
    d.clip_end = 3000
    if focus:
        d.dof.use_dof = True
        d.dof.focus_distance = focus
        d.dof.aperture_fstop = fstop
    o = bpy.data.objects.new('c', d)
    o.location = at
    o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.collection.objects.link(o)
    bpy.context.scene.camera = o
    o['at'], o['to'], o['fov'] = list(at), list(to), fov
    return o


def render(name, w, h, samples=96, exposure=0.0, look='AgX - Medium High Contrast', scale=100, alpha=False, quality=82):
    """Renders the scene to art/plates/<name>.webp and notes its camera, for the game to match."""
    s = bpy.context.scene
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.resolution_percentage = scale
    s.cycles.samples = samples if scale == 100 else max(16, samples // 5)
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = 0.03
    s.view_settings.exposure = exposure
    s.view_settings.look = look
    s.render.film_transparent = alpha
    s.render.image_settings.file_format = 'WEBP'
    s.render.image_settings.color_mode = 'RGBA' if alpha else 'RGB'
    s.render.image_settings.quality = quality
    out = OUT if scale == 100 else os.environ.get('PREVIEW', '/tmp/plates')
    os.makedirs(out, exist_ok=True)
    s.render.filepath = os.path.join(out, name + '.webp')
    bpy.ops.render.render(write_still=True)
    c = s.camera
    if scale == 100 and c.get('fov'):
        f = os.path.join(OUT, 'cameras.json')
        book = json.load(open(f)) if os.path.exists(f) else {}
        flip = lambda p: [round(p[0], 3), round(p[2], 3), round(-p[1], 3)]  # y up, looking along -z
        book[name] = {'w': w, 'h': h, 'at': flip(c['at']), 'to': flip(c['to']), 'fov': c['fov']}
        json.dump(dict(sorted(book.items())), open(f, 'w'), indent=1)
        open(f, 'a').write('\n')
