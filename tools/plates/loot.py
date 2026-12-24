"""The loot pictures: every piece in art/LOOT_LIST.md, modeled from simple shapes and rendered alone on a
clear background to art/models/loot_<name>.webp, for tools/prep-art.mjs. The words in a name pick the model.

    python tools/plates/loot.py [--preview] [name ...]     # no names: everything

Things stand on z = 0, about two units across, and face the camera (-y)."""
import math
import os
import random
import re
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
from kit import ball, box, camera, cyl, glass, glow, light, mat, mesh, ring

HALF = math.pi / 2


# --- Stuff ------------------------------------------------------------------------------------------------
def metal(color, rough=0.24):
    return mat(color, rough, 1.0, bump=0.02, scale=30, vary=0.12)


def gold():
    return metal(0xE3A83A)


def silver():
    return metal(0xC9CEDA, 0.2)


def brass():
    return metal(0xB98A3A, 0.3)


def ivory():
    return mat(0xE4D8BC, 0.45, vary=0.15)


def paper(color=0xE3D3AC):
    return mat(color, 0.9, vary=0.2, scale=5)


def wood(color=0x4A2814):
    return mat(color, 0.4, bump=0.1, scale=7, stretch=(1, 7, 7), vary=0.4)


def leather(color=0x5A2A1C):
    return mat(color, 0.5, bump=0.12, scale=60, vary=0.3)


def velvet(color=0x4A1530):
    return mat(color, 0.95, bump=0.05, scale=80, vary=0.2)


def gemstone(color, ior=1.8):
    """Cut stone: clear, colored, and bright inside."""
    m, b = kit._bsdf('gem')
    b.inputs['Base Color'].default_value = kit.rgb(color)
    b.inputs['Roughness'].default_value = 0.03
    b.inputs['IOR'].default_value = ior
    b.inputs['Transmission Weight'].default_value = 0.72
    b.inputs['Emission Color'].default_value = kit.rgb(color)
    b.inputs['Emission Strength'].default_value = 0.16
    return m


def pearl(color=0xF2E9E0):
    m, b = kit._bsdf('pearl')
    b.inputs['Base Color'].default_value = kit.rgb(color)
    b.inputs['Roughness'].default_value = 0.18
    b.inputs['Coat Weight'].default_value = 0.8
    b.inputs['Sheen Weight'].default_value = 0.4
    b.inputs['Sheen Tint'].default_value = (1, 0.7, 0.85, 1)
    return m


GEMS = [
    ('sapphire|blue', 0x2A5FE8),
    ('emerald|jade', 0x1FA858),
    ('ruby|royal_flush', 0xD8203A),
    ('siam|topaz|amber', 0xF0A020),
    ('opal', 0xA8D4F0),
    ('quartz', 0xF0A0BE),
    ('coral', 0xF07058),
    ('diamond|narwhal|comet', 0xDDEEFF),
]


def stone(name):
    return gemstone(next((c for r, c in GEMS if re.search(r, name)), 0xDDEEFF))


def stuff(name):
    """What a thing is made of, by its name."""
    if re.search('jade', name):
        return mat(0x3F9A6A, 0.22, vary=0.3, scale=4)
    if re.search('rose_quartz|opal|sapphire|ruby|emerald', name):
        return stone(name)
    if re.search('faience', name):
        return mat(0x2FA5AE, 0.2, vary=0.3, scale=5)
    if re.search('ice', name):
        return gemstone(0xCFEBFA, 1.3)
    if re.search('ivory|netsuke', name):
        return ivory()
    if re.search('platinum|silver|herring|pewter', name):
        return silver()
    if re.search('bronze', name):
        return metal(0x9A5E2C, 0.34)
    if re.search('brass|telescope|astrolabe', name):
        return brass()
    return gold()


# --- Shapes -----------------------------------------------------------------------------------------------
def lathe(profile, m, at=(0, 0, 0), n=72, rot=(0, 0, 0)):
    """A turned shape from (radius, height) points."""
    v = [(math.cos(i / n * math.tau) * r, math.sin(i / n * math.tau) * r, z) for r, z in profile for i in range(n)]
    f = [
        (j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i)
        for j in range(len(profile) - 1)
        for i in range(n)
    ]
    o = mesh(v, f, m, smooth=True)
    o.location, o.rotation_euler = at, rot
    e = o.modifiers.new('e', 'EDGE_SPLIT')
    e.split_angle = 0.6
    return o


def cut(outline, depth, m, at=(0, 0, 0), bevel=0.03, rot=(0, 0, 0)):
    """A flat shape cut from a sheet, given as (x, z) points; its face looks at the camera."""
    n = len(outline)
    v = [(x, y, z) for y in (-depth / 2, depth / 2) for x, z in outline]
    f = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))]
    f += [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]
    o = mesh(v, f, m)
    o.location, o.rotation_euler = at, rot
    b = o.modifiers.new('b', 'BEVEL')
    b.width, b.segments = bevel, 3
    return o


def tube(points, r, m, taper=None):
    """A bent rod through some points; `taper` is its radius at the far end, as a share of `r`."""
    d = bpy.data.curves.new('t', 'CURVE')
    d.dimensions = '3D'
    d.bevel_depth, d.bevel_resolution, d.use_fill_caps = r, 6, True
    s = d.splines.new('NURBS')
    s.points.add(len(points) - 1)
    for i, p in enumerate(points):
        s.points[i].co = (*p, 1)
        s.points[i].radius = 1 if taper is None else 1 + (taper - 1) * i / (len(points) - 1)
    s.use_endpoint_u, s.order_u, s.resolution_u = True, min(4, len(points)), 16
    o = bpy.data.objects.new('t', d)
    bpy.context.collection.objects.link(o)
    d.materials.append(m)
    # As a mesh: a curve's own bounds are too wide to frame a picture by.
    solid = bpy.data.objects.new('t', bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())))
    for p in solid.data.polygons:
        p.use_smooth = True
    bpy.data.objects.remove(o)
    bpy.context.collection.objects.link(solid)
    return solid


def blob(at, r, m, squash=(1, 1, 1), rot=(0, 0, 0)):
    o = ball(at, r, m, squash)
    o.rotation_euler = rot
    return o


def base(w=1.0, h=0.22, m=None):
    lathe([(0, 0), (w, 0), (w, h * 0.4), (w * 0.9, h * 0.55), (w * 0.9, h), (0, h)], m or wood(0x2A1710))
    return h


def cutstone(at, r, m, rot=(0, 0, 0)):
    """A brilliant: a flat top, a belt and a point."""
    n = 10
    rows = [(0, 0.42), (0.56, 0.42), (0.82, 0.24), (1, 0), (0.55, -0.45), (0.02, -0.92)]
    v, f = [], []
    for k, (q, z) in enumerate(rows):
        for i in range(n):
            a = (i + (k % 2) * 0.5) / n * math.tau
            v.append((math.cos(a) * q * r, math.sin(a) * q * r, z * r))
    for k in range(len(rows) - 1):
        for i in range(n):
            a, b, c, d = k * n + i, k * n + (i + 1) % n, (k + 1) * n + i, (k + 1) * n + (i + 1) % n
            f += [(a, c, b), (b, c, d)] if k % 2 else [(a, c, d), (a, d, b)]
    o = mesh(v, f, m)
    o.location, o.rotation_euler = at, rot
    return o


