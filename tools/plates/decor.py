"""Wall pieces and stands for the heists, and the gadget icons, rendered on a clear background over their old
paintings in art/models (then run tools/prep-art.mjs).

    python tools/plates/decor.py [--preview] [name ...]"""
import math
import os
import random
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
import loot
from kit import ball, box, brick, camera, cyl, glass, glow, light, mat, mesh, model, ring
from landmarks import dial, made, settle
from loot import brass, cat, cut, fish, gemstone, gold, lathe, leather, metal, mouse, silver, tube, velvet, wood

HALF = math.pi / 2


# --- On the wall: these face straight out -----------------------------------------------------------------
def porthole():
    cyl((0, 0, 0), 0.86, 0.06, glow(0x1F7FA0, 0.9), n=96, rot=(HALF, 0, 0)).location = (0, 0.12, 0)
    for i in range(9):
        tube([(-0.7 + i * 0.17, 0.05, -0.8), (-0.62 + i * 0.17, 0.05, -0.55), (-0.72 + i * 0.17, 0.05, -0.34 - 0.1 * (i % 3))], 0.03, mat(0x2F8A5A, 0.8), 0.4)
    for x, z, s, c in ((-0.25, 0.2, 0.26, 0xF0902A), (0.35, -0.08, 0.2, 0xE8C040), (0.1, 0.5, 0.16, 0x9AD0E8)):
        settle(made(fish, mat(c, 0.4), False), (x, 0.02, z - 0.7 * s), s)
    m = brass()
    ring((0, 0, 0), 0.94, 0.13, m, (HALF, 0, 0))
    ring((0, -0.1, 0), 0.84, 0.03, m, (HALF, 0, 0))
    for i in range(10):
        a = i / 10 * math.tau + 0.3
        ball((math.cos(a) * 0.95, -0.12, math.sin(a) * 0.95), 0.045, m)
    box((1.08, 0, -0.18), (0.2, 0.16, 0.36), m, 0.03)
    ball((0.45, -0.02, -0.0), 0.001, m)


def wheel():
    m = wood(0x5A3018)
    ring((0, 0, 0.75), 0.62, 0.075, m, (HALF, 0, 0))
    ring((0, -0.08, 0.75), 0.62, 0.015, brass(), (HALF, 0, 0))
    for i in range(8):
        a = i / 8 * math.tau
        c, s = math.cos(a), math.sin(a)
        tube([(c * 0.1, 0, 0.75 + s * 0.1), (c * 0.72, 0, 0.75 + s * 0.72), (c * 1.02, 0, 0.75 + s * 1.02)], 0.045, m, 0.8)
    cyl((0, 0, 0), 0.17, 0.2, brass(), rot=(HALF, 0, 0), bevel=0.03).location = (0, 0, 0.75)
    ring((0, 0, -0.85), 0.42, 0.13, mat(0xE4DED0, 0.6), (HALF, 0, 0))
    for i in range(4):
        a = i * HALF + math.pi / 4
        o = box((0, 0, 0), (0.3, 0.29, 0.28), mat(0xA82A2A, 0.6), 0.06)
        o.location, o.rotation_euler = (math.cos(a) * 0.42, 0, -0.85 + math.sin(a) * 0.42), (0, -a, 0)


def screen():
    box((0, 0.05, -0.78), (2.3, 0.14, 1.6), mat(0x1A1D28, 0.35, 0.5), 0.05)
    box((0, -0.03, -0.68), (2.08, 0.02, 1.4), glow(0x0B2036, 1.0))
    g, y = glow(0x6AD8F0, 1.6), -0.06
    line = lambda pts, r=0.012: [tube([(a[0], y, a[1]), (b[0], y, b[1])], r, g) for a, b in zip(pts, pts[1:])]
    line([(-0.1, 0.5), (0.9, 0.5), (0.9, -0.5), (-0.1, -0.5), (-0.1, 0.5)])
    line([(0.35, 0.5), (0.35, 0.1), (0.9, 0.1)])
    line([(-0.1, -0.1), (0.2, -0.1), (0.2, -0.5)])
    line([(0.5, 0.1), (0.5, -0.3), (0.9, -0.3)])
    line([(-0.95, 0.2), (-0.8, 0.36), (-0.66, 0.28), (-0.5, 0.52), (-0.3, 0.44)], 0.016)
    for i in range(6):
        box((-0.9 + i * 0.12, y, -0.52), (0.07, 0.01, 0.12 + 0.09 * ((i * 5) % 4)), g)
    ring((0.62, y, -0.1), 0.1, 0.012, glow(0xFF6A5A, 2.4), (HALF, 0, 0))