def rough(at, r, m, seed=1, sides=3, flat=True):
    """A lump of rock."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sides, radius=r, location=at)
    o = bpy.context.object
    rnd = random.Random(seed)
    dirs = [Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1))).normalized() for _ in range(16)]
    for v in o.data.vertices:
        d = v.co.normalized()
        cutoff = min(1.0, *(0.86 / max(0.01, d.dot(q)) if d.dot(q) > 0.3 else 9 for q in dirs))
        v.co = d * r * cutoff * (1 + rnd.uniform(-0.02, 0.02))
        v.co.z *= 0.85
    kit._add(o, m)
    if not flat:
        for p in o.data.polygons:
            p.use_smooth = True
    return o


# --- Animals ----------------------------------------------------------------------------------------------
def cat(m, eye=None):
    h = base()
    lathe([(0, 0), (0.62, 0), (0.7, 0.2), (0.62, 0.6), (0.42, 1.0), (0.3, 1.2), (0, 1.25)], m, (0, 0.1, h))
    blob((0, -0.02, h + 1.5), 0.42, m, (1, 0.92, 0.88))
    blob((0, -0.36, h + 1.4), 0.17, m, (1.1, 0.8, 0.75))
    for s in (-1, 1):
        cyl((s * 0.25, 0, h + 1.74), 0.17, 0.36, m, r2=0.01, rot=(0, s * 0.2, 0))
        blob((s * 0.2, -0.42, h + 0.1), 0.17, m, (1, 1.4, 0.7))
        tube([(s * 0.22, -0.2, h + 0.95), (s * 0.24, -0.42, h + 0.5), (s * 0.2, -0.42, h + 0.05)], 0.12, m)
        if eye:
            blob((s * 0.16, -0.37, h + 1.55), 0.055, eye)
    tube([(0.45, 0.4, h + 0.12), (0.95, 0.1, h + 0.1), (0.75, -0.5, h + 0.1), (0.35, -0.6, h + 0.12)], 0.1, m, 0.6)


def mouse(m, key=False):
    h = base()
    blob((0.15, 0, h + 0.48), 0.62, m, (1.15, 0.8, 0.82))
    cyl((-0.92, 0, h + 0.12), 0.38, 0.75, m, r2=0.06, rot=(0, -HALF - 0.12, 0))
    blob((-0.5, 0, h + 0.5), 0.4, m, (1, 0.9, 0.95))
    blob((-1.02, 0, h + 0.43), 0.07, mat(0x1A1418, 0.2))
    for s in (-1, 1):
        cyl((-0.42, s * 0.3, h + 0.72), 0.27, 0.07, m, rot=(HALF, 0, 0.5 * s), bevel=0.03)
        blob((-0.72, s * 0.22, h + 0.6), 0.05, mat(0x120E14, 0.1))
        blob((0.1, s * 0.4, h + 0.08), 0.12, m, (1.8, 1, 0.7))
    tube([(0.75, 0, h + 0.3), (1.1, 0.1, h + 0.12), (1.05, -0.5, h + 0.1), (0.5, -0.75, h + 0.08)], 0.06, m, 0.4)
    if key:
        cyl((0.35, 0, h + 0.95), 0.05, 0.35, brass())
        for s in (-1, 1):
            ring((0.35 + s * 0.17, 0, h + 1.4), 0.15, 0.05, brass(), (HALF, 0, 0))


def fish(m, stand=True, eye=0x120E14):
    h = base(0.8) if stand else 0
    if stand:
        cyl((0, 0, h), 0.06, 0.3, m)
    z = h + 0.72
    blob((-0.1, 0, z), 0.62, m, (1.35, 0.42, 0.78))
    fin = lambda o: cut(o, 0.08, m, (0, 0, z), 0.02)
    fin([(0.62, 0), (1.15, 0.5), (1.05, 0), (1.15, -0.5)])
    fin([(-0.4, 0.38), (0.05, 0.78), (0.4, 0.62), (0.4, 0.28)])
    fin([(-0.1, -0.4), (0.1, -0.68), (0.3, -0.6), (0.3, -0.3)])
    for s in (-1, 1):
        ring((-0.6, s * 0.2, z + 0.12), 0.1, 0.025, m, (HALF, 0, 0))
        blob((-0.6, s * 0.2, z + 0.12), 0.07, mat(eye, 0.1))
        for k in range(3):
            tube([(-0.3 + k * 0.28, s * 0.265, z + 0.26), (-0.18 + k * 0.28, s * 0.29, z), (-0.3 + k * 0.28, s * 0.265, z - 0.26)], 0.018, m)


def hippo(m):
    h = base()
    blob((0.2, 0, h + 0.62), 0.65, m, (1.25, 0.85, 0.8))
    blob((-0.75, 0, h + 0.72), 0.36, m, (1.1, 0.95, 0.9))
    blob((-1.05, 0, h + 0.6), 0.3, m, (0.8, 1.15, 0.8))
    for s in (-1, 1):
        blob((-0.6, s * 0.24, h + 1.05), 0.09, m)
        blob((-0.92, s * 0.2, h + 0.95), 0.05, mat(0x10202A, 0.2))
        for x in (-0.3, 0.7):
            cyl((x, s * 0.32, h), 0.2, 0.4, m)
    for x in (0, 0.45):
        ring((x, -0.52, h + 0.7), 0.13, 0.025, mat(0x123A48, 0.4), (HALF, 0, 0))


def swan(m):
    h = base()
    blob((0.15, 0, h + 0.45), 0.6, m, (1.25, 0.8, 0.7))
    tube([(-0.45, 0, h + 0.5), (-0.95, 0, h + 0.9), (-0.45, 0, h + 1.35), (-0.55, 0, h + 1.85), (-0.95, 0, h + 1.6)], 0.13, m, 0.75)
    blob((-0.86, 0, h + 1.68), 0.17, m, (1.3, 0.9, 0.9))
    cyl((-1.12, 0, h + 1.48), 0.07, 0.28, gold(), r2=0.01, rot=(0, -2.1, 0))
    for s in (-1, 1):
        cut([(-0.35, 0), (0.1, 0.45), (1.1, 0.7), (0.75, 0.2), (0.5, -0.1)], 0.1, m, (0, s * 0.42, h + 0.55), 0.04, (s * -0.25, 0, 0))


def whale(m):
    h = base()
    blob((-0.1, 0, h + 0.55), 0.7, m, (1.4, 0.75, 0.7))
    tube([(0.6, 0, h + 0.55), (1.05, 0, h + 0.7), (1.2, 0, h + 1.05)], 0.2, m, 0.5)
    cut([(-0.45, 0.3), (0, 0), (0.45, 0.3), (0.2, -0.08), (-0.2, -0.08)], 0.1, m, (1.2, 0, h + 1.1), 0.03, (0, 0, 0.9))


def marten():
    fur, h = mat(0x5A351C, 0.95, bump=0.5, scale=70, vary=0.4), base(1.1)
    blob((0.2, 0, h + 0.45), 0.42, fur, (1.6, 0.8, 0.8))
    tube([(-0.35, 0, h + 0.5), (-0.65, 0, h + 0.85), (-0.7, 0, h + 1.15)], 0.24, fur, 0.8)
    blob((-0.78, 0, h + 1.25), 0.26, fur, (1.3, 0.95, 0.85))
    blob((-0.6, -0.05, h + 0.78), 0.2, mat(0xD9B070, 0.95), (0.9, 1, 1.4))
    tube([(0.8, 0, h + 0.5), (1.25, 0, h + 0.75), (1.2, 0, h + 1.2)], 0.2, fur, 0.6)
    for s in (-1, 1):
        blob((-0.68, s * 0.17, h + 1.45), 0.1, fur, (0.6, 1, 1))
        blob((-0.95, s * 0.15, h + 1.32), 0.04, mat(0x080808, 0.1))
        for x in (-0.25, 0.6):
            cyl((x, s * 0.2, h), 0.11, 0.35, fur)


def scarab(m):
    blob((0, 0, 0.32), 0.75, m, (0.95, 1.1, 0.5))
    blob((0, -0.85, 0.28), 0.36, m, (1.2, 0.8, 0.6))
    tube([(0, -0.55, 0.62), (0, 0.1, 0.68), (0, 0.8, 0.4)], 0.02, brass())
    ring((0, -1.25, 0.3), 0.2, 0.05, gold())
    for s in (-1, 1):
        for y, q in ((-0.6, -0.4), (0, 0), (0.5, 0.45)):
            tube([(s * 0.5, y, 0.25), (s * 0.95, y + q * 0.5, 0.35), (s * 1.05, y + q, 0.05)], 0.055, gold())


# --- Coins, stones and jewels -----------------------------------------------------------------------------
def coin(at, m, r=0.8, rot=(0, 0, 0), face='cat'):
    """A struck coin lying down, unless turned."""
    root = bpy.data.objects.new('coin', None)
    bpy.context.collection.objects.link(root)
    parts = [lathe([(0, 0.05), (0.86, 0.05), (0.88, 0.1), (0.99, 0.1), (1, 0.07), (1, -0.07), (0.99, -0.1), (0, -0.1)], m)]
    if face == 'cat':
        pts = [(-0.42, 0.5), (-0.2, 0.32), (0.2, 0.32), (0.42, 0.5), (0.46, 0), (0.28, -0.36), (0, -0.48), (-0.28, -0.36), (-0.46, 0)]
        parts.append(cut(pts, 0.1, m, (0, 0, 0.05), 0.03, (-HALF, 0, 0)))
    elif face:
        parts.append(cut([(math.sin(i * math.pi / 5) * (0.5 if i % 2 == 0 else 0.22), math.cos(i * math.pi / 5) * (0.5 if i % 2 == 0 else 0.22)) for i in range(10)], 0.1, m, (0, 0, 0.05), 0.02, (-HALF, 0, 0)))
    for p in parts:
        p.parent = root
    root.scale = (r, r, r)
    root.location, root.rotation_euler = at, rot


def coins(name):
    m = metal(0x9A5E2C, 0.4) if re.search('penny', name) else stuff(name)
    if re.search('bag', name):
        lathe([(0, 0), (0.75, 0.02), (0.92, 0.35), (0.8, 0.8), (0.42, 1.15), (0.36, 1.25), (0.62, 1.55), (0.5, 1.5), (0.3, 1.25)], mat(0x7A5A34, 0.95, bump=0.4, scale=40))
        ring((0, 0, 1.22), 0.37, 0.05, mat(0xB08A4A, 0.9))
        for i in range(7):
            a = i * 0.7 - 2.6
            coin((math.cos(a) * 1.15, math.sin(a) * 0.95 - 0.1, 0.05 + 0.04 * (i % 3)), m, 0.3, (0.1 * (i % 3), 0.12 * (i % 2), i))
        return
    if re.search('double|set|planchets|barnacled', name):
        blank = None if 'planchets' in name else 'cat'
        for i in range(6):
            coin((0.1 * math.sin(i * 2.4), 0.06 * math.cos(i * 1.7), 0.07 + i * 0.145), m, 0.68, (0, 0, i * 1.1), blank)
        coin((-0.85, -0.55, 0.45), m, 0.66, (1.0, 0, -0.45), blank)
        return
    if 'penny' in name or 'eight' in name:
        coin((0, 0.1, 0.9), m, 1, (1.2, 0, -0.35), 'star' if 'eight' in name else 'cat')
    else:
        coin((0, 0.1, 0.9), m, 1, (1.2, 0.08 if 'bent' in name else 0, -0.35))
    base(0.75, 0.12)


def gems(name):
    if re.search('undeclared|emeralds', name):
        box((0, 0, 0), (2.1, 1.4, 0.2), velvet(0x1A1A2C), 0.08)
        for i, (x, y, r) in enumerate([(-0.6, -0.2, 0.34), (0.05, 0.25, 0.38), (0.6, -0.15, 0.36), (-0.1, -0.4, 0.26), (-0.6, 0.4, 0.24)]):
            cutstone((x, y, 0.45), r, stone(name), (2.2, i, i * 1.3))
        return
    if re.search('uncut', name):
        rough((0, 0, 0.7), 0.85, stone('emerald'), 4, 2)
        rough((0.55, -0.35, 0.35), 0.45, mat(0x3A3A3E, 0.95, bump=0.6), 7, 2)
        return
    h = base(0.62, 0.25, brass())
    for i in range(4):
        a = i * HALF + 0.6
        tube([(math.cos(a) * 0.2, math.sin(a) * 0.2, h), (math.cos(a) * 0.62, math.sin(a) * 0.62, h + 0.45), (math.cos(a) * 0.55, math.sin(a) * 0.55, h + 0.85)], 0.05, brass())
    cutstone((0, 0, h + 0.95), 0.92, stone(name), (0.18, 0, 0.2))


def rocks(name):
    if 'geode' in name:
        rough((0, 0.25, 0.8), 1.0, mat(0x5A5048, 0.95, bump=0.6), 3)
        lathe([(0, 0), (0.72, 0.0), (0.66, 0.06)], mat(0xD8C8E8, 0.4), (0, -0.52, 0.85), rot=(HALF, 0, 0))
        rnd = random.Random(2)
        for _ in range(60):
            a, q = rnd.random() * 6.28, 0.6 * math.sqrt(rnd.random())
            cyl((math.cos(a) * q, -0.62, 0.78 + math.sin(a) * q), 0.09, 0.32, gemstone(0x8A4ACB, 1.5), r2=0.01, n=6, rot=(HALF + rnd.uniform(-0.5, 0.5), 0, rnd.uniform(-0.5, 0.5)))
        return
    if 'amber' in name:
        blob((0, 0, 0.75), 0.85, gemstone(0xE8941A, 1.5), (1, 0.6, 0.85))
        dark = mat(0x20120A, 0.6)
        blob((0, -0.25, 0.75), 0.2 if 'trilobite' in name else 0.13, dark, (1, 0.4, 1.4))
        for i in range(5):
            for s in (-1, 1):
                tube([(0, -0.28, 0.6 + i * 0.08), (s * 0.3, -0.3, 0.55 + i * 0.09)], 0.022, dark)
        return
    if 'gold' in name:
        rough((0, 0, 0.62), 0.8, metal(0xD49A2C, 0.32), 5, 4, False)
        rough((0.7, -0.4, 0.28), 0.35, metal(0xD49A2C, 0.32), 9, 4, False)
        return
    m = mat(0x26242E, 0.42, 0.55, bump=0.7, scale=6, vary=0.5)
    rough((0, 0, 0.7), 0.88, m, 11, 5, False)
    if 'midnight' in name or 'fragment' in name:
        for i, (x, z) in enumerate([(-0.3, 0.9), (0.2, 0.55), (0.35, 1.0), (-0.1, 0.35)]):
            blob((x, -0.68, z), 0.05 + 0.02 * (i % 2), glow(0x7FB0FF, 6))


def setting(at, m, s, rot=0.0):
    blob(at, 0.2, m, (1, 0.7, 1))
    return ring(at, 0.2, 0.04, gold(), (HALF, 0, rot))


def crown(name):
    m, j = (metal(0xE07A62, 0.3) if 'coral' in name else silver() if 'narwhal' in name else gold()), stone(name if re.search('narwhal|coral', name) else 'ruby')
    if 'tiara' in name:
        for i in range(13):
            a = math.pi * (1.08 + i / 12 * 0.84)
            x, y = math.cos(a), math.sin(a) * 0.9 + 0.3
            t = 1 - abs(i - 6) / 6
            tall = 0.25 + 0.75 * t**1.5
            tube([(x, y, 0.1), (x * 0.98, y, 0.1 + tall * 0.6), (x * 0.95, y + 0.05, 0.1 + tall)], 0.05, m, 0.4)
            blob((x * 0.95, y + 0.05, 0.14 + tall), 0.075, pearl())
            if i % 2 == 0:
                cutstone((x * 1.02, y - 0.05, 0.28), 0.1 + 0.08 * t, j, (HALF, 0, a + HALF))
        tube([(math.cos(math.pi * (1 + i / 16)), math.sin(math.pi * (1 + i / 16)) * 0.9 + 0.3, 0.1) for i in range(17)], 0.07, m)
        return
    lathe([(0.86, 0), (0.92, 0.02), (0.92, 0.32), (0.86, 0.34), (0.82, 0.3), (0.82, 0.02), (0.86, 0)], m)
    lathe([(0, 0.62), (0.4, 0.66), (0.75, 0.5), (0.8, 0.15)], velvet(0x5A1028))
    for i in range(8):
        a = i / 8 * math.tau + 0.2
        x, y = math.cos(a), math.sin(a)
        cut([(-0.26, 0), (0.26, 0), (0.12, 0.35), (0, 0.72), (-0.12, 0.35)], 0.07, m, (x * 0.88, y * 0.88, 0.3), 0.02, (0, 0, a + HALF))
        blob((x * 0.88, y * 0.88, 1.06), 0.1, pearl())
        blob((x * 0.94, y * 0.94, 0.17), 0.095, j if i % 2 else stone('sapphire'), (1, 1, 1))


def pearls(name):
    c = pearl(0x2A2A3C if 'black' in name else 0xF2E9E0)
    if 'cufflinks' in name:
        for s in (-1, 1):
            at = (s * 0.55, 0, 0.62)
            cyl((s * 0.55, 0.1, 0.42), 0.4, 0.16, gold(), rot=(HALF, 0, 0), bevel=0.05)
            cutstone((at[0], -0.12, 0.5), 0.34, stone('diamond'), (HALF, 0, 0)) if 'diamond' in name else blob((at[0], -0.15, 0.5), 0.32, c)
            cyl((s * 0.55, 0.35, 0.44), 0.06, 0.5, gold(), rot=(HALF, 0, 0))
        box((0, 0.1, 0), (2.4, 1.2, 0.12), velvet(0x141226), 0.05)
        return
    if re.search('captain|moonlit|black_pearl_of', name):
        sh = mat(0xCDB4BE, 0.35, vary=0.3)
        for up in (0, 1):
            fan = [(0, 0)] + [(math.sin(a) * (1.05 + 0.06 * math.cos(a * 14)), math.cos(a) * 1.05) for a in [(-1.35 + 2.7 * i / 40) for i in range(41)]]
            cut(fan, 0.14, sh, (0, 0.5, 0.18), 0.05, (-0.35, 0, 0)) if up else blob((0, -0.1, 0.18), 1.0, sh, (1, 0.8, 0.2))
        blob((0, -0.25, 0.72), 0.5, c)
        return
    # A string of them, laid in its case.
    box((0, 0, 0), (2.2, 1.9, 0.22), velvet(0x1A1430), 0.08)
    for i in range(26):
        a = i / 26 * math.tau
        blob((math.cos(a) * 0.8, math.sin(a) * 0.62, 0.34), 0.105, c)
    cutstone((0, -0.8, 0.38), 0.17, stone('sapphire'), (0, 0, 0)) if 'collar' in name else blob((0, -0.72, 0.38), 0.17, c)


def brooch(name):
    m = silver() if 'silver' in name else gold()
    if 'sardine' in name:
        return fish(m)
    lathe([(0, 0.1), (0.62, 0.1), (0.66, 0.16), (0.72, 0.16), (0.76, 0.05), (0, 0)], mat(0xB5563F, 0.35), (0, 0, 0.95), rot=(HALF, 0, 0)).scale = (0.85, 1.1, 1)
    for i in range(22):
        a = i / 22 * math.tau
        blob((math.cos(a) * 0.66, -0.05, 0.95 + math.sin(a) * 0.86), 0.085, pearl())
    cut([(-0.3, 0.42), (-0.16, 0.22), (0.02, 0.24), (0.14, 0.44), (0.2, 0.1), (0.34, -0.04), (0.18, -0.16), (0.12, -0.5), (-0.3, -0.5), (-0.34, 0)], 0.12, ivory(), (0, -0.14, 0.98), 0.04)
    base(0.5, 0.12)


def bell(name):
    m = stuff(name)
    lathe([(0, 1.5), (0.2, 1.5), (0.42, 1.38), (0.52, 1.0), (0.62, 0.55), (0.9, 0.18), (0.94, 0.08), (0.86, 0.06), (0.55, 0.5), (0, 0.6)], m)
    ring((0, 0, 1.64), 0.17, 0.055, gold(), (HALF, 0, 0))
    ring((0, 0, 0.36), 0.77, 0.035, gold())
    blob((0, -0.1, 0.08), 0.17, gold())
    if not re.search('ship', name):
        for s in (-1, 1):
            cut([(0, 0), (s * 0.7, 0.32), (s * 0.62, -0.28)][:: s], 0.12, velvet(0x20307A if 'sapphire' in name else 0x7A1428), (0, -0.2, 1.6), 0.05)


def feather():
    m = metal(0xE0A93A, 0.35)
    tube([(-0.7, 0, 0), (-0.25, 0, 0.8), (0.55, 0, 1.9)], 0.05, m, 0.3)
    for i in range(24):
        k = i / 23
        x, z = -0.42 + k * 1.0, 0.45 + k * 1.5
        w = 0.42 * math.sin(math.pi * (0.12 + k * 0.85))
        for s in (-1, 1):
            tube([(x, 0, z), (x + s * w * 0.75, -0.04, z + 0.12 + 0.1 * s), (x + s * w, 0, z + 0.4)], 0.035, m, 0.3)


def chain():
    for i in range(20):
        a = math.pi * (1 + i / 19)
        ring((math.cos(a) * 0.95, 0, 1.75 + math.sin(a) * 1.15), 0.12, 0.04, gold(), (HALF if i % 2 else 0, a, 0.3))
    coin((0, -0.1, 0.4), gold(), 0.46, (HALF, 0, 0), 'star')


def ingot(name):
    m = gold()
    if 'mouse' in name:
        return mouse(m)
    for x, y, z in ((0, 0.42, 0), (0, -0.42, 0), (0.05, 0, 0.42)):
        v = [(sx * (1.0 - 0.12 * t), sy * (0.38 - 0.1 * t), t * 0.4) for t in (0, 1) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        o = mesh(v, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m)
        o.location = (x, y, z)
        b = o.modifiers.new('b', 'BEVEL')
        b.width, b.segments = 0.04, 3


# --- Paper, books and boxes -------------------------------------------------------------------------------
def scroll(name):
    p = paper(0xE6D2A0)
    lathe([(0, -1), (0.26, -1), (0.26, 1), (0, 1)], p, (0, 0, 0.3), rot=(0, HALF, 0.35))
    lathe([(0, -0.85), (0.2, -0.85), (0.2, 0.85), (0, 0.85)], p, (0.2, -0.5, 0.22), rot=(0, HALF, 0.2))
    band = velvet(0x8A1A24)
    lathe([(0.275, -0.12), (0.285, 0), (0.275, 0.12)], band, (0, 0, 0.3), rot=(0, HALF, 0.35))
    cyl((0, -0.27, 0.22), 0.2, 0.08, mat(0xA01822, 0.35), rot=(HALF, 0, 0.3), bevel=0.03)


def sheets(name):
    if 'calling_card' in name:
        dark = mat(0x101018, 0.5) if 'nightclaw' in name else paper(0xF4EEDF)
        box((0, 0, 0.62), (1.7, 0.05, 1.05), dark, 0.02, 0.25, (-0.3, 0))
        for i in range(3):
            tube([(-0.25 + i * 0.22, -0.3 - i * 0.05, 1.35), (-0.3 + i * 0.22, -0.25, 1.1), (-0.32 + i * 0.22, -0.16, 0.9)], 0.035, glow(0x5AD0E0, 1.5) if 'nightclaw' in name else mat(0x1A1420, 0.6), 0.4)
        base(0.7, 0.1)
        return
    money = re.search('dollar|bonds|ious|cash', name)
    p = paper(0xBFD0A8 if money else 0xE6D8B4)
    n = 1 if re.search('dollar|meow', name) else 9
    for i in range(n):
        box((0.03 * math.sin(i * 3), 0.03 * math.cos(i * 5), i * 0.055), (2, 1.25, 0.05), p, 0.008, 0.25 + 0.05 * math.sin(i * 7))
    top = n * 0.055
    ink = mat(0x3A5A3A if money else 0x4A3A2A, 0.8)
    if money:
        cyl((0, 0, top), 0.3, 0.012, ink, n=32)
        cyl((0, 0, top + 0.005), 0.24, 0.012, p, n=32)
        cut([(-0.14, 0.16), (0, 0.08), (0.14, 0.16), (0.14, -0.05), (0, -0.16), (-0.14, -0.05)], 0.02, ink, (0, 0, top + 0.015), 0.004, (-HALF, 0, 0.25))
    else:
        for i in range(6):
            box((-0.1, 0.4 - i * 0.14, top), (1.3 - 0.3 * (i % 3 == 2), 0.03, 0.006), ink, 0, 0.25)
    if not money or 'bonds' in name:
        cyl((0.6, -0.25, top), 0.2, 0.06, mat(0xA01822, 0.35), bevel=0.02)


def book(name):
    c = next((c for r, c in (('nightclaw', 0x1C1028), ('moby', 0x10263C), ('ledger', 0x14301C), ('logbook', 0x1C2844)) if r in name), 0x5E2318)
    lo = leather(c)
    box((0, 0, 0), (1.5, 2.0, 0.07), lo, 0.02, -0.35)
    box((0.02, 0, 0.07), (1.4, 1.9, 0.34), paper(0xE8DCC0), 0.01, -0.35)
    box((0, 0, 0.41), (1.5, 2.0, 0.07), lo, 0.02, -0.35)
    g = gold()
    cut([(-0.5, -0.75), (0.5, -0.75), (0.5, 0.75), (-0.5, 0.75)], 0.015, g, (0, 0, 0.48), 0.005, (-HALF, 0, -0.35))
    cut([(-0.46, -0.71), (0.46, -0.71), (0.46, 0.71), (-0.46, 0.71)], 0.02, lo, (0, 0, 0.483), 0.005, (-HALF, 0, -0.35))
    coin((0, 0, 0.5), g, 0.28, (0, 0, -0.35), 'star')


def chest(name):
    cash = re.search('cash|takings|donations', name)
    m = mat(0x35465A, 0.45, 0.4) if cash else silver() if 'snuff' in name else paper(0xB08A58) if 'untitled' in name else metal(0x7A828C, 0.35) if re.search('capsule|deposit', name) else wood(0x4A2A18)
    trim = silver() if cash else gold()
    if 'capsule' in name:
        cyl((-0.9, 0, 0.12), 0.45, 1.8, m, rot=(0, HALF, 0), bevel=0.08).location = (0, 0, 0.5)
        for x in (-0.7, 0.7):
            cyl((0, 0, 0), 0.49, 0.14, trim, rot=(0, HALF, 0), bevel=0.03).location = (x, 0, 0.5)
        return
    t = 0.4 if 'snuff' in name else 0.85
    box((0, 0, 0), (1.8, 1.15, t), m, 0.05, -0.3)
    box((0, 0, t), (1.86, 1.2, 0.16), m, 0.06, -0.3)
    if 'untitled' in name:
        return
    s, c = math.sin(-0.3), math.cos(-0.3)
    at = lambda x, y, z: (x * c - y * s, x * s + y * c, z)
    if 'donations' in name:
        box(at(0, 0, t + 0.15), (0.8, 0.09, 0.02), mat(0x050505, 0.9), 0, -0.3)
    if cash:
        tube([at(-0.35, 0.1, t + 0.15), at(-0.3, 0.1, t + 0.4), at(0.3, 0.1, t + 0.4), at(0.35, 0.1, t + 0.15)], 0.045, trim)
    cyl(at(0, -0.62, t * 0.55), 0.13, 0.07, trim, rot=(HALF, 0, -0.3), bevel=0.02)
    box(at(0, -0.65, t * 0.42), (0.04, 0.03, 0.12), mat(0x050505, 0.9), 0, -0.3)
    if 'pearls' in name:
        for i in range(12):
            blob(at(-0.7 + (i % 6) * 0.28, -0.05 + 0.3 * (i // 6), t + 0.25), 0.13, pearl())
    if 'stamps' in name:
        for i in range(3):
            box(at(-0.4 + i * 0.4, 0, t + 0.16 + 0.01 * i), (0.4, 0.5, 0.012), paper((0xC86A5A, 0x6A8AC8, 0x8AB07A)[i]), 0, 0.2 * i)
    if 'monocles' in name:
        for i in range(3):
            ring(at(-0.45 + i * 0.45, -0.1, t + 0.22), 0.2, 0.03, trim, (0.3, 0.2 * i, 0))


# --- Instruments and machines -----------------------------------------------------------------------------
def astrolabe(name):
    m, z = stuff(name), 1.1
    base(0.6, 0.14)
    cyl((0, 0.1, 0.1), 0.06, 0.3, m)
    ring((0, 0, z), 0.88, 0.09, m, (HALF, 0, 0))
    cyl((0, 0.06, z - 0.04), 0.84, 0.05, mat(0x1C2438, 0.35), rot=(HALF, 0, 0), n=96)
    ring((0, -0.03, z + 0.14), 0.5, 0.03, m, (HALF, 0, 0))
    ring((0, -0.03, z), 0.7, 0.02, m, (HALF, 0, 0))
    for i in range(24):
        a = i / 24 * math.tau
        box((math.cos(a) * 0.77, -0.02, z + math.sin(a) * 0.77 - 0.03), (0.02, 0.03, 0.06), m)
    cut([(-0.1, 0), (0, 0.75), (0.1, 0), (0, -0.75)], 0.04, m, (0, -0.08, z), 0.01, (0, 0.6, 0))
    blob((0, -0.1, z), 0.08, m)
    ring((0, 0, z + 1.05), 0.13, 0.04, m, (HALF, 0, 0))


def sextant(name):
    m = stuff(name)
    arc = [(math.sin(a) * 1.35, 1.6 - math.cos(a) * 1.35) for a in [(-0.6 + 1.2 * i / 20) for i in range(21)]]
    arc += [(math.sin(a) * 1.15, 1.6 - math.cos(a) * 1.15) for a in [(0.6 - 1.2 * i / 20) for i in range(21)]]
    cut(arc, 0.12, m, (0, 0, 0.1), 0.02)
    for a in (-0.55, 0.55):
        tube([(0, 0, 1.7), (math.sin(a) * 1.2, 0, 1.7 - math.cos(a) * 1.2)], 0.05, m)
    tube([(0, -0.12, 1.75), (0.2, -0.12, 0.35)], 0.05, brass())
    cyl((-0.65, -0.18, 1.0), 0.11, 0.8, brass(), r2=0.15, rot=(0, HALF, 0))
    box((0.02, -0.14, 1.62), (0.3, 0.12, 0.34), mat(0x9FC0D8, 0.05, 0.8), 0.02)


def telescope(name):
    m, z = brass(), 0.0
    for x, r, l in ((-0.75, 0.3, 0.75), (0, 0.24, 0.75), (0.7, 0.18, 0.6)):
        o = cyl((0, 0, 0), r, l, leather(0x3A1E14) if x < -0.5 else m, rot=(0, HALF - 0.32, 0.25))
        o.location = (x * 0.92, x * 0.24, 0.62 + x * 0.3)
        q = cyl((0, 0, 0), r * 1.12, 0.1, m, rot=(0, HALF - 0.32, 0.25), bevel=0.02)
        q.location = (x * 0.92 - l * 0.44, (x - l * 0.48) * 0.24, 0.62 + (x - l * 0.48) * 0.3)


def scales(name):
    m, h = brass(), base(0.7)
    cyl((0, 0, h), 0.06, 1.5, m)
    tube([(-0.95, 0, h + 1.35), (0, 0, h + 1.55), (0.95, 0, h + 1.35)], 0.05, m)
    for s in (-1, 1):
        for a in (0, 2.1, 4.2):
            tube([(s * 0.95, 0, h + 1.35), (s * 0.95 + math.cos(a) * 0.36, math.sin(a) * 0.36, h + 0.55)], 0.012, m)
        lathe([(0, 0), (0.25, 0.03), (0.4, 0.14), (0.38, 0.15), (0.24, 0.06), (0, 0.04)], m, (s * 0.95, 0, h + 0.42))
    blob((-0.95, 0, h + 0.55), 0.13, gold())


def watch(name):
    m, z = gold(), 0.95
    lathe([(0, 0.12), (0.7, 0.12), (0.82, 0.1), (0.88, 0), (0.8, -0.12), (0, -0.16)], m, (0, 0, z), rot=(HALF, 0, 0))
    lathe([(0, 0.14), (0.7, 0.14)], mat(0xF4EEDC, 0.4), (0, 0, z), rot=(HALF, 0, 0))
    ink = mat(0x14121A, 0.5)
    for i in range(12):
        a = i / 12 * math.tau
        box((math.sin(a) * 0.58, -0.16, z + math.cos(a) * 0.58 - 0.05), (0.04, 0.02, 0.1), ink, 0, 0, (0, a))
    tube([(0, -0.17, z), (-0.26, -0.17, z + 0.26)], 0.03, ink)
    tube([(0, -0.17, z), (0.12, -0.17, z + 0.5)], 0.022, ink)
    cyl((0, 0, z + 0.86), 0.09, 0.2, m)
    ring((0, 0, z + 1.18), 0.17, 0.04, m, (HALF, 0, 0))
    for i in range(12):
        ring((0.25 + i * 0.13 if i < 6 else 0.9, 0.15, z + 1.2 - (0 if i < 6 else (i - 5) * 0.19)), 0.09, 0.025, m, (HALF if i % 2 else 0.2, 0, 0.4))


def musicbox():
    m = wood(0x33182E)
    box((0, 0, 0), (1.9, 1.3, 0.6), m, 0.04, -0.3)
    box((0.2, 0.62, 0.55), (1.9, 0.12, 1.2), m, 0.04, -0.3, (0.25, 0))
    cyl((0, 0, 0.6), 0.36, 0.06, gold())
    lathe([(0, 0), (0.26, 0), (0.12, 0.32), (0.09, 0.4), (0.12, 0.55), (0, 0.6)], pearl(0x2C2C4C), (0, 0, 0.66))
    blob((0, 0, 1.36), 0.14, pearl(0x2C2C4C))
    for s in (-1, 1):
        cyl((s * 0.08, 0, 1.44), 0.05, 0.13, pearl(0x2C2C4C), r2=0.005)
        blob((s * 0.75, -0.45, 0.62), 0.09, gold())
    ring((0, 0, 0.3), 0.01, 0.005, gold())


def lens():
    m = brass()
    base(0.75, 0.2, m)
    ring((0, 0, 1.15), 0.92, 0.09, m, (HALF, 0, 0))
    for i in range(6):
        r = 0.86 - i * 0.14
        lathe([(r, 0), (r - 0.03, 0.1), (r - 0.14, 0.02), (max(0, r - 0.14), -0.05), (r, -0.05)], gemstone(0xD8F0E8, 1.5), (0, 0, 1.15), rot=(HALF, 0, 0))
    blob((0, 0.25, 1.15), 0.16, glow(0xFFE0A0, 5))


def cup(name):
    m, h = stuff(name), base(0.62)
    lathe([(0, 0), (0.42, 0), (0.2, 0.12), (0.12, 0.3), (0.2, 0.5), (0.55, 0.75), (0.68, 1.2), (0.7, 1.5), (0.66, 1.5), (0.6, 1.15), (0, 0.75)], m, (0, 0, h))
    for s in (-1, 1):
        tube([(s * 0.64, 0, h + 1.35), (s * 1.1, 0, h + 1.4), (s * 1.0, 0, h + 0.8), (s * 0.45, 0, h + 0.72)], 0.055, m)


def tankard():
    m = silver()
    lathe([(0, 0), (0.72, 0), (0.72, 0.12), (0.62, 0.2), (0.58, 1.3), (0.63, 1.36), (0.56, 1.38), (0.52, 0.25), (0, 0.2)], m)
    tube([(0.55, 0, 1.15), (1.1, 0, 1.15), (1.05, 0, 0.45), (0.6, 0, 0.35)], 0.08, m)
    lathe([(0, 1.5), (0.4, 1.46), (0.6, 1.38), (0, 1.38)], m)
    o = cut([(-0.45, 0), (-0.1, 0.2), (0.25, 0), (0.45, 0.16), (0.45, -0.16), (0.25, 0), (-0.1, -0.2)], 0.06, gold(), (-0.05, -0.64, 0.75), 0.02)
    o.rotation_euler = (0, 0, 0)


def tin(name):
    label = mat(0xB02A2A if 'soup' in name else 0xC8882A, 0.45)
    if 'sardine' in name:
        m = silver()
        box((0, 0, 0), (1.8, 1.15, 0.4), m, 0.16, -0.25)
        for i in range(4):
            blob((-0.55 + i * 0.36, 0.1 - i * 0.08, 0.42), 0.17, silver(), (0.9, 2.4, 0.5), (0, 0, -0.25))
        tube([(-0.9, 0.7, 0.45), (0, 0.55, 0.62), (0.9, 0.3, 0.45)], 0.12, m)
        return
    lathe([(0, 0), (0.62, 0), (0.66, 0.05), (0.62, 0.1), (0.62, 0.18)], silver())
    lathe([(0.62, 0.18), (0.62, 1.32)], label)
    lathe([(0.625, 0.62), (0.63, 0.63), (0.63, 1.3)], mat(0xEFE6D2, 0.5))
    lathe([(0.62, 1.32), (0.66, 1.42), (0.62, 1.46), (0.58, 1.4), (0, 1.4)], silver())


def bottle(name):
    m = gemstone(0xBFE4D4, 1.15)
    if 'message' in name:
        lathe([(0, 0), (0.42, 0), (0.46, 0.08), (0.46, 1.1), (0.3, 1.4), (0.16, 1.55), (0.16, 1.95), (0.2, 2.0), (0.14, 2.0)], m)
        lathe([(0, 0), (0.17, 0), (0.17, 0.95), (0, 0.95)], paper(), (0.05, 0, 0.15), rot=(0, 0.15, 0))
        cyl((0, 0, 1.85), 0.13, 0.3, mat(0x9A6A3A, 0.9))
        return
    h = base(0.9, 0.14)
    for x in (-0.5, 0.5):
        box((x, 0, h), (0.14, 0.9, 0.22), wood(), 0.03)
    lathe([(0, 0), (0.5, 0.02), (0.58, 0.12), (0.58, 1.3), (0.36, 1.6), (0.18, 1.72), (0.18, 2.05), (0.22, 2.1), (0.15, 2.1)], glass(0xD8F0F0, 0.16), (-1.05, 0, h + 0.72), rot=(0, HALF, 0))
    cyl((0.98, 0, h + 0.59), 0.15, 0.26, mat(0x9A6A3A, 0.9), rot=(0, HALF, 0))
    cut([(-0.55, 0.12), (-0.4, -0.12), (0.3, -0.12), (0.5, 0.14)], 0.24, wood(0x5A3018), (-0.35, 0, h + 0.55), 0.04)
    for x in (-0.6, -0.15):
        cyl((x, 0, h + 0.62), 0.02, 0.55, wood())
        cut([(-0.16, 0), (0.18, 0), (0.12, 0.4), (-0.12, 0.4)], 0.03, paper(0xF0E8D4), (x, -0.03, h + 0.72), 0.01)


def egg(name):
    if 'raptor' in name or 'dodo' in name:
        m = gold() if 'gold' in name else mat(0xE4D6B8, 0.5, vary=0.35, scale=25, color2=0x9A7A50)
        lathe([(0, 0), (0.6, 0), (0.75, 0.14), (0.55, 0.2), (0, 0.1)], wood())
        z = 1.05
    lathe([(math.sin(math.pi * i / 30) * 0.72 * (1 - 0.16 * -math.cos(math.pi * i / 30)), -math.cos(math.pi * i / 30) * 0.95) for i in range(31)], m, (0, 0, z))


def jar():
    m = mat(0xC9B68C, 0.6, vary=0.3)
    lathe([(0, 0), (0.42, 0), (0.6, 0.5), (0.62, 0.9), (0.45, 1.2), (0, 1.22)], m)
    blob((0, 0, 1.48), 0.36, m)


def deathmask():
    m = gold()
    blob((0, 0, 1.1), 0.62, m, (0.95, 0.7, 1.1))
    blob((0, -0.4, 0.95), 0.2, m, (1.1, 0.8, 0.8))
    blue = mat(0x1C3E96, 0.3)
    for s in (-1, 1):
        cyl((s * 0.36, 0.05, 1.55), 0.24, 0.55, m, r2=0.02)
        blob((s * 0.24, -0.4, 1.2), 0.11, mat(0x101420, 0.1), (1.3, 0.4, 0.7))
        cut([(s * 0.45, 1.5), (s * 0.95, 1.1), (s * 1.05, 0.1), (s * 0.45, 0.1), (s * 0.55, 0.9)][:: -s], 0.4, blue, (0, 0.1, 0), 0.08)
        for i in range(5):
            box((s * 0.78, -0.12, 0.2 + i * 0.2), (0.5, 0.06, 0.07), m, 0.02)
    cyl((0, -0.1, 0), 0.14, 0.6, m, r2=0.1)


def mask():
    m = mat(0xF0EADC, 0.3)
    o = cut([(-0.95, 0.35), (-0.5, 0.55), (0, 0.42), (0.5, 0.55), (0.95, 0.35), (0.85, -0.2), (0.4, -0.45), (0, -0.15), (-0.4, -0.45), (-0.85, -0.2)], 0.2, m, (0, 0, 1.0), 0.09)
    for s in (-1, 1):
        blob((s * 0.42, -0.1, 1.05), 0.2, mat(0x08080C, 0.9), (1.35, 0.4, 0.65))
        tube([(s * 0.15, -0.12, 1.2), (s * 0.45, -0.14, 1.32), (s * 0.78, -0.12, 1.12)], 0.025, gold())
    base(0.6, 0.12)
    cyl((0, 0.1, 0.1), 0.04, 0.8, brass())


def bone(name):
    m = mat(0xE2D4B4, 0.6, bump=0.15, scale=14, vary=0.3)
    if 'fang' in name:
        base(0.6, 0.18)
        tube([(0.1, 0, 0.15), (0.1, 0, 0.9), (-0.25, 0, 1.6), (-0.75, 0, 2.0)], 0.28, m, 0.05)
    elif 'skull' in name:
        base(1.0, 0.15)
        blob((0.45, 0, 0.62), 0.45, m, (1.1, 0.9, 0.85))
        cut([(-0.95, 0.1), (0.3, 0.32), (0.3, -0.3), (-0.95, -0.02)], 0.62, m, (-0.05, 0, 0.5), 0.1)
        blob((-0.95, 0, 0.53), 0.3, m, (0.7, 1.15, 0.2))
        for s in (-1, 1):
            blob((0.2, s * 0.34, 0.7), 0.15, mat(0x140E0A, 0.9), (1, 0.5, 1))
    elif 'comb' in name:
        cut([(-1, 0), (1, 0), (0.9, 0.42), (0, 0.6), (-0.9, 0.42)], 0.16, m, (0, 0, 1.0), 0.05)
        for i in range(12):
            tube([(-0.9 + i * 0.164, 0, 1.05), (-0.9 + i * 0.164, 0, 0.1)], 0.055, m, 0.4)
    else:
        tube([(-1, 0, 0.35), (-0.3, 0, 0.55), (0.4, 0, 0.75), (1, 0, 1.3)], 0.12, m, 0.8)
        for x, z in ((-1.05, 0.45), (-1.05, 0.22), (1.05, 1.42), (1.12, 1.22)):
            blob((x, 0, z), 0.2, m)


def pipe():
    m = wood(0x4A1E10)
    lathe([(0, 0), (0.3, 0.05), (0.42, 0.35), (0.38, 0.9), (0.28, 0.9), (0.26, 0.5), (0, 0.4)], m, (-0.65, 0, 0.1))
    tube([(-0.55, 0, 0.3), (-0.05, 0, 0.35), (0.45, 0, 0.85), (1.15, 0, 1.05)], 0.12, m, 0.6)
    ring((0.28, 0, 0.68), 0.1, 0.035, gold(), (0, 0.9, 0))


def pen(name):
    m = silver() if 'silver' in name else gold()
    d = Vector((0.85, 0.1, 0.62)).normalized()
    rot = d.to_track_quat('Z', 'Y').to_euler()
    at = lambda t: tuple(Vector((0, 0, 0.85)) + d * t)
    lathe([(0.02, -1.35), (0.07, -1.1), (0.09, -0.95), (0.12, -0.9), (0.15, -0.2), (0.16, 0)], mat(0x14141E, 0.15), at(0), rot=rot)
    lathe([(0.17, 0), (0.18, 0.1), (0.17, 1.05), (0.12, 1.15), (0, 1.18)], m, at(0), rot=rot)
    lathe([(0.0, -1.5), (0.05, -1.25), (0.075, -1.05)], gold(), at(0), rot=rot)
    tube([tuple(Vector(at(0.95)) + Vector((-0.1, -0.16, 0.1))), tuple(Vector(at(0.15)) + Vector((-0.08, -0.17, 0.08)))], 0.03, gold())


def cutlery(name):
    m = silver()
    if 'fork' in name:
        tube([(0.9, 0, 1.7), (0.1, 0, 0.85), (-0.3, 0, 0.45)], 0.09, m, 0.6)
        for i in range(4):
            tube([(-0.28, 0, 0.45), (-0.5 + i * 0.1, -0.02, 0.32 - i * 0.09), (-0.95 + i * 0.12, 0, 0.0 - i * 0.1)], 0.045, m, 0.5)
        return
    cut([(-1.1, 0.05), (-0.6, 0.3), (0, 0.18), (0, -0.05), (-0.7, -0.05)], 0.06, m, (0, 0, 0.55), 0.02, (0, -0.4, 0))
    tube([(-0.05, 0, 0.62), (0.5, 0, 0.9), (1.05, 0, 1.12)], 0.09, m, 1.3)


def key():
    m = gold()
    for s in ((-0.62, 1.7), (-0.32, 1.7), (-0.47, 1.95)):
        ring((s[0], 0, s[1]), 0.2, 0.065, m, (HALF, 0, 0))
    tube([(-0.47, 0, 1.6), (0.1, 0, 0.9), (0.62, 0, 0.2)], 0.09, m)
    for t in (0.0, 0.22):
        box((0.35 + t * 0.75, 0, 0.25 - t * 0.95 + 0.05), (0.42, 0.12, 0.13), m, 0.03, 0, (0, -0.6))
    ring((-0.38, 0, 1.45), 0.12, 0.05, m, (0, 0.65, 0))


def dice():
    m, d = gold(), mat(0x120E14, 0.4)
    for x, y, r in ((-0.5, 0, 0.35), (0.6, -0.35, -0.45)):
        box((x, y, 0), (0.85, 0.85, 0.85), m, 0.12, r)
        c, s = math.cos(r), math.sin(r)
        for u, w in ((-0.2, -0.2), (0.2, 0.2), (0, 0), (-0.2, 0.2), (0.2, -0.2)):
            blob((x + u * c + 0.425 * s, y + u * s - 0.425 * c, 0.425 + w), 0.075, d, (1, 1, 1))
        for u, w in ((-0.2, -0.2), (0.2, 0.2)):
            blob((x + u * c - w * s, y + u * s + w * c, 0.85), 0.08, d, (1, 1, 0.4))


def chips():
    m = metal(0xC6CCD8, 0.25)
    for k, (x, y, n) in enumerate(((-0.45, 0.1, 8), (0.5, -0.15, 5))):
        for i in range(n):
            cyl((x, y, i * 0.13), 0.46, 0.12, m, bevel=0.02)
            for j in range(6):
                a = j / 6 * math.tau + i * 0.4 + k
                box((x + math.cos(a) * 0.45, y + math.sin(a) * 0.45, i * 0.13 + 0.015), (0.05, 0.16, 0.09), mat(0x1A2A5A, 0.4), 0, a)


def jewelball():
    base(0.5, 0.16, brass())
    blob((0, 0, 0.85), 0.72, pearl())
    j = stone('ruby')
    for i in range(9):
        a = i / 9 * math.tau
        cutstone((math.cos(a) * 0.72, math.sin(a) * 0.72, 0.85), 0.12, j if i % 2 else stone('sapphire'), (HALF, 0, a + HALF))
    ring((0, 0, 0.85), 0.72, 0.03, gold())


def record():
    v = mat(0x0C0C10, 0.28)
    cyl((0, 0.15, 0.95), 0.98, 0.04, v, n=128, rot=(1.25, 0, -0.3)).location = (0, 0, 0.98)
    for r in (0.5, 0.62, 0.74, 0.86):
        ring((0, -0.02, 0.985), r, 0.012, mat(0x2A2A32, 0.2), (1.25, 0, -0.3))
    cyl((0, 0, 0), 0.33, 0.06, mat(0xA8242E, 0.5), rot=(1.25, 0, -0.3)).location = (0, 0, 0.98)
    cyl((0, 0, 0), 0.05, 0.08, gold(), rot=(1.25, 0, -0.3)).location = (0, 0, 0.98)
    base(0.6, 0.1)


def chess():
    for x, y, m, k in ((-0.55, 0.1, ivory(), 1), (0.35, 0.25, mat(0x2A1A14, 0.3), 1.15), (0.0, -0.5, ivory(), 0.7)):
        lathe([(0, 0), (0.42 * k, 0), (0.42 * k, 0.12), (0.26 * k, 0.26), (0.15 * k, 0.6 * k), (0.13 * k, 1.0 * k), (0.28 * k, 1.1 * k), (0.12 * k, 1.16 * k)], m, (x, y, 0.16))
        blob((x, y, 0.16 + 1.32 * k), 0.2 * k, m)
        if k > 0.8:
            for s in (-1, 1):
                cyl((x + s * 0.1 * k, y, 0.16 + 1.44 * k), 0.08, 0.2, m, r2=0.01)
    for i in range(5):
        for j in range(4):
            box((-0.8 + i * 0.4, -0.65 + j * 0.4, 0), (0.4, 0.4, 0.16), ivory() if (i + j) % 2 else mat(0x3A2016, 0.35))


def medals(name):
    for x, c in ((-0.55, 0x24408C), (0.55, 0x8C2230)) if 'medals' in name else ((0, 0x24408C),):
        cut([(x - 0.3, 2.0), (x + 0.3, 2.0), (x + 0.3, 1.35), (x, 1.1), (x - 0.3, 1.35)], 0.06, velvet(c), bevel=0.01)
        cut([(x - 0.06, 2.0), (x + 0.06, 2.0), (x + 0.06, 1.2), (x, 1.12), (x - 0.06, 1.2)], 0.08, mat(0xE8DCC0, 0.8), bevel=0.005)
        coin((x, -0.02, 0.62), gold() if x <= 0 else silver(), 0.46, (HALF, 0, 0), 'star')
        ring((x, 0, 1.12), 0.08, 0.025, gold(), (HALF, 0, 0))


def yarn():
    m = gold()
    blob((0, 0, 0.8), 0.74, m)
    rnd = random.Random(4)
    for i in range(16):
        ring((0, 0, 0.8), 0.76, 0.035, m, (rnd.uniform(0, 3), rnd.uniform(0, 3), rnd.uniform(0, 3)))
    tube([(0.5, -0.5, 0.2), (0.9, -0.7, 0.04), (1.2, -0.3, 0.04), (1.0, 0.2, 0.04)], 0.035, m)


def post():
    base(0.8, 0.2, gold())
    cyl((0, 0, 0.2), 0.24, 1.4, gold())
    for i in range(17):
        ring((0, 0, 0.27 + i * 0.08), 0.25, 0.04, mat(0xC8A060, 0.8))
    cyl((0, 0, 1.6), 0.55, 0.14, velvet(0x5A1A3A), bevel=0.05)


def die():
    m = metal(0x8E95A0, 0.3)
    lathe([(0, 0), (0.62, 0), (0.62, 0.7), (0.45, 0.85), (0.45, 1.1), (0, 1.1)], m)
    coin((0, 0, 1.2), gold(), 0.45)
    ring((0, 0, 0.3), 0.62, 0.05, gold())


def handle():
    m = metal(0x8E95A0, 0.3)
    cyl((-0.6, 0, 0.3), 0.32, 0.3, m, rot=(HALF, 0, 0), bevel=0.05)
    tube([(-0.6, -0.1, 0.45), (0, -0.1, 0.9), (0.6, -0.1, 1.3)], 0.1, m)
    lathe([(0, 0), (0.14, 0), (0.2, 0.3), (0.16, 0.6), (0, 0.65)], wood(0x6A2418), (0.6, -0.1, 1.3), rot=(HALF, 0, 0))


def stole():
    m = mat(0x4A2E1C, 0.95, bump=0.7, scale=60, vary=0.5)
    tube([(-1.1, 0, 0.25), (-0.6, -0.4, 0.3), (0, 0.1, 0.32), (0.55, 0.35, 0.3), (0.9, -0.3, 0.28), (0.3, -0.65, 0.24)], 0.3, m, 0.8)
    blob((-1.15, 0, 0.32), 0.24, m, (1.3, 1, 0.8))
    for s in (-1, 1):
        blob((-1.1, s * 0.15, 0.5), 0.08, m)


def banana():
    fish(silver(), False)
    tube([(-0.75, -0.42, 0.45), (-0.3, -0.5, 0.95), (0.3, -0.5, 1.0), (0.75, -0.42, 0.6)], 0.16, mat(0xE8C030, 0.5, vary=0.3), 0.7)
    box((0, -0.68, 0.45), (0.28, 0.03, 0.95), mat(0x9AA0A8, 0.4), 0.005, 0, (0, 0.2))


def cushion():
    blob((0, 0, 0.35), 0.95, gemstone(0xD8E8F4, 1.3), (1, 1, 0.36))
    cut([(-0.2, 0), (0.2, 0), (0.28, 0.55), (-0.28, 0.55)], 0.1, gemstone(0xD8E8F4, 1.3), (0, -0.85, 0.32), 0.03, (HALF, 0, 0))
    ring((0, 0, 0.35), 0.95, 0.03, gold())


def balloon():
    m = metal(0xE3A83A, 0.08)
    h = base(0.8, 0.12)
    for at, r, sq in (((0.35, 0, 0.75), 0.45, (1.35, 0.9, 0.9)), ((-0.55, 0, 1.0), 0.32, (1.3, 0.95, 0.95)), ((-0.35, -0.28, 1.42), 0.24, (1, 0.8, 1)), ((-0.35, 0.28, 1.42), 0.24, (1, 0.8, 1))):
        blob(at, r, m, sq)
    for x in (0.0, 0.75):
        for s in (-1, 1):
            blob((x, s * 0.2, 0.34), 0.15, m, (0.9, 0.9, 1.5))
    tube([(0.9, 0, 0.85), (1.2, 0, 1.2), (1.1, 0, 1.7)], 0.09, m, 0.7)
    blob((-0.98, 0, 1.0), 0.08, m)


def tape():
    m = mat(0x121216, 0.45)
    box((0, 0, 0.62), (1.9, 0.3, 1.1), m, 0.04, 0, (0, 0)).location = (0, 0, 0.75)
    box((0, -0.16, 0.95), (1.5, 0.02, 0.3), paper(0xE8E0CC))
    box((0, -0.16, 0.45), (1.1, 0.02, 0.36), mat(0x3A3A44, 0.1))
    for s in (-1, 1):
        cyl((s * 0.32, -0.17, 0.52), 0.15, 0.03, mat(0xE8E8E8, 0.4), rot=(HALF, 0, 0))
    base(0.8, 0.1)


def neon():
    box((0, 0.12, 0.2), (2.4, 0.12, 1.3), mat(0x16141E, 0.6), 0.04)
    g, z = glow(0xFF4A9A, 5), 0.5
    for pts in ([(-1, 0), (-0.95, 0.6), (-0.8, 0.2), (-0.62, 0.6), (-0.58, 0)], [(-0.15, 0), (-0.42, 0), (-0.42, 0.6), (-0.15, 0.6)], [(-0.42, 0.3), (-0.2, 0.3)], [(0.55, 0.6), (0.65, 0), (0.8, 0.4), (0.92, 0), (1.02, 0.6)]):
        for a, b in zip(pts, pts[1:]):
            tube([(a[0], -0.02, z + a[1]), (b[0], -0.02, z + b[1])], 0.035, g)
    ring((0.2, -0.02, z + 0.3), 0.22, 0.035, g, (HALF, 0, 0))


def eyepatch():
    m = leather(0x15131A)
    cut([(-0.55, 0.4), (0.55, 0.4), (0.6, 0), (0.25, -0.5), (-0.25, -0.5), (-0.6, 0)], 0.14, m, (0, 0, 0.95), 0.06)
    tube([(-0.5, 0, 1.3), (-1.0, 0.5, 1.5), (0, 1.0, 1.6), (1.0, 0.5, 1.5), (0.5, 0, 1.3)], 0.035, m)
    for s in (-1, 1):
        cut([(s * 0.18 - 0.05, -0.18), (s * 0.18 + 0.05, -0.18), (s * -0.18 + 0.05, 0.18), (s * -0.18 - 0.05, 0.18)][:: s], 0.03, ivory(), (0, -0.1, 0.95), 0.01)


def collar():
    """NightClaw's own."""
    m = leather(0x16131C)
    lathe([(0.86, -0.12), (0.9, -0.12), (0.9, 0.12), (0.86, 0.12), (0.86, -0.12)], m, (0, 0.1, 0.8), rot=(0.55, 0, 0))
    for i in range(16):
        a = i / 16 * math.tau
        blob((math.cos(a) * 0.9, 0.1 + math.sin(a) * 0.77, 0.8 + math.sin(a) * 0.47), 0.045, silver())
    coin((0, -0.86, 0.12), silver(), 0.3, (1.3, 0, 0))


def fishbowl():
    base(0.6, 0.14, gold())
    lathe([(0.3, 0), (0.75, 0.2), (0.98, 0.7), (0.88, 1.2), (0.62, 1.5), (0.72, 1.6), (0.68, 1.6), (0.58, 1.5)], glass(0xCFE8F4, 0.16), (0, 0, 0.14))
    lathe([(0, 0.05), (0.7, 0.2), (0.92, 0.7), (0.82, 1.15), (0, 1.15)], glass(0x58A8D0, 0.22), (0, 0, 0.14))
    before = set(bpy.data.objects)
    fish(metal(0xF0902A, 0.3), False)
    for o in set(bpy.data.objects) - before:
        o.scale = tuple(v * 0.42 for v in o.scale)
        o.location = (o.location.x * 0.42, o.location.y * 0.42 - 0.2, o.location.z * 0.42 + 0.55)
    for i in range(24):
        blob((math.cos(i * 2.4) * 0.5 * (i % 5) / 5, math.sin(i * 2.4) * 0.5 * (i % 5) / 5, 0.28), 0.07, mat((0xC8B090, 0x8A98A8, 0xE0D8C8)[i % 3], 0.6))


def catbed():
    lathe([(0, 0), (0.95, 0), (1.1, 0.2), (1.05, 0.5), (0.85, 0.55), (0.72, 0.4), (0.7, 0.22), (0, 0.2)], velvet(0x34426E))
    blob((0, -0.05, 0.28), 0.72, mat(0xD8CDB4, 0.95, bump=0.3, scale=20), (1, 1, 0.22))
    kit.cloth(1.3, 1.0, mat(0x8A3A44, 0.95), (0.35, -0.75, 0.85), rot=0.3, folds=5, deep=0.09, gather=0.8)
    blob((-0.35, 0.4, 0.55), 0.34, mat(0xEDE6D6, 0.9), (1.4, 0.8, 0.5), (0.3, 0, 0.4))