def stained_glass():
    lead, stone = mat(0x15131C, 0.5, 0.6), mat(0x5E596E, 0.8, bump=0.3, scale=6)
    arch = lambda w, h: [(-w, -1.2)] + [(w, -1.2)] + [(w * math.cos(t), h + math.sin(t) * w * 1.35) for t in [i / 16 * math.pi for i in range(17)]]
    cut(arch(0.66, 0.6), 0.16, stone, (0, 0.1, 0), 0.03)
    cut(arch(0.54, 0.6), 0.05, glow(0x2A1450, 0.8), (0, 0.0, 0), 0.005)
    colors = [0x6A3AD0, 0x3A5AD8, 0x9A4AC8, 0x2A8AB0, 0xB08AE8]
    rnd = random.Random(3)
    for r in range(8):
        for c in range(4):
            x, z = -0.405 + c * 0.27, -1.04 + r * 0.29
            if z < 0.65 or abs(x) < 0.3:
                box((x, -0.05, z - 0.13), (0.245, 0.02, 0.265), glow(rnd.choice(colors), rnd.uniform(0.35, 0.9)))
    cut([(-0.3, -1.0), (0.3, -1.0), (0.26, -0.3), (0.16, 0.05), (0.2, 0.42), (0.12, 0.3), (-0.12, 0.3), (-0.2, 0.42), (-0.16, 0.05), (-0.26, -0.3)], 0.03, mat(0x0A0810, 0.8), (0, -0.09, 0), 0.01)
    for s in (-1, 1):
        ball((s * 0.06, -0.12, 0.16), 0.022, glow(0xE8D0FF, 5))
    ring((0, -0.07, 0.86), 0.24, 0.02, lead, (HALF, 0, 0))
    cyl((0, 0, 0), 0.23, 0.02, glow(0xF0E0A8, 1.4), rot=(HALF, 0, 0)).location = (0, -0.05, 0.86)
    for x in (-0.27, 0, 0.27):
        box((x, -0.07, -1.18), (0.02, 0.03, 1.8), lead)