def snowglobe():
    base(0.85, 0.35, wood(0x3A2012))
    ring((0, 0, 0.35), 0.72, 0.05, gold())
    blob((0, 0, 1.12), 0.86, glass(0xDCEEFA, 0.14))
    blob((0, 0, 0.55), 0.62, mat(0xEEF2FA, 0.8), (1, 1, 0.4))
    for i in range(5):
        cyl((0, 0, 0.7 + i * 0.16), 0.17 - i * 0.012, 0.165, mat(0xE8E4DA if i % 2 else 0xB02A2A, 0.5), r2=0.158 - i * 0.012)
    cyl((0, 0, 1.5), 0.13, 0.08, mat(0x22242C, 0.5))
    blob((0, 0, 1.62), 0.075, glow(0xFFE6A0, 8))
    cyl((0, 0, 1.67), 0.12, 0.13, mat(0xB02A2A, 0.5), r2=0.01)
    rnd = random.Random(5)
    for _ in range(46):
        a, e, q = rnd.random() * 6.28, rnd.uniform(-0.3, 1), rnd.uniform(0.4, 0.76)
        blob((math.cos(a) * q * math.cos(e), math.sin(a) * q * math.cos(e), 1.12 + q * math.sin(e)), 0.018, mat(0xFFFFFF, 0.6))


def ammonite():
    m = mat(0xA07A52, 0.4, bump=0.25, scale=9, vary=0.5, color2=0x5A3E2A)
    base(0.55, 0.14)
    a, last = 0.0, None
    while a < math.tau * 3.1:
        r = 0.09 * math.exp(a * 0.125)
        at = (math.cos(-a) * r, 0, 1.06 + math.sin(-a) * r)
        blob(at, r * 0.36 + 0.02, m, (0.5, 0.95, 1.0), (0, a, 0))
        a += 0.13
    cyl((0, 0.1, 0.12), 0.04, 0.3, brass())


def ready(name, height, **k):
    """One of the furniture models."""
    kit.model(name, (0, 0, 0), height=height, **k)


# --- Paintings --------------------------------------------------------------------------------------------
def canvas(name):
    """A framed picture: PAINTINGS/<name>.png, or a blank canvas. (tools/puppets/canvases.py adds the cast.)"""
    f = os.path.join(os.environ.get('PAINTINGS', '/tmp/paintings'), name + '.png')
    dark = random.Random(name).random() < 0.4
    frame = wood(0x3A2012) if dark else metal(0xB8883A, 0.42)
    w, h, z = 2.0, 1.6, 1.0
    for x, y, a, b in ((0, h / 2, w + 0.36, 0.24), (0, -h / 2, w + 0.36, 0.24), (-w / 2, 0, 0.24, h), (w / 2, 0, 0.24, h)):
        box((x, 0, z + y - b / 2), (a, 0.18, b), frame, 0.05)
    for sx in (-1, 1):
        for sz in (-1, 1):
            blob((sx * w / 2, -0.09, z + sz * h / 2), 0.13, gold(), (1, 0.5, 1))
    m, b = kit._bsdf('canvas')
    t = m.node_tree
    b.inputs['Base Color'].default_value = (0.8, 0.77, 0.7, 1)
    if os.path.exists(f):
        im = t.nodes.new('ShaderNodeTexImage')
        im.image = bpy.data.images.load(f)
        t.links.new(im.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.5
    o = mesh([(-w / 2, -0.02, z - h / 2), (w / 2, -0.02, z - h / 2), (w / 2, -0.02, z + h / 2), (-w / 2, -0.02, z + h / 2)], [(0, 1, 2, 3)], m)
    uv = o.data.uv_layers.new()
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[i].uv = c


# --- Which is which ---------------------------------------------------------------------------------------
MODELS = [
    ('goldfish$', lambda n: fishbowl()),
    ('cat_bed', lambda n: catbed()),
    ('snow_globe', lambda n: snowglobe()),
    ('ammonite', lambda n: ammonite()),
    ('lantern', lambda n: ready('Lantern_01', 2, tint=0xFFD070)),
    ('figurehead', lambda n: ready('gothic_statue', 2, tint=0xD8A878)),
    ('caviar', lambda n: ready('wooden_crate_01', 1.4)),
    ('calling_card|dollar|ious|bonds|deeds|sealed_records', sheets),
    ('prized_possession|pearl_collar', lambda n: collar() if 'nightclaw' in n else pearls(n)),
    ('ledger|moby|logbook|memoirs', book),
    ('papyrus|chart|charter', scroll),
    ('bag_of|doubloon|penny|florin|sovereign|piece_of_eight|sixpence|proof_set|planchets|shipwreck_silver', coins),
    ('mint_die|coin_die', lambda n: die()),
    ('handle', lambda n: handle()),
    ('sardine_tin|soup_can', tin),
    ('cash|takings|donations|deposit_box|snuffbox|untitled_box|capsule|monocles', chest),
    ('astrolabe|compass', astrolabe),
    ('sextant', sextant),
    ('telescope', telescope),
    ('scales', scales),
    ('watch$', watch),
    ('music_box', lambda n: musicbox()),
    ('fresnel', lambda n: lens()),
    ('raptor_egg|dodo_egg', egg),
    ('canopic', lambda n: jar()),
    ('death_mask', lambda n: deathmask()),
    ('phantoms_mask', lambda n: mask()),
    ('fang|skull|comb|wing_bone', bone),
    ('eyepatch', lambda n: eyepatch()),
    ('medal', medals),
    ('mayoral_chain', lambda n: chain()),
    ('bullion|gold_reserve', ingot),
    ('ball_of_yarn$', lambda n: yarn()),
    ('scratching', lambda n: post()),
    ('mink_stole', lambda n: stole()),
    ('banana', lambda n: banana()),
    ('whoopee', lambda n: cushion()),
    ('balloon', lambda n: balloon()),
    ('tape_of', lambda n: tape()),
    ('neon', lambda n: neon()),
    ('feather', lambda n: feather()),
    ('marten', lambda n: marten()),
    ('scarab', lambda n: scarab(stuff('faience'))),
    ('hippo', lambda n: hippo(stuff(n))),
    ('swan', lambda n: swan(stuff(n))),
    ('whale', lambda n: whale(gemstone(0xCFEBFA, 1.3))),
    ('tiara|crown', crown),
    ('cameo|brooch', brooch),
    ('bell', bell),
    ('cufflinks|pearl', pearls),
    ('regatta|trophy', cup),
    ('tankard', lambda n: tankard()),
    ('bottle', bottle),
    ('pipe', lambda n: pipe()),
    ('knife|fork', cutlery),
    ('pen$', pen),
    ('key_to', lambda n: key()),
    ('dice', lambda n: dice()),
    ('chips', lambda n: chips()),
    ('roulette', lambda n: jewelball()),
    ('record', lambda n: record()),
    ('chess', lambda n: chess()),
    ('geode|amber|nugget|meteorite', rocks),
    ('mouse|netsuke|automaton', lambda n: mouse(stuff(n), bool(re.search('clockwork|automaton|old_mouse', n)))),
    ('fish|sardine|herring', lambda n: fish(stuff(n))),
    ('diamond|emerald|star_of', gems),
    ('', lambda n: cat(stuff(n), stone('emerald') if 'jade' not in n else None)),
]
# What stands under the lamps (src/core/exhibits.ts) is a furniture model: here it is again, large.
EXHIBITS = {
    'marble_bust_01': ('marble_bust_of_a_distinguished_cat', 'marble_bust_of_the_founder', 'bust_of_a_forgotten_poet'),
    'horse_statue_01': ('bronze_racehorse', 'little_bronze_stallion'),
    'mantel_clock_01': ('gilt_mantel_clock', 'carriage_clock'),
    'concrete_cat_statue': ('stone_cat_idol', 'temple_cat_figure'),
    'lambis_shell': ('spider_conch_shell', 'giant_pink_conch'),
    'Lantern_01': ('old_ships_lantern', 'lighthouse_keepers_lantern'),
    'treasure_chest': ('sea_chest_of_trinkets', 'pirates_strongbox'),
}


def catalog():
    out = [(n, 'exhibit') for names in EXHIBITS.values() for n in names]
    for line in open(os.path.join(kit.ROOT, 'art', 'LOOT_LIST.md')):
        g = re.match(r'\| .+ \| (\w+) \| `loot_(\w+)\.webp` \| ', line)
        if g:
            out.append((g[2], g[1]))
    return out


def frame_up():
    """The camera and lights, close enough that the thing just fills the picture."""
    bpy.context.view_layer.update()
    seen = bpy.context.evaluated_depsgraph_get()
    solid = [o.evaluated_get(seen) for o in bpy.context.scene.objects if o.type in ('MESH', 'CURVE')]
    pts = [o.matrix_world @ Vector(c) for o in solid for c in o.bound_box]
    mid = Vector([(min(p[i] for p in pts) + max(p[i] for p in pts)) / 2 for i in range(3)])
    d = Vector((-0.36, -1, 0.42)).normalized()
    side = Vector((-d.y, d.x, 0)).normalized()
    up = d.cross(side)
    r = max(1.0, max((p - mid).length for p in pts) * 0.8)
    slope = math.tan(math.radians(12)) / 1.05
    far = max((p - mid).dot(d) + max(abs((p - mid).dot(side)), abs((p - mid).dot(up))) / slope for p in pts)
    camera(tuple(mid + d * far), tuple(mid), 24)
    light('AREA', tuple(mid + Vector((-2.6, -2.4, 3.4)) * r), 0xFFDDB0, 330 * r * r, 1.6 * r, tuple(mid))
    light('AREA', tuple(mid + Vector((3.4, -1.0, 1.6)) * r), 0x9FB6FF, 110 * r * r, 2.4 * r, tuple(mid))
    light('AREA', tuple(mid + Vector((0.4, -4.2, 0.9)) * r), 0xFFF0DC, 90 * r * r, 3.2 * r, tuple(mid))
    light('AREA', tuple(mid + Vector((1.2, 3.4, 2.6)) * r), 0xB8C8FF, 260 * r * r, 1.4 * r, tuple(mid))


def main():
    args = [a for a in sys.argv[1:] if a != '--preview']
    preview = '--preview' in sys.argv
    kit.OUT = os.path.join(kit.ROOT, 'art', 'models')
    for name, kind in catalog():
        if args and name not in args:
            continue
        kit.reset((0.2, 0.21, 0.27))
        if kind == 'painting' and not re.search('papyrus|star_chart|sea_chart|charter', name):
            canvas(name)
        elif kind == 'exhibit':
            ready(next(m for m, names in EXHIBITS.items() if name in names), 2)
        else:
            next(f for r, f in MODELS if re.search(r, name))(name)
        frame_up()
        c = bpy.context.scene.camera
        del c['fov']
        kit.render('loot_' + name, 256, 256, samples=64, alpha=True, exposure=0.1, scale=100 if not preview else 70, quality=88)
        print('done', name, flush=True)


if __name__ == '__main__':
    main()