def painting_tall():
    f = os.path.join(os.environ.get('PAINTINGS', '/tmp/paintings'), 'portrait_of_a_gentleman_cat.png')
    m, b = kit._bsdf('canvas')
    im = m.node_tree.nodes.new('ShaderNodeTexImage')
    im.image = bpy.data.images.load(f)
    m.node_tree.links.new(im.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 0.5
    n = 64
    g = gold()
    o = mesh([(math.cos(i / n * math.tau) * 0.62, 0, math.sin(i / n * math.tau) * 0.85) for i in range(n)], [tuple(range(n))], m)
    uv = o.data.uv_layers.new()
    for i, l in enumerate(o.data.loops):
        a = l.vertex_index / n * math.tau
        uv.data[i].uv = (0.5 + math.cos(a) * 0.36, 0.56 + math.sin(a) * 0.44)
    for k, t, y in ((1.04, 0.09, 0), (0.98, 0.03, -0.07), (1.16, 0.045, 0.02)):
        ring((0, y, 0), 1, t, g, (HALF, 0, 0)).scale = (0.64 * k, 0.87 * k, 1)
    for i in range(20):
        a = i / 20 * math.tau
        ball((math.cos(a) * 0.76, -0.02, math.sin(a) * 1.02), 0.05, g)
    for s in (-1, 1):
        ball((0, -0.03, s * 1.1), 0.12, g, (1.6, 0.6, 0.8))


def tapestry():
    cloth = mat(0x6A2028, 0.95, bump=0.5, scale=90, vary=0.25)
    thread = mat(0xB8944A, 0.8, bump=0.5, scale=90)
    tube([(-1.15, 0, 1.05), (1.15, 0, 1.05)], 0.045, wood())
    for s in (-1, 1):
        ball((s * 1.18, 0, 1.05), 0.09, brass())
    kit.cloth(2.0, 2.0, cloth, (0, 0, 1.03), folds=5, deep=0.012)
    y = -0.05
    for w, h, t in ((1.84, 1.8, 0.03), (1.62, 1.58, 0.015)):
        for s in (-1, 1):
            box((s * w / 2, y, 0.03 - h / 2), (t, 0.02, h), thread)
            box((0, y, 0.03 + s * h / 2 - t / 2), (w, 0.02, t), thread)
    crest = [(-0.42, 0.5), (0.42, 0.5), (0.42, 0.0), (0.22, -0.4), (0, -0.58), (-0.22, -0.4), (-0.42, 0.0)]
    cut(crest, 0.02, mat(0x1E2A4E, 0.95), (0, y, 0.05), 0.004)
    cut([(-0.24, 0.3), (-0.12, 0.16), (0.12, 0.16), (0.24, 0.3), (0.27, 0), (0.14, -0.24), (-0.14, -0.24), (-0.27, 0)], 0.02, thread, (0, y - 0.02, 0.05), 0.004)
    for s in (-1, 1):
        for t in (-1, 1):
            cut([(0, 0.1), (0.05, 0.02), (0.13, 0), (0.05, -0.02), (0, -0.1), (-0.05, -0.02), (-0.13, 0), (-0.05, 0.02)], 0.02, thread, (s * 0.62, y, 0.05 + t * 0.6), 0.004)
    for i in range(34):
        cyl((-0.96 + i * 0.058, 0, -1.1), 0.016, 0.14, thread, n=6)


def swag():
    red = mat(0x8A1822, 0.85, bump=0.1, scale=30, vary=0.3)
    tube([(-1.5, 0.05, 0.42), (1.5, 0.05, 0.42)], 0.05, gold())
    vs, fs, nu, nv = [], [], 90, 22
    for j in range(nv + 1):
        for i in range(nu + 1):
            u, v = i / nu, j / nv
            q = abs(math.sin(u * math.pi * 3))
            drop = 0.1 + 0.62 * q ** 0.7
            fold = math.sin(v * 34 * (0.4 + 0.6 * q) + u * 5) * 0.035 * (0.3 + q)
            vs.append((-1.45 + 2.9 * u, -0.06 - 0.12 * math.sin(v * math.pi) + fold, 0.42 - drop * v))
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            fs.append((a, a + 1, a + nu + 2, a + nu + 1))
    mesh(vs, fs, red, smooth=True).modifiers.new('s', 'SOLIDIFY').thickness = 0.02
    for s in (-1, 1):
        kit.cloth(0.36, 1.05, red, (s * 1.36, -0.1, 0.42), folds=4, deep=0.05)
    for x in (-0.485, 0.485, -1.45, 1.45):
        ball((x, -0.15, 0.36), 0.08, gold())
        cyl((x, -0.15, 0.02), 0.06, 0.24, gold(), r2=0.03, n=12)


def station_clock():
    iron = mat(0x1B1C24, 0.4, 0.9)
    tube([(-1.05, 0, 0.95), (0.4, 0, 0.95)], 0.05, iron)
    tube([(-1.0, 0, 0.1), (-0.9, 0, 0.62), (-0.45, 0, 0.9)], 0.035, iron)
    box((-1.08, 0, -0.1), (0.09, 0.2, 1.3), iron, 0.02)
    ring((-0.72, 0, 0.62), 0.16, 0.025, iron, (HALF, 0, 0))
    cyl((0.25, 0, 0.72), 0.04, 0.25, iron, n=12)
    dial(0.25, 0.0, 0.0, 0.7, 0xF4E8CC, 0.55)
    ring((0.25, 0, 0), 0.76, 0.085, iron, (HALF, 0, 0))


def cuckoo():
    w, d = wood(0x5E3418), wood(0x2E180C)
    box((0, 0.1, -0.4), (0.95, 0.4, 0.95), w, 0.03)
    for s in (-1, 1):
        o = box((0, 0, 0), (1.0, 0.55, 0.09), d, 0.02)
        o.location, o.rotation_euler = (s * 0.36, 0.06, 0.78), (0, s * 0.72, 0)
    cut([(-0.47, 0), (0.47, 0), (0, 0.42)], 0.4, w, (0, 0.1, 0.54), 0.01)
    dial(0, -0.1, -0.02, 0.33, 0xF0E4C8, 0.5)
    cut([(-0.13, 0), (0.13, 0), (0.13, 0.22), (0, 0.32), (-0.13, 0.22)], 0.05, mat(0x120A06, 0.9), (0, -0.11, 0.42), 0.01)
    ball((0, -0.2, 0.55), 0.075, mat(0x3A6A9A, 0.6), (0.9, 1.3, 1))
    cyl((0, -0.32, 0.53), 0.025, 0.09, gold(), r2=0.003, rot=(HALF, 0, 0), n=10)
    leaf = mat(0x31532E, 0.85, vary=0.4)
    for i in range(9):
        a = -2.6 + i * 0.27
        ball((math.sin(a * 1.05 + 1.65) * 0.52, -0.14, -0.4 + 0.1 * math.cos(i * 2)), 0.09, leaf, (1.3, 0.4, 0.7))
    for x, z in ((-0.16, -1.15), (0.17, -0.95)):
        tube([(x, 0, -0.4), (x, 0, z)], 0.012, brass())
        ball((x, 0, z - 0.15), 0.075, w, (1, 1, 2.1))


def toolboard():
    box((0, 0.08, -0.25), (2.4, 0.06, 1.1), brick(0x6A5038, 0x5A422E, 0x2A1C12, w=2.4, h=0.18, gap=0.01, rough=0.8), 0.02)
    box((0, -0.12, 0.42), (2.4, 0.42, 0.06), wood(0x6A4426), 0.01)
    st, red = metal(0x8E95A0, 0.35), mat(0xA02A24, 0.4)
    box((-0.8, -0.12, 0.48), (0.7, 0.34, 0.3), red, 0.04)
    tube([(-1.0, -0.12, 0.78), (-0.95, -0.12, 0.92), (-0.65, -0.12, 0.92), (-0.6, -0.12, 0.78)], 0.025, st)
    for x, h, c in ((0.0, 0.36, 0x3A5A7A), (0.24, 0.28, 0xB08A3A), (0.46, 0.33, 0x4A6A4A)):
        cyl((x, -0.12, 0.48), 0.1, h, mat(c, 0.4), n=24)
    box((0.9, -0.12, 0.48), (0.4, 0.3, 0.22), mat(0x9A7A4A, 0.9), 0.02)
    y = -0.02
    tube([(-1.0, y, 0.2), (-1.0, y, -0.2)], 0.035, wood(0x7A4A24))
    box((-1.0, y, 0.18), (0.3, 0.09, 0.1), st, 0.02)
    tube([(-0.62, y, 0.2), (-0.62, y, -0.22)], 0.03, st)
    for z in (0.22, -0.24):
        ring((-0.62, y, z), 0.06, 0.028, st, (HALF, 0, 0))
    for s in (-1, 1):
        tube([(-0.26 + s * 0.02, y, 0.05), (-0.26 + s * 0.09, y, -0.24)], 0.026, red)
        tube([(-0.26 - s * 0.015, y, 0.05), (-0.26 - s * 0.035, y, 0.22)], 0.024, st)
    cut([(0.05, 0.25), (0.62, 0.12), (0.62, 0.02), (0.05, 0.0)], 0.02, st, (0, y, 0), 0.004)
    box((0.1, y, -0.06), (0.2, 0.07, 0.34), wood(0x7A4A24), 0.05)
    for i in range(5):
        ring((0.93, y - i * 0.01, -0.02 - i * 0.012), 0.2 + 0.012 * (i % 2), 0.028, mat(0xB0905A, 0.95), (HALF, 0, 0))


def window():
    fr = wood(0x5A3A24)
    arch = lambda w, h, e=0: [(-w, -1.2 - e), (w, -1.2 - e)] + [(w * math.cos(t), h + math.sin(t) * w) for t in [i / 24 * math.pi for i in range(25)]]
    cut(arch(0.74, 0.5, 0.06), 0.14, fr, (0, 0.05, 0), 0.03)
    cut(arch(0.62, 0.5), 0.04, glow(0x1C2C5C, 1.0), (0, -0.02, 0), 0.002)
    rnd = random.Random(4)
    x = -0.6
    while x < 0.56:
        w, h = rnd.uniform(0.13, 0.22), rnd.uniform(0.35, 0.95)
        w = min(w, 0.61 - x)
        box((x + w / 2, -0.05, -1.2), (w, 0.02, h), mat(0x0C1024, 0.9))
        for _ in range(4):
            box((x + rnd.uniform(0.03, w - 0.03), -0.065, -1.12 + rnd.uniform(0, h - 0.16)), (0.028, 0.01, 0.04), glow(0xFFC070, 3))
        x += w
    cyl((0, 0, 0), 0.17, 0.02, glow(0xF4F0DC, 2.6), n=48, rot=(HALF, 0, 0)).location = (0.24, -0.05, 0.62)
    for x in (-0.21, 0.21):
        box((x, -0.08, -1.2), (0.035, 0.05, 2.2), fr)
    for z in (-0.65, -0.1, 0.48):
        box((0, -0.08, z), (1.24, 0.05, 0.035), fr)
    box((0, -0.1, -1.38), (1.66, 0.32, 0.12), fr, 0.03)


# --- Standing ones, seen like the furniture ---------------------------------------------------------------
def statue():
    m = mat(0xCFC8B8, 0.55, bump=0.06, scale=5, vary=0.12)
    box((0, 0, 0), (1.15, 1.15, 0.2), m, 0.03)
    box((0, 0, 0.2), (0.86, 0.86, 1.6), m, 0.02)
    box((0, 0, 1.8), (1.1, 1.1, 0.16), m, 0.03)
    settle(made(cat, m), (0, 0, 1.96), 0.72)


def tank_parts(w, d, h, z, seed):
    rnd = random.Random(seed)
    box((0, 0, z), (w * 0.96, d * 0.9, 0.12), mat(0xC8B488, 0.95, bump=0.5, scale=30))
    for i in range(7):
        c = rnd.choice([0xE07060, 0xE0A050, 0xA060B0, 0x50A088])
        x, y = rnd.uniform(-w, w) * 0.4, rnd.uniform(-0.1, d * 0.3)
        for k in range(4):
            tube([(x, y, z + 0.1), (x + rnd.uniform(-0.12, 0.12), y, z + 0.25), (x + rnd.uniform(-0.2, 0.2), y, z + rnd.uniform(0.3, h * 0.55))], 0.035, mat(c, 0.7), 0.6)
    for i in range(6):
        settle(made(fish, mat(rnd.choice([0xF0902A, 0xE8C840, 0x6AB8E8, 0xE8E4DA]), 0.4), False), (rnd.uniform(-w, w) * 0.36, rnd.uniform(-0.15, 0.1), z + rnd.uniform(0.25, 0.7) * h), 0.17, rnd.uniform(-0.4, 0.4) + (math.pi if i % 2 else 0))


def tank():
    box((0, 0, 0), (2.5, 1.2, 0.3), wood(0x24160E), 0.03)
    box((0, 0, 0.3), (2.4, 1.1, 1.25), glass(0x4AB8E0, 0.16))
    box((0, 0.5, 0.3), (2.36, 0.02, 1.2), glow(0x1A6A90, 0.7))
    tank_parts(2.4, 1.1, 1.2, 0.32, 2)
    box((0, 0, 1.55), (2.5, 1.2, 0.2), wood(0x24160E), 0.03)
    light('AREA', (0, 0, 1.5), 0xA8E8FF, 60, 1.6, to=(0, 0, 0))


def tank_tall():
    lathe([(0, 0), (0.62, 0), (0.62, 0.3), (0.52, 0.4), (0, 0.4)], brass())
    lathe([(0, 0.4), (0.47, 0.4), (0.47, 2.9), (0, 2.9)], glass(0x4AB0F0, 0.17))
    cyl((0, 0, 0.42), 0.34, 2.4, glow(0x14406A, 0.35))
    for x, z, s in ((-0.12, 2.3, 1), (0.16, 1.6, 0.8), (-0.1, 1.0, 0.65)):
        lathe([(0.02, 0.2 * s), (0.13 * s, 0.17 * s), (0.2 * s, 0.05 * s), (0.17 * s, 0)], glow(0xA8D8FF, 1.6), (x, -0.36, z))
        for k in range(5):
            q = (k - 2) * 0.06 * s
            tube([(x + q, -0.36, z), (x + q * 1.4 + 0.03, -0.36, z - 0.2 * s), (x + q, -0.36, z - 0.45 * s)], 0.012, glow(0x8AC0FF, 1.2), 0.3)
    lathe([(0.52, 2.9), (0.6, 2.95), (0.6, 3.15), (0.3, 3.35), (0, 3.4)], brass())


def shelf():
    m = wood(0x4E2E1A)
    for s in (-1, 1):
        box((s * 0.8, 0, 0), (0.09, 0.6, 3.1), m, 0.01)
    box((0, 0.28, 0), (1.6, 0.05, 3.1), wood(0x2E1A0E))
    rnd = random.Random(8)
    for i in range(6):
        z = 0.12 + i * 0.59
        box((0, 0, z), (1.6, 0.6, 0.06), m, 0.01)
        x = -0.72
        while i < 5 and x < 0.66:
            if rnd.random() < 0.7:
                w, h = rnd.uniform(0.07, 0.13), rnd.uniform(0.3, 0.46)
                box((x + w / 2, -0.05, z + 0.06), (w, 0.38, h), leather(rnd.choice([0x5E2318, 0x24442C, 0x1C2F52, 0x6A4A20, 0x3A1E3A])), 0.012)
            else:
                w = rnd.uniform(0.28, 0.4)
                box((x + w / 2, -0.05, z + 0.06), (w, 0.42, 0.26), mat(rnd.choice([0x8A6A42, 0x4A5A6A]), 0.8), 0.02)
            x += w + 0.015


def indoor_tree():
    lathe([(0, 0), (0.42, 0), (0.6, 0.62), (0.66, 0.66), (0.62, 0.72), (0.52, 0.62), (0, 0.6)], mat(0x8A4A30, 0.8, bump=0.1))
    for turn in (0, 2.1, 4.0):
        model('tree_small_02', (0, 0, 0.55), height=2.9 - turn * 0.06, rot=turn)


# --- Gadget icons -----------------------------------------------------------------------------------------
def decoy():
    mouse(metal(0x9AA2B4, 0.3), True)


def smoke_bomb():
    ball((0, 0, 0.8), 0.78, mat(0x1C1826, 0.25))
    cyl((0.42, 0, 1.36), 0.2, 0.22, brass(), rot=(0, 0.55, 0))
    tube([(0.55, 0, 1.6), (0.7, 0, 1.85), (1.05, 0, 1.8)], 0.045, mat(0xB0905A, 0.9))
    ball((1.08, 0, 1.82), 0.1, glow(0xFFB040, 9))
    for x, z, r in ((-0.95, 0.35, 0.42), (-0.6, 0.15, 0.36), (0.9, 0.3, 0.4), (0.45, 0.1, 0.3), (-1.2, 0.75, 0.28)):
        ball((x, -0.35, z), r, mat(0x8A78B8, 1.0, bump=0.6, scale=3))


def emp():
    base = mat(0x23262F, 0.35, 0.7)
    cyl((0, 0, 0), 0.75, 0.35, base, bevel=0.06)
    for i in range(6):
        ring((0, 0, 0.5 + i * 0.13), 0.42 - i * 0.02, 0.055, metal(0xC87A3A, 0.25))
    cyl((0, 0, 0.35), 0.24, 1.0, base)
    ball((0, 0, 1.55), 0.3, glow(0x7AD8FF, 3))
    for a in (0.4, 2.5, 4.4):
        c, s = math.cos(a), math.sin(a)
        tube([(c * 0.3, s * 0.3, 1.6), (c * 0.6, s * 0.4, 1.9), (c * 0.7, s * 0.5, 1.55), (c * 1.05, s * 0.7, 1.8)], 0.035, glow(0xB8F0FF, 7), 0.4)


def treat():
    m = mat(0xC07A34, 0.8, bump=0.5, scale=14, vary=0.35)
    cut([(-0.95, 0), (-0.5, 0.42), (0.1, 0.44), (0.5, 0.14), (0.95, 0.46), (0.95, -0.46), (0.5, -0.14), (0.1, -0.44), (-0.5, -0.42)], 0.34, m, (0, 0, 0.6), 0.05)
    ball((-0.5, -0.18, 0.7), 0.06, mat(0x2A1408, 0.8))
    for x in (-0.12, 0.12, 0.36):
        tube([(x, -0.19, 0.78), (x + 0.07, -0.2, 0.6), (x, -0.19, 0.42)], 0.025, mat(0x6A3A14, 0.8))


def icon():
    """The game's icon: Leo's bow tie in front of the moon."""
    box((0, 3, -3), (9, 0.05, 9), glow(0x101A44, 0.7))
    cyl((0, 0, 0), 1.0, 0.05, glow(0xF6EDD0, 1.0), n=96, rot=(HALF, 0, 0)).location = (0, 1.2, 0)
    for x, z, r in ((-0.45, 0.62, 0.13), (0.3, -0.62, 0.17), (0.5, 0.6, 0.08), (-0.2, 0.78, 0.07), (-0.35, -0.72, 0.1)):
        cyl((0, 0, 0), r, 0.03, glow(0xD8CBA4, 0.85), n=48, rot=(HALF, 0, 0)).location = (x, 1.15, z)
    silk = mat(0xB01824, 0.38, bump=0.05, scale=60, vary=0.12)
    nu, nv = 40, 26
    for s in (-1, 1):
        vs = []
        for j in range(nv + 1):
            for i in range(nu + 1):
                u, v = i / nu, j / nv * 2 - 1
                tall = 0.17 + 0.42 * u ** 0.8 - 0.05 * max(0, u - 0.85) / 0.15
                fold = 0.09 * math.sin(v * 7.5) * (1 - u) ** 1.2
                belly = 0.2 * math.sin(min(1, u * 1.08) * math.pi) * (1 - v * v * 0.7)
                vs.append((s * (0.1 + u * 1.02), -belly - fold - 0.05, v * tall))
        fs = [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]
        mesh(vs, fs, silk, smooth=True).modifiers.new('s', 'SOLIDIFY').thickness = 0.05
    box((0, -0.16, -0.24), (0.36, 0.34, 0.48), silk, 0.13)
    for x in (-0.07, 0.06):
        tube([(x, -0.335, 0.2), (x * 1.3, -0.345, 0), (x, -0.335, -0.2)], 0.012, mat(0x6A0C14, 0.6))


FLAT = {
    'wd_aquarium': porthole, 'wd_fish': wheel, 'wd_lab': screen, 'wd_lair': stained_glass, 'wd_manor': painting_tall,
    'wd_museum': tapestry, 'wd_opera': swag, 'wd_rail': station_clock, 'wd_toy': cuckoo, 'wd_warehouse': toolboard, 'spr_window': window,
}  # fmt: skip
ROUND = {
    'spr_statue': statue, 'spr_tank': tank, 'spr_tanktall': tank_tall, 'spr_shelf': shelf, 'spr_tree': indoor_tree,
    'g_decoy': decoy, 'g_smoke': smoke_bomb, 'g_emp': emp, 'g_sardine': lambda: loot.tin('silver_sardine_tin'), 'g_treat': treat,
}  # fmt: skip


def face_on():
    bpy.context.view_layer.update()
    seen = bpy.context.evaluated_depsgraph_get()
    pts = [o.matrix_world @ Vector(c) for o in (o.evaluated_get(seen) for o in bpy.context.scene.objects if o.type == 'MESH') for c in o.bound_box]
    lo = [min(p[i] for p in pts) for i in range(3)]
    hi = [max(p[i] for p in pts) for i in range(3)]
    mid = Vector([(a + b) / 2 for a, b in zip(lo, hi)])
    half = max(hi[0] - lo[0], hi[2] - lo[2]) / 2
    camera((mid.x, lo[1] - half * 1.04 / math.tan(math.radians(6)), mid.z), tuple(mid), 12)
    light('AREA', (mid.x - 2.6, -3, mid.z + 2.8), 0xFFE0B8, 300, 1.4, to=tuple(mid))
    light('AREA', (mid.x + 3, -3, mid.z + 0.5), 0xAFC0FF, 80, 2.5, to=tuple(mid))


def main():
    args = [a for a in sys.argv[1:] if a != '--preview']
    kit.OUT = os.path.join(kit.ROOT, 'art', 'models')
    for name, build in {**FLAT, **ROUND, 'icon': icon}.items():
        if args and name not in args:
            continue
        kit.reset((0.2, 0.21, 0.27))
        build()
        if name == 'icon':
            camera((0, -11, 0), (0, 0, 0), 13.6)
            light('AREA', (-2.6, -4, 3.2), 0xFFE6C8, 420, 1.2, to=(0, 0, 0))
            light('AREA', (3, -3, -0.5), 0x9FB6FF, 90, 2, to=(0, 0, 0))
        else:
            face_on() if name in FLAT else loot.frame_up()
        del bpy.context.scene.camera['fov']
        kit.render(name, 480, 480, samples=80, alpha=True, exposure=0.1, scale=50 if '--preview' in sys.argv else 100, quality=88)
        print('done', name, flush=True)


if __name__ == '__main__':
    main()
