"""The picture on each heist's card: the place at night, from across the street. One function per level id,
rendered to art/plates/places/<id>.webp.

    python tools/plates/landmarks.py [--preview] [id ...]

Buildings stand on z = 0 with their front along y = 0, going back from there. Lengths are meters."""
import math
import os
import random
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
from kit import ball, box, brick, camera, cyl, glass, glow, light, mat, mesh, model, moon, ring, sky, tower, windows
from loot import cat, cut, cutstone, fish, gemstone, gold, lathe, mouse, silver, stone, tube, whale

HALF = math.pi / 2
WARM, COOL = 0xFFA24A, 0x8FC4FF


# --- Parts ------------------------------------------------------------------------------------------------
def limestone(c=0x9A927F):
    return brick(c, tuple_dark(c, 0.86), tuple_dark(c, 0.55), w=1.1, h=0.5, gap=0.012, rough=0.75, bump=0.25)


def bricks(c=0x74402F):
    return brick(c, tuple_dark(c, 0.78), tuple_dark(c, 0.45), w=0.5, h=0.17, gap=0.02, rough=0.85)


def gilt():
    return mat(0xD9A441, 0.42, 0.55, vary=0.15)


def tuple_dark(c, k):
    return sum(int(((c >> s) & 255) * k) << s for s in (16, 8, 0))


def slate(c=0x2C3346):
    return brick(c, tuple_dark(c, 0.8), tuple_dark(c, 0.5), w=0.5, h=0.3, gap=0.02, rough=0.5)


def trim(c=0xB3A88F):
    return mat(c, 0.6, bump=0.05, scale=3)


def pane(at, w, h, color=WARM, on=1.0, frame=None, bars=1, arch=False, turn=0.0):
    """A lit window in a wall that faces the street (or, turned, the side)."""
    c, s = math.cos(turn), math.sin(turn)
    f = frame or trim()
    spot = lambda dx, dy: (at[0] + dx * c - dy * s, at[1] + dx * s + dy * c)
    lit = glow(color, 1.15 * on) if on > 0.05 else mat(0x10131E, 0.1)
    box((*spot(0, -0.03), at[2] - 0.1), (w + 0.24, 0.16, h + 0.2), f, 0.02, turn)
    box((*spot(0, -0.1), at[2]), (w, 0.06, h), lit, 0, turn)
    if arch:
        o = cyl((0, 0, 0), w / 2 + 0.12, 0.16, f, rot=(HALF, 0, turn))
        o.location = (*spot(0, -0.03), at[2] + h)
        o = cyl((0, 0, 0), w / 2, 0.06, lit, rot=(HALF, 0, turn))
        o.location = (*spot(0, -0.1), at[2] + h)
    for i in range(bars):
        box((*spot(w * ((i + 1) / (bars + 1) - 0.5), -0.14), at[2]), (0.05, 0.05, h + (w / 2 if arch and bars == 1 else 0)), f, 0, turn)
    box((*spot(0, -0.14), at[2] + h * 0.55), (w, 0.05, 0.05), f, 0, turn)
    box((*spot(0, -0.12), at[2] - 0.16), (w + 0.4, 0.3, 0.1), f, 0.02, turn)


def block(x, w, d, h, m, floors=2, cols=4, y=0.0, color=WARM, lit=0.75, seed=1, wh=None, ww=None, arch=False, first=0.9, cornice=True, side=True, base=0.0):
    """A building's body with rows of windows on its front and its left side."""
    rnd = random.Random(seed)
    box((x, y + d / 2, base), (w, d, h), m)
    gap = (h - first) / floors
    wh, ww = wh or gap * 0.55, ww or min(1.1, w / cols * 0.5)
    for f in range(floors):
        z = base + first + f * gap
        for i in range(cols):
            on = rnd.uniform(0.5, 1.2) if rnd.random() < lit else 0
            pane((x + (i + 0.5 - cols / 2) * w / cols, y, z), ww, wh, color, on, arch=arch)
        n = max(1, round(d / (w / cols)))
        for i in range(n if side else 0):
            on = rnd.uniform(0.5, 1.0) if rnd.random() < lit * 0.8 else 0
            pane((x - w / 2, y + (i + 0.5) * d / n, z), ww, wh, color, on, arch=arch, turn=-HALF)
    if cornice:
        t = trim()
        box((x, y + d / 2, base + h - 0.05), (w + 0.5, d + 0.5, 0.22), t, 0.04)
        box((x, y + d / 2, base + h + 0.17), (w + 0.3, d + 0.3, 0.3), t, 0.03)
        box((x, y + d / 2, base), (w + 0.2, d + 0.2, 0.45), t, 0.03)


def gable(x, y, z, w, d, h, m, over=0.3, wall=None):
    """A pitched roof whose end faces the street."""
    w2, y0, y1 = w / 2 + over, y - over, y + d + over
    mesh([(x - w2, y0, z), (x + w2, y0, z), (x + w2, y1, z), (x - w2, y1, z), (x, y0, z + h), (x, y1, z + h)], [(0, 3, 5, 4), (1, 4, 5, 2), (2, 5, 3), (3, 0, 1, 2)], m)
    mesh([(x - w2 + 0.25, y0 + 0.2, z), (x + w2 - 0.25, y0 + 0.2, z), (x, y0 + 0.2, z + h - 0.25), (x - w2, y0 + 0.21, z), (x + w2, y0 + 0.21, z), (x, y0 + 0.21, z + h)], [(0, 1, 2), (3, 4, 5)], wall or trim())


def hip(x, y, z, w, d, h, m, flat=0.45):
    """A roof sloping in from all four sides."""
    a, b, c, e = w / 2 + 0.3, d / 2 + 0.3, w / 2 * flat, d / 2 * flat * 0.6
    cy = y + d / 2
    mesh([(x - a, cy - b, z), (x + a, cy - b, z), (x + a, cy + b, z), (x - a, cy + b, z), (x - c, cy - e, z + h), (x + c, cy - e, z + h), (x + c, cy + e, z + h), (x - c, cy + e, z + h)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], m)


def column(x, y, z, h, m, r=0.3):
    box((x, y, z), (r * 2.8, r * 2.8, 0.18), m, 0.02)
    lathe([(r * 1.25, 0.18), (r * 1.2, 0.32), (r, 0.4), (r * 0.98, h * 0.4), (r * 0.84, h - 0.42), (r * 1.05, h - 0.36), (r * 1.3, h - 0.18), (0, h - 0.18)], m, (x, y, z), n=24)
    box((x, y, z + h - 0.18), (r * 2.8, r * 2.8, 0.18), m, 0.02)


def steps(x, w, n, m, y=0.0, run=0.36, rise=0.17):
    for i in range(n):
        box((x, y - run * (n - i) / 2, i * rise), (w + (n - i) * 0.3, run * (n - i), rise), m, 0.015)


def temple(w=11, h=5.4, cols=6, m=None, d=7, door=WARM, emblem=None, tall=1.8, r=0.34):
    """A museum or a bank: a flight of steps, a row of columns, and a pediment."""
    m = m or trim(0xA79C84)
    steps(0, w * 0.8, 6, m, -1.9)
    box((0, d / 2 - 1, 0), (w + 0.6, d + 2.2, 1.02), limestone())
    box((0, d / 2 + 0.6, 1.0), (w * 0.94, d - 1.2, h), limestone())
    for i in range(cols):
        column((i / (cols - 1) - 0.5) * (w - 1.0), -1.35, 1.02, h, m, r)
    for i in range(cols - 1):
        x = ((i + 0.5) / (cols - 1) - 0.5) * (w - 1.0)
        if abs(x) > 0.9:
            pane((x, 0, 2.2), 0.85, 2.4, door, 0.9)
    pane((0, 0, 1.12), 1.9, 3.2, door, 1.5, bars=1)
    for i in range(3):
        pane((-w * 0.47, 1.3 + i * 1.8, 2.2), 0.8, 2.2, door, 0.6, turn=-HALF)
    box((0, d / 2 - 0.9, 1.02 + h), (w + 0.5, d + 1.9, 0.55), m, 0.03)
    box((0, d / 2 - 0.9, 1.57 + h), (w + 0.9, d + 2.3, 0.2), m, 0.03)
    gable(0, -1.85, 1.77 + h, w + 0.5, d + 1.8, tall, slate(), 0.2, m)
    light('AREA', (0, -0.85, 1.02 + h - 0.1), 0xFFC98A, 260, 3, to=(0, -1.0, 0))
    if emblem:
        emblem(0, -2.15, 1.77 + h + tall * 0.4)
    return 1.77 + h


def medallion(r=0.6, face='cat'):
    def put(x, y, z):
        lathe([(0, 0.06), (r * 0.84, 0.06), (r * 0.88, 0.14), (r, 0.14), (r, 0)], gilt(), (x, y, z), rot=(HALF, 0, 0))
        k = r * 0.95
        if face == 'cat':
            cut([(-0.42 * k, 0.5 * k), (-0.2 * k, 0.3 * k), (0.2 * k, 0.3 * k), (0.42 * k, 0.5 * k), (0.45 * k, 0), (0.25 * k, -0.4 * k), (-0.25 * k, -0.4 * k), (-0.45 * k, 0)], 0.1, gilt(), (x, y - 0.1, z), 0.02)
    return put


def dome(x, y, z, r, m, tip=True, ribs=0, squash=1.0):
    lathe([(r * math.cos(a), r * squash * math.sin(a)) for a in [i / 24 * HALF for i in range(25)]], m, (x, y, z))
    for i in range(ribs):
        a = i / ribs * math.tau
        tube([(x + math.cos(a) * r * 1.01 * math.cos(q), y + math.sin(a) * r * 1.01 * math.cos(q), z + r * squash * 1.01 * math.sin(q)) for q in [j / 6 * HALF for j in range(7)]], 0.05, trim())
    if tip:
        cyl((x, y, z + r * squash - 0.05), r * 0.16, r * 0.3, trim(), n=16)
        cyl((x, y, z + r * squash * 1.25), r * 0.1, r * 0.6, gold(), r2=0.01, n=12)


def dial(x, y, z, r, color=0xFFF0C8, power=1.8, turn=0.0):
    c, s = math.cos(turn), math.sin(turn)
    iron = mat(0x1A1820, 0.5)
    def flat(o, dy):
        o.location = (x + dy * s, y - dy * c, z)
        return o
    flat(cyl((0, 0, 0), r, 0.06, glow(color, power), n=64, rot=(HALF, 0, turn)), 0.03)
    flat(ring((0, 0, 0), r, r * 0.07, gold(), (HALF, 0, turn)), 0.05)
    for i in range(12):
        a = i / 12 * math.tau
        o = box((0, 0, 0), (r * 0.06, 0.05, r * (0.2 if i % 3 == 0 else 0.12)), iron)
        o.rotation_euler = (0, a, turn)
        q = r * 0.82
        o.location = (x + math.sin(a) * q * c + 0.08 * s, y + math.sin(a) * q * s - 0.08 * c, z + math.cos(a) * q)
    for a, l in ((0.0, 0.72), (-1.0, 0.5)):
        o = box((0, 0, 0), (r * 0.08, 0.05, r * l), iron)
        o.rotation_euler = (0, a, turn)
        q = r * l * 0.45
        o.location = (x + math.sin(a) * q * c + 0.1 * s, y + math.sin(a) * q * s - 0.1 * c, z + math.cos(a) * q)


def lettering(text, x, y, z, size, m, depth=0.06):
    d = bpy.data.curves.new('sign', 'FONT')
    d.body, d.size, d.extrude = text, size, depth
    d.align_x, d.align_y = 'CENTER', 'CENTER'
    o = bpy.data.objects.new('sign', d)
    o.location, o.rotation_euler = (x, y, z), (HALF, 0, 0)
    bpy.context.collection.objects.link(o)
    d.materials.append(m)
    return o


def flag(x, y, z, h, color):
    cyl((x, y, z), 0.05, h, silver(), n=12)
    cut([(0, 0), (1.3, 0.12), (1.3, 0.85), (0, 0.75)], 0.03, mat(color, 0.8), (x + 0.03, y, z + h - 0.85), 0.01)


def lamp(x, y, h=3.6, power=170):
    model('street_lamp_01', (x, y, 0), height=h)
    ball((x, y, h * 0.86), 0.13, glow(0xFFCF8A, 14))
    light('POINT', (x, y - 0.3, h * 0.84), 0xFFB765, power, 0.2)


def tree(x, y, h=3.4):
    model('tree_small_02', (x, y, 0), height=h, rot=x * 3.1)


def shrub(x, y, h=0.8):
    model('shrub_02', (x, y, 0), height=h, rot=x * 2.3 + y)


def cypress(x, y, h=4.0):
    leaf = mat(0x1E3A26, 0.9, bump=0.8, scale=5, vary=0.5)
    lathe([(0, 0.2), (h * 0.13, h * 0.12), (h * 0.15, h * 0.35), (h * 0.1, h * 0.7), (0, h)], leaf, (x, y, 0), n=20)
    cyl((x, y, 0), 0.08, 0.4, mat(0x3A2818, 0.9), n=10)


def crag(at, r, seed=1, m=None):
    """A rocky hill; returns nothing, stand things on its top at about r * 0.62."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=r, location=at)
    o = bpy.context.object
    rnd = random.Random(seed)
    dirs = [(rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-0.6, 0.5), rnd.uniform(0.6, 0.85)) for _ in range(50)]
    for v in o.data.vertices:
        d = v.co.normalized()
        k = 1.0
        for x, y, z, q in dirs:
            n = math.sqrt(x * x + y * y + z * z)
            e = (d.x * x + d.y * y + d.z * z) / n
            if e > 0.2:
                k = min(k, q / e + 0.12)
        v.co = d * r * k
        v.co.z = min(v.co.z, r * 0.62)
    kit._add(o, m or mat(0x3B3A42, 0.9, bump=0.8, scale=0.8, vary=0.5))


# --- Settings ---------------------------------------------------------------------------------------------
def street(wet=0.3, color=0x4A4A56):
    box((0, 10, -0.2), (90, 90, 0.2), brick(color, tuple_dark(color, 0.75), tuple_dark(color, 0.3), w=0.42, h=0.3, gap=0.03, rough=wet, bump=0.7))
    box((0, 6.5, -0.05), (34, 17.5, 0.15), brick(0x77727A, 0x67636C, 0x302E36, w=1.0, h=1.0, gap=0.015, rough=0.5))


def garden():
    box((0, 10, -0.2), (90, 90, 0.2), mat(0x24402A, 0.95, bump=0.8, scale=3, vary=0.6))
    box((0, -6, -0.1), (3.0, 13, 0.13), brick(0x8A8272, 0x746C60, 0x35312C, w=0.6, h=0.5, gap=0.03, rough=0.7))


def water(z=-0.5, color=0x0C2436):
    m, b = kit._bsdf('water')
    t = m.node_tree
    b.inputs['Base Color'].default_value = kit.rgb(color)
    b.inputs['Roughness'].default_value = 0.08
    n = t.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 0.9
    n.inputs['Detail'].default_value = 5
    co = t.nodes.new('ShaderNodeTexCoord')
    t.links.new(co.outputs['Object'], n.inputs['Vector'])
    p = t.nodes.new('ShaderNodeBump')
    p.inputs['Strength'].default_value = 0.35
    t.links.new(n.outputs[0], p.inputs['Height'])
    t.links.new(p.outputs[0], b.inputs['Normal'])
    mesh([(-300, -60, z), (300, -60, z), (300, 500, z), (-300, 500, z)], [(0, 1, 2, 3)], m)


def night(seed, town=True, moon_at=(0.30, 1, 0.32), size=9.0, low=0x3A4A8E, tint=0x9DB4FF):
    moon_at = (moon_at[0], 1, moon_at[2] * 0.86)
    sky(low=low, high=0x080C28, moon_dir=moon_at, halo=0.45)
    moon(moon_at, size, 1.7)
    if town:
        rnd = random.Random(seed)
        mats = [windows(i, warm=i % 3 != 2, lit=0.3, bright=1.6) for i in range(4)]
        roof = kit.mat(0x232840, 0.8)
        for i in range(26):
            y = 34 + (i % 3) * 16
            w = rnd.uniform(6, 10)
            tower(-60 + i * 4.8 + rnd.uniform(-1, 1), y, -1, w, w, rnd.uniform(7, 15) + (i % 3) * 5, rnd.choice(mats), roof, rnd.choice([0, 1, 1, 2, 3, 4]), rnd)
    for l in (light('SUN', (0, 0, 10), tint, 1.4, 0.05, to=(-4, -5, 7)), light('AREA', (-9, -13, 9), 0xB9C6FF, 1700, 7, to=(0, 2, 3))):
        l.visible_camera = l.visible_glossy = False  # moonlight, but no white glare on the wet street


def shoot(at=(-7.2, -16.5, 3.0), to=(0, 2, 3.9), fov=33, up=0.0):
    c = camera((at[0], at[1], at[2] + up), to, fov)
    del c['fov']


# --- The places -------------------------------------------------------------------------------------------
def corner_gallery():
    street()
    night(1)
    block(0, 7, 6, 7.4, bricks(0x6E4436), 2, 3, first=3.7, seed=3)
    hip(0, 0, 7.85, 7, 6, 1.9, slate())
    box((0, -0.08, 0.1), (6.8, 0.2, 3.1), mat(0x16342E, 0.35), 0.03)
    for x in (-2.1, 2.1):
        pane((x, -0.16, 0.8), 2.1, 1.9, WARM, 1.3, mat(0x16342E, 0.35), 2)
        box((x, -0.36, 1.2), (0.9, 0.06, 0.75), gold(), 0.02)
        box((x, -0.41, 1.29), (0.72, 0.04, 0.56), mat(0x4A6A9A if x < 0 else 0x8A3A3A, 0.6))
    pane((0, -0.16, 0.15), 1.0, 2.5, WARM, 1.0, mat(0x16342E, 0.35), 0)
    for i in range(12):
        x = -3.3 + i * 0.6
        mesh([(x, -0.2, 3.5), (x + 0.6, -0.2, 3.5), (x + 0.6, -1.5, 2.95), (x, -1.5, 2.95), (x + 0.6, -1.5, 2.72), (x, -1.5, 2.72)], [(0, 1, 2, 3), (3, 2, 4, 5)], mat(0xD9CBB0 if i % 2 else 0x7E2430, 0.85))
    lettering('GALLERY', 0, -0.3, 3.95, 0.66, glow(0xFFD27A, 2.5))
    lamp(-4.6, -2.6)
    tree(4.9, -1.0, 3.6)
    shoot(at=(-6.6, -14.5, 2.6), to=(0.2, 1.5, 4.2))


def coin_museum():
    street()
    night(2, moon_at=(0.52, 1, 0.42))
    temple(10, 4.6, 6, emblem=medallion(0.62))
    lamp(-5.9, -4.2)
    lamp(5.9, -4.2)
    shrub(-5.4, -1.6, 1.0)
    shrub(5.4, -1.6, 1.0)
    shoot(at=(-7.4, -16.5, 2.7), to=(0, 0, 4.0))


def clocktower():
    street()
    night(3, moon_at=(0.42, 1, 0.5))
    m = limestone(0x857C70)
    block(0, 9, 6, 4.4, m, 1, 5, arch=True, seed=2, first=1.0, wh=1.8)
    block(0, 4.2, 4.2, 10.5, m, 1, 1, y=0.4, first=5.3, cornice=False, seed=5, arch=True, wh=1.0, lit=1)
    for s in (-1, 1):
        for y in (0.4, 4.6):
            box((s * 2.1, y, 0), (0.6, 0.6, 11), trim(), 0.03)
            cyl((s * 2.1, y, 11), 0.42, 1.8, slate(), r2=0.01, n=4, rot=(0, 0, math.pi / 4))
    box((0, 2.5, 10.4), (4.9, 4.9, 0.35), trim(), 0.04)
    dial(0, 0.36, 8.9, 1.35)
    dial(-2.14, 2.5, 8.9, 1.35, turn=-HALF)
    cyl((0, 2.5, 10.7), 3.0, 3.4, slate(0x24504A), r2=0.05, n=4, rot=(0, 0, math.pi / 4))
    cyl((0, 2.5, 13.8), 0.06, 1.6, gold(), n=8)
    lamp(-5.4, -2.8)
    shrub(4.2, -1.0, 1.1)
    shoot(at=(-8, -21, 2.6), to=(0, 1.5, 6.6), fov=38)


def pawnbroker():
    street()
    night(4, moon_at=(0.46, 1, 0.5))
    block(0, 6.6, 6, 9.6, bricks(0x5E3A34), 3, 3, first=3.2, seed=4)
    block(0.4, 4.6, 4.2, 2.9, mat(0x34303E, 0.5), 1, 3, y=0.9, first=0.5, wh=1.9, ww=1.2, lit=1, base=10.0, side=True)
    cypress(-2.6, 0.8, 0.1)
    box((0, -0.1, 0.1), (6.2, 0.2, 2.8), mat(0x2A1A34, 0.35), 0.03)
    for x in (-1.9, 1.9):
        pane((x, -0.18, 0.7), 1.8, 1.8, WARM, 1.2, mat(0x2A1A34, 0.35), 2)
    pane((0, -0.18, 0.15), 0.95, 2.3, WARM, 0.7, mat(0x2A1A34, 0.35), 0)
    iron = mat(0x1B1C24, 0.5, 0.8)
    tube([(-3.2, -0.1, 4.0), (-3.2, -1.3, 4.0)], 0.05, iron)
    for x, z in ((-3.45, 3.45), (-2.95, 3.45), (-3.2, 3.05)):
        ball((x, -1.25, z), 0.23, gold())
        cyl((x, -1.25, z + 0.2), 0.02, 3.95 - z, iron, n=8)
    for z in (4.6, 6.8, 9.0):
        box((1.6, -0.75, z - 0.6), (2.8, 1.2, 0.06), iron)
        for i in range(8):
            cyl((0.25 + i * 0.385, -1.32, z - 0.55), 0.018, 0.75, iron, n=6)
        box((1.6, -1.32, z + 0.2), (2.8, 0.04, 0.04), iron)
    for z in (4.0, 6.2):
        for s in (-0.18, 0.18):
            tube([(0.5 + s, -1.0, z), (2.6 + s, -1.0, z + 2.2)], 0.025, iron)
    lettering('PAWN', 0, -0.3, 3.05, 0.6, glow(0xFF5AA0, 5))
    lamp(4.6, -2.8)
    shoot(at=(-7.4, -20, 2.8), to=(0, 1.5, 6.4), fov=39)


def opera_house():
    street(0.18)
    night(5, moon_at=(0.6, 1, 0.45))
    m = limestone(0xA08E72)
    block(0, 13, 8, 6.6, m, 1, 7, first=1.6, wh=2.2, ww=1.0, arch=True, lit=1, seed=1)
    steps(0, 11, 5, trim(), 0)
    for i in range(8):
        column(-5.6 + i * 1.6, -0.55, 0.9, 5.2, trim(0xB6A684), 0.24)
    box((0, -0.45, 6.05), (13, 0.9, 0.5), trim(), 0.04)
    for x in (-4, 0, 4):
        cut([(-0.55, 0), (0.55, 0), (0.55, -2.8), (0, -3.3), (-0.55, -2.8)], 0.04, mat(0x8A1A28, 0.9), (x, -0.95, 5.7), 0.01)
        ring((x, -1.0, 4.6), 0.25, 0.05, gold(), (HALF, 0, 0))
    block(0, 9, 6, 1.6, m, 1, 5, y=1.2, first=0.4, wh=0.8, base=7.0, lit=1)
    dome(0, 4.2, 8.9, 3.4, mat(0x2F6A5C, 0.45, 0.5, vary=0.4), ribs=12, squash=0.75)
    for s in (-1, 1):
        cyl((s * 6, 0.5, 7.0), 0.4, 0.7, trim(), n=16)
        ball((s * 6, 0.5, 8.0), 0.38, gold())
    light('AREA', (0, -4, 0.6), 0xFFB45E, 420, 5, to=(0, 0, 5))
    lamp(-7.6, -3.4)
    lamp(7.6, -3.4)
    shoot(at=(-9.5, -21, 2.8), to=(0, 1, 5.0), fov=36)


def natural_history():
    street()
    night(6, moon_at=(0.55, 1, 0.5))
    top = temple(9.5, 5.6, 4, tall=2.0)
    m = limestone()
    for s in (-1, 1):
        block(s * 7.8, 5.6, 6, 5.4, m, 2, 3, y=0.6, seed=6 + s)
        cyl((s * 5.2, 1.0, 0), 1.0, top + 1.4, m, n=8)
        cyl((s * 5.2, 1.0, top + 1.4), 1.2, 2.2, slate(0x2F5A52), r2=0.02, n=8)
    bone = mat(0xD8CBA8, 0.7)
    # The founder's fossil, on the lawn.
    spine = [(-2.4, 1.0), (-1.4, 1.5), (-0.2, 1.7), (0.9, 1.5), (1.5, 2.2), (1.9, 2.9)]
    tube([(x - 5.2, -4.2, z) for x, z in spine], 0.1, bone)
    for i in range(7):
        x = -1.2 + i * 0.32
        for s in (-1, 1):
            tube([(x - 5.2, -4.2, 1.65), (x - 5.2, -4.2 + s * 0.5, 1.3), (x - 5.1, -4.2 + s * 0.3, 0.85)], 0.045, bone)
    ball((-3.05, -4.2, 3.0), 0.3, bone, (1.5, 0.8, 0.7))
    for x in (-6.3, -4.5):
        for s in (-0.3, 0.3):
            tube([(x, -4.2 + s, 1.35), (x + 0.2, -4.2 + s, 0.8), (x, -4.2 + s, 0.25)], 0.07, bone)
    box((-5.2, -4.2, 0), (4.6, 1.6, 0.28), limestone(0x6A645C), 0.03)
    light('SPOT', (-5.2, -7, 0.3), 0xFFD8A0, 420, 0.2, to=(-5, -4, 1.8), spot=1.2)
    lamp(3.8, -5.0)
    shoot(at=(-9, -20, 2.7), to=(-0.2, 0, 4.9), fov=36)


def egyptian_wing():
    street()
    night(7, moon_at=(0.5, 1, 0.5), low=0x4A4A86)
    sand = brick(0xB08F5C, 0x9C7D4E, 0x5A4529, w=1.2, h=0.55, gap=0.015, rough=0.85, bump=0.3)
    for s in (-1, 1):
        x = s * 3.6
        mesh([(x - 2.3, 0, 0), (x + 2.3, 0, 0), (x + 2.3, 2.6, 0), (x - 2.3, 2.6, 0), (x - 1.8, 0.4, 6.6), (x + 1.8, 0.4, 6.6), (x + 1.8, 2.2, 6.6), (x - 1.8, 2.2, 6.6)], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], sand)
        box((x, 1.3, 6.6), (4.1, 2.3, 0.4), sand, 0.08)
        for j in range(3):
            cut([(-0.3, 0), (0.3, 0), (0.3, 0.7), (0.12, 0.9), (0.25, 1.35), (-0.25, 1.35), (-0.12, 0.9), (-0.3, 0.7)], 0.05, mat((0x2A7A8A, 0xA8442A, 0xC89A3A)[j], 0.7), (x - 1.1 + j * 1.1, 0.14, 2.8), 0.01, (-0.06, 0, 0))
        # Obelisks and seated cats.
        cyl((s * 6.9, -2.4, 0), 0.62, 5.6, sand, r2=0.36, n=4, rot=(0, 0, math.pi / 4))
        cyl((s * 6.9, -2.4, 5.6), 0.37, 0.6, gold(), r2=0.01, n=4, rot=(0, 0, math.pi / 4))
    box((0, 1.2, 4.0), (3.2, 1.8, 0.9), sand, 0.05)
    pane((0, 0.9, 0.1), 2.0, 3.7, 0xFFC05A, 1.3, sand)
    m = glass(0x9FD8E8, 0.3)
    mesh([(-7, 5, 0), (7, 5, 0), (7, 17, 0), (-7, 17, 0), (0, 11, 14)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], m)
    light('POINT', (0, 11, 8), 0xFFC878, 2600, 1)
    steps(0, 4, 3, sand, 0)
    for s in (-1, 1):
        settle(made(cat, mat(0x34343E, 0.4)), (s * 2.1, -2.4, 0), 0.95)
    light('AREA', (0, -5, 0.4), 0xFFB45E, 520, 5, to=(0, 1, 4))
    shoot(at=(-8.6, -18.5, 2.6), to=(0, 1, 4.2), fov=36)


def settle(objects, at, scale=1.0, turn=0.0):
    """Moves a finished model (from loot.py) into place."""
    root = bpy.data.objects.new('root', None)
    bpy.context.collection.objects.link(root)
    for o in objects:
        if o.parent is None:
            o.parent = root
    root.location, root.scale, root.rotation_euler = at, (scale, scale, scale), (0, 0, turn)


def made(f, *a, **k):
    before = set(bpy.data.objects)
    f(*a, **k)
    return [o for o in bpy.data.objects if o not in before]


def modern_art():
    street(0.2, 0x55555E)
    night(8, moon_at=(0.55, 1, 0.42))
    w = mat(0xC9C8C4, 0.55, bump=0.02)
    box((-0.5, 4, 0), (10, 7, 3.2), w, 0.03)
    box((1.6, 3.2, 3.2), (9.5, 7.6, 2.8), mat(0x3A3D48, 0.4), 0.03)
    box((-1.8, 4, 6.0), (6, 6, 2.6), w, 0.03)
    for x, z, a, b in ((-2.4, 0.3, 4.6, 2.5), (2.4, 0.3, 3.0, 2.5)):
        pane((x, 0.45, z), a, b, 0xFFE0B0, 1.3, mat(0x16161C, 0.4), 3)
    pane((3.4, -0.62, 3.7), 5.0, 1.8, 0xFFE0B0, 1.0, mat(0x16161C, 0.4), 4)
    pane((-2.6, 0.98, 6.5), 1.6, 1.6, 0x9AD0FF, 1.0, mat(0x16161C, 0.4), 0)
    red = mat(0xC02A22, 0.35)
    for i in range(4):
        a = i * 0.8
        box((-5.6, -3.0, 0.4 + i * 0.85), (2.3 - i * 0.3, 0.3, 0.55), red, 0.03, a, (0.2 * i, 0.15))
    ring((-5.6, -3.0, 4.3), 0.7, 0.13, red, (HALF, 0, 0.6))
    light('SPOT', (-6.5, -6, 0.2), 0xFFF0E0, 500, 0.2, to=(-5.6, -3, 2.4), spot=1.1)
    lettering('MODERN', 2.2, -0.68, 3.42, 0.5, glow(0xFFFFFF, 2.5))
    lamp(6.4, -3.5)
    shoot(at=(-8.6, -18, 2.5), to=(0, 1, 3.9))


def gem_hall():
    street(0.15)
    night(9, moon_at=(0.55, 1, 0.45))
    m = limestone(0x8E8C9A)
    block(0, 11, 7, 4.8, m, 1, 5, first=1.2, wh=2.2, ww=1.0, color=0xA8D8FF, lit=1, arch=True)
    pane((0, -0.2, 0.2), 1.8, 3.2, 0xD0ECFF, 1.4)
    steps(0, 4, 3, trim(), 0)
    cyl((0, 3.5, 5.0), 3.1, 0.8, trim(), n=10)
    cutstone((0, 3.5, 6.6), 3.1, gemstone(0x4A9AE8, 1.4))
    light('POINT', (0, 3.5, 6.8), 0xBFE4FF, 160, 0.8)
    light('AREA', (0, 3.0, 5.9), 0x9AD0FF, 160, 3, to=(0, 3.5, 9))
    for s in (-1, 1):
        cutstone((s * 4.6, -2.4, 1.6), 0.7, stone('sapphire' if s < 0 else 'ruby'))
        cyl((s * 4.6, -2.4, 0), 0.5, 0.95, trim(), r2=0.36, n=8)
        light('POINT', (s * 4.6, -3.2, 0.5), 0xFFFFFF, 60, 0.2)
        shrub(s * 6.6, -1.2, 1.2)
    shoot(at=(-7.8, -18, 2.6), to=(0, 1, 4.6), fov=34)


def planetarium():
    street(0.2)
    night(10, moon_at=(0.6, 1, 0.5))
    box((0, 4, 0), (13, 8, 2.6), limestone(0x77788A), 0.03)
    for i in range(7):
        pane((-5.2 + i * 1.73, 0, 0.6), 1.1, 1.5, 0xA8C8FF, 1.0)
    pane((0, -0.05, 0.1), 1.8, 2.2, 0xFFE0B0, 1.4)
    box((0, 4, 2.6), (13.4, 8.4, 0.25), trim(), 0.04)
    d = mat(0x3C4A78, 0.3, 0.6, vary=0.2)
    ball((0, 4.2, 5.7), 3.3, d)
    for t in (0, 0.6, 1.2, 1.8, 2.4):
        ring((0, 4.2, 5.7), 3.32, 0.04, gold(), (HALF, 0, t))
    o = ring((0, 4.2, 5.7), 4.7, 0.13, gold(), (0.35, 0.2, 0))
    ring((0, 4.2, 5.7), 5.2, 0.05, glow(0x9AC8FF, 3), (0.35, 0.2, 0))
    for a, r, c in ((2.5, 0.34, 0xE08A4A), (-0.5, 0.26, 0x6AC0E0)):
        ball((math.cos(a) * 4.7, 4.2 + math.sin(a) * 4.5, 5.7 + math.sin(a) * 1.6 - math.cos(a) * 0.9), r, mat(c, 0.5))
    for s in (-1, 1):
        shrub(s * 5.4, -1.2, 1.1)
        light('SPOT', (s * 5.8, -1.6, 0.4), 0x8FB4FF, 900, 0.3, to=(0, 4, 6), spot=0.9)
    lamp(-6.9, -3.6)
    shoot(at=(-8.2, -18.5, 2.5), to=(0, 1.5, 4.5), fov=36)


def mansion():
    garden()
    night(11, town=False, moon_at=(0.42, 1, 0.42))
    m = bricks(0x6A4A44)
    block(0, 8, 6, 5.4, m, 2, 4, seed=3)
    hip(0, 0, 5.8, 8, 6, 2.6, slate(), 0.5)
    for s in (-1, 1):
        block(s * 5.6, 4.2, 7, 5.6, m, 2, 2, y=-1.2, seed=8 + s)
        gable(s * 5.6, -1.2, 6.0, 4.2, 7, 2.6, slate(), wall=m)
        pane((s * 5.6, -1.35, 6.6), 0.7, 0.9, WARM, 0.8, arch=True)
        box((s * 3.2, 3.4, 5.6), (0.8, 0.8, 4.0), m)
        cypress(s * 8.6, -2.4, 5)
        cypress(s * 2.6, -5.4, 2.4)
        shrub(s * 4.4, -3.4, 0.9)
    for x in (-1.3, 1.3):
        column(x, -1.1, 0.3, 2.9, trim(), 0.2)
    box((0, -0.6, 3.2), (3.4, 1.6, 0.35), trim(), 0.03)
    pane((0, -0.08, 0.35), 1.3, 2.4, WARM, 1.5)
    steps(0, 2.6, 2, trim(), -1.4)
    light('POINT', (0, -1.6, 2.6), 0xFFB765, 160, 0.2)
    shoot(at=(-7.6, -20, 3.2), to=(0, 0, 4.2), fov=33)


def sky_garden():
    street()
    night(12, moon_at=(0.45, 1, 0.42))
    light('SUN', (0, 0, 10), 0x9DB4FF, 0.6, 0.05, to=(-4, -5, 7))
    block(0, 10, 7, 6.2, mat(0x4A5468, 0.3, 0.2), 3, 6, first=0.5, ww=1.3, seed=12, color=0xFFD9A0)
    fr, g = trim(0xD8D8D0), glass(0xBFE8D8, 0.16)
    box((0, 3.4, 6.7), (8.4, 5.2, 0.4), mat(0x3A2A1C, 0.9))
    box((0, 3.4, 6.9), (8.0, 4.8, 2.6), g)
    v = [(-4, 1.0, 9.5), (4, 1.0, 9.5), (4, 5.8, 9.5), (-4, 5.8, 9.5), (-4, 3.4, 11.4), (4, 3.4, 11.4)]
    mesh(v, [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], g)
    for i in range(9):
        x = -4 + i
        for y in (1.0, 5.8):
            cyl((x, y, 6.9), 0.05, 2.6, fr, n=8)
        tube([(x, 1.0, 9.5), (x, 3.4, 11.4), (x, 3.4, 11.4), (x, 5.8, 9.5)], 0.045, fr)
    for z in (6.95, 8.2, 9.5):
        box((0, 1.0, z), (8, 0.08, 0.08), fr)
    box((0, 3.4, 11.36), (8, 0.1, 0.12), fr)
    for x, y, h in ((-2.9, 3.0, 2.9), (-1.0, 4.0, 3.6), (1.2, 2.8, 3.0), (3.0, 4.0, 3.2)):
        model('tree_small_02', (x, y, 6.9), height=h, rot=x)
    for i in range(7):
        model('shrub_02', (-3.4 + i * 1.1, 1.7, 7.0), height=0.8, rot=i)
    light('POINT', (-2, 2.2, 9.0), 0xFFE0A0, 420, 0.4)
    light('POINT', (2, 2.2, 9.0), 0xFFE0A0, 420, 0.4)
    shoot(at=(-9, -19, 6.0), to=(0, 1.5, 6.4), fov=36)


def glass_tower():
    street(0.15)
    night(13, moon_at=(0.4, 1, 0.55))
    m = windows(6, warm=False, lit=0.72, bright=2.4)
    for i, (w, h, z) in enumerate(((7, 13, 0), (5.6, 6, 13), (4, 3.4, 19))):
        box((0, 4, z), (w, w, h), mat(0x1E3048, 0.08, 0.6))
        rnd = random.Random(i)
        n, rows = int(w / 0.95), int(h / 1.0)
        for r in range(rows):
            for c in range(n):
                on = rnd.random()
                lit = glow(rnd.choice([0xBFE0FF, 0xFFDFA8, 0x9ACBFF]), 1.7) if on < 0.55 else mat(0x35506E, 0.05, 0.8)
                box(((c + 0.5 - n / 2) * w / n, 4 - w / 2 - 0.02, z + 0.12 + r), (w / n - 0.1, 0.05, 0.84), lit)
                lit = glow(rnd.choice([0xBFE0FF, 0xFFDFA8]), 1.3) if rnd.random() < 0.45 else mat(0x35506E, 0.05, 0.8)
                box((-w / 2 - 0.02, 4 + (c + 0.5 - n / 2) * w / n, z + 0.12 + r), (0.05, w / n - 0.1, 0.84), lit)
    cyl((0, 4, 22.4), 0.12, 5, silver(), r2=0.02, n=8)
    ball((0, 4, 27.3), 0.18, glow(0xFF4040, 12))
    box((0, 0.2, 2.7), (4, 1.6, 0.2), silver(), 0.03)
    pane((0, 0.45, 0.1), 2.6, 2.4, 0xFFE0B0, 1.5, silver(), 2)
    lamp(-5.4, -2.6)
    lamp(5.4, -2.6)
    shoot(at=(-10, -26, 2.2), to=(0, 3, 12.2), fov=50)


def yacht_club():
    water()
    night(14, town=False, moon_at=(0.42, 1, 0.3))
    plank = brick(0x7A5C42, 0x634831, 0x201610, w=3, h=0.28, gap=0.02, rough=0.6)
    box((-1.5, 4, -0.5), (15, 9, 0.55), plank)
    for x in (-8, -5, -2, 1, 4):
        cyl((x, -0.4, -2), 0.18, 2.9, mat(0x3E2C20, 0.9), n=12)
    w = brick(0xCFCFC8, 0xBDBDB8, 0x8A8A88, w=4, h=0.22, gap=0.012, rough=0.6)
    block(-2.5, 9, 5, 2.9, w, 1, 6, y=1.6, first=0.8, wh=1.4, lit=1, cornice=False)
    box((-2.5, 3.6, 2.9), (10, 7, 0.2), trim(0xD8D8D0), 0.03)
    block(-2.5, 4.6, 3.6, 2.2, w, 1, 4, y=2.2, first=0.5, wh=1.1, lit=1, cornice=False, base=3.1)
    hip(-2.5, 2.2, 5.3, 4.6, 3.6, 1.5, slate(0x22456A), 0.3)
    flag(-2.5, 4, 6.6, 2.4, 0xB02A34)
    for i in range(9):
        cyl((-7.2 + i * 1.17, 0.4, 0.05), 0.05, 2.9, trim(0xD8D8D0), n=8)
    model('lifebuoy', (-5.0, 0.2, 1.0), height=0.7)
    # A sloop, moored.
    hull = [(-3.0, 0.75), (3.4, 0.95), (2.5, -0.1), (-2.7, -0.2)]
    settle(made(cut, hull, 1.5, mat(0xE8E6DE, 0.2), bevel=0.3) + made(cut, [(-3.02, 0.52), (3.1, 0.7), (3.0, 0.55), (-3.0, 0.38)], 1.54, mat(0x1C3A6A, 0.3), bevel=0.05)
        + made(box, (-0.6, 0, 0.8), (2.6, 0.9, 0.5), plank, 0.1) + made(cyl, (0.4, 0, 0.8), 0.06, 7.2, trim(0xD8D0C0), n=12)
        + made(cut, [(0.3, 1.6), (0.3, 7.8), (-2.6, 1.7)], 0.03, mat(0xE8E0D0, 0.9)) + made(cut, [(0.5, 1.4), (0.5, 7.0), (3.3, 1.1)], 0.03, mat(0xDCD2BE, 0.9)), (4.8, -3.6, -0.45), 1.0, 0.25)
    for x in (-7.6, 3.6):
        ball((x, 0.0, 2.5), 0.13, glow(0xFFCF8A, 14))
        cyl((x, 0.0, 0), 0.05, 2.4, mat(0x22242C, 0.5), n=8)
        light('POINT', (x, -0.3, 2.4), 0xFFB765, 150, 0.2)
    shoot(at=(-6, -17, 2.8), to=(0.4, 1, 2.9), fov=35)


def observatory():
    garden()
    night(15, town=False, moon_at=(0.5, 1, 0.45))
    crag((0, 6, -2.2), 9.5, 3, mat(0x2C3A30, 0.95, bump=0.8, scale=1.2, vary=0.6))
    z, m = 3.6, limestone(0x8C8A92)
    cyl((0, 4.5, z), 3.3, 3.0, m, n=48)
    cyl((0, 4.5, z + 3.0), 3.55, 0.3, trim(), n=48)
    dome(0, 4.5, z + 3.3, 3.2, mat(0xA9B4C4, 0.3, 0.8, vary=0.1), tip=False)
    box((-0.5, 2.0, z + 3.6), (1.1, 2.4, 3.0), mat(0x080A12, 0.9), 0.05, -0.1)
    for s in (-1, 1):
        tube([(-0.5 + s * 0.62, 1.25, z + 3.4), (-0.5 + s * 0.62, 1.3, z + 5.0), (-0.5 + s * 0.6, 2.6, z + 6.5)], 0.08, silver())
    o = cyl((0, 0, 0), 0.38, 4.0, mat(0xB08A4A, 0.3, 1), r2=0.5, rot=(0.95, 0, -0.12))
    o.location = (-0.6, 0.9, z + 5.0)
    for a in (-0.9, -0.3, 0.3, 0.9):
        x, y = math.sin(a) * 3.32, 4.5 - math.cos(a) * 3.32
        pane((x, y, z + 1.0), 0.6, 1.2, WARM, 1.1, turn=a)
    block(-5.2, 3.4, 3.2, 2.2, m, 1, 2, y=3.6, first=0.6, wh=1.0, base=z - 0.3, cornice=True)
    for i in range(10):
        box((0, 0.5 - i * 0.62, z - 1.6 - i * 0.36), (1.6, 0.7, 1.6), trim(), 0.02)
    tree(6.5, 0.5, 4.5)
    cypress(-7.2, -1.5, 4.5)
    light('POINT', (0, 0.4, z + 1.2), 0xFFB765, 140, 0.2)
    light('AREA', (-8, -9, 9), 0xC8D4FF, 1800, 5, to=(0, 3, 4)).visible_glossy = False
    shoot(at=(-7, -17.5, 4.6), to=(0, 2, 5.4), fov=36)


def customs():
    water(-0.9)
    night(16, moon_at=(0.35, 1, 0.42))
    box((0, 9, -1.5), (40, 20, 1.5), brick(0x5A5862, 0x4A4852, 0x24232A, w=1.4, h=0.7, gap=0.02, rough=0.55))
    m = brick(0x5E6E7A, 0x53626E, 0x36414A, w=0.4, h=6, gap=0.05, rough=0.5, bump=0.6)
    for x in (-5, 1.6):
        box((x, 6, 0), (6.4, 8, 4.2), m)
        gable(x, 2, 4.2, 6.4, 8, 1.7, slate(0x3C4450), 0.2, m)
        box((x, 1.95, 0), (3.2, 0.12, 3.1), mat(0x20262E, 0.5))
        for i in range(8):
            box((x, 1.88, 0.2 + i * 0.36), (3.0, 0.05, 0.05), mat(0x46525E, 0.4))
        ball((x, 1.6, 3.6), 0.12, glow(0xFFD090, 14))
        light('SPOT', (x, 1.3, 3.6), 0xFFC07A, 420, 0.1, to=(x, 0, 0), spot=2, blend=1)
    lettering('CUSTOMS', -5, 1.72, 4.9, 0.72, trim(0xE8E0CC))
    for x, z, c in ((6.6, 0, 0x9A3A2A), (6.7, 1.5, 0x2A5A7A), (8.8, 0, 0xB08A3A)):
        box((x, 2.4, z), (1.9, 4.6, 1.45), brick(c, tuple_dark(c, 0.85), tuple_dark(c, 0.5), w=0.2, h=4, gap=0.03, rough=0.6), 0.02)
    st = mat(0xC07A2A, 0.5, 0.3)
    for s in (-0.9, 0.9):
        for y in (4.4, 6.6):
            tube([(5.4 + s, y, 0), (5.4 + s * 0.5, 5.5, 7.6)], 0.12, st)
    tube([(7.8, 5.5, 7.0), (5.4, 5.5, 7.8), (-1.6, 3.5, 11.2)], 0.17, st)
    tube([(5.4, 5.5, 7.8), (5.4, 5.5, 10.4)], 0.1, st)
    for x, y, z in ((-1.6, 3.5, 11.2), (7.8, 5.5, 7.0)):
        tube([(5.4, 5.5, 10.4), (x, y, z)], 0.03, st)
    for i, x in enumerate((-8.4, -7.6, -1.7, -2.4)):
        model('wooden_crate_02' if i % 2 else 'wine_barrel_01', (x, -0.1, 0), height=0.8, rot=i)
    light('AREA', (-4, -9, 7), 0xFFC890, 900, 4, to=(0, 2, 2)).visible_glossy = False
    shoot(at=(-8.4, -17, 3.6), to=(0, 2, 3.9), fov=36)


def lighthouse():
    water()
    night(17, town=False, moon_at=(0.55, 1, 0.45))
    crag((0, 5, -3.0), 7, 9)
    z = 1.2
    for i in range(6):
        a, b = 1.75 - i * 0.13, 1.75 - (i + 1) * 0.13
        cyl((0, 4.5, z + i * 1.45), a, 1.46, mat(0xD6D0C4 if i % 2 == 0 else 0x9A2A2A, 0.6, bump=0.1, scale=2), r2=b)
    t = z + 8.7
    cyl((0, 4.5, t), 1.5, 0.2, trim(), n=32)
    iron = mat(0x1C1E26, 0.5, 0.7)
    ring((0, 4.5, t + 0.9), 1.42, 0.035, iron)
    for i in range(14):
        a = i / 14 * math.tau
        cyl((math.cos(a) * 1.42, 4.5 + math.sin(a) * 1.42, t + 0.2), 0.03, 0.7, iron, n=6)
    cyl((0, 4.5, t + 0.2), 0.8, 1.3, glass(0xFFF0C0, 0.2), n=16)
    ball((0, 4.5, t + 0.85), 0.42, glow(0xFFF0B8, 40))
    dome(0, 4.5, t + 1.5, 0.95, mat(0x7A2424, 0.4, 0.3), squash=0.8)
    light('POINT', (0, 4.5, t + 0.9), 0xFFE6A8, 500, 0.4)
    beam = bpy.data.materials.new('beam')
    beam.use_nodes = True
    n = beam.node_tree
    n.nodes.clear()
    v = n.nodes.new('ShaderNodeEmission')
    v.inputs[0].default_value, v.inputs[1].default_value = kit.rgb(0xFFE9B0), 0.05
    o = n.nodes.new('ShaderNodeOutputMaterial')
    n.links.new(v.outputs[0], o.inputs['Volume'])
    for rot in (1.62, -1.5):
        c = cyl((0, 0, 0), 0.4, 22, beam, r2=3.0, rot=(0, rot, 0.25))
        c.location = (math.sin(rot) * 11, 4.5 + math.sin(rot) * 2.8, t + 0.85 + math.cos(rot) * 11)
    block(-3.6, 3.4, 3.0, 2.0, trim(0xBDB6A8), 1, 2, y=3.2, first=0.6, wh=0.9, base=z - 0.1, cornice=False, lit=1)
    gable(-3.6, 3.2, z + 1.9, 3.4, 3.0, 1.2, slate(0x5A2A28), 0.2)
    pane((0, 2.75, z), 0.8, 1.6, WARM, 0.8)
    model('Barrel_01', (2.4, 2.2, z), height=0.8)
    shoot(at=(-8, -19, 2.2), to=(0, 3, 5.6), fov=37)


def shipwreck():
    water(-0.4)
    night(18, town=False, moon_at=(0.35, 1, 0.34), size=11)
    crag((3.6, 5, -3.4), 6, 4)
    crag((-6.2, 7, -2.9), 4, 7)
    w = brick(0x5A4030, 0x46301F, 0x140C07, w=2.2, h=0.24, gap=0.03, rough=0.8, bump=0.7)
    dark = mat(0x20150E, 0.9, bump=0.4, scale=4)
    vs, fs, n = [], [], 26
    for i in range(n + 1):
        t = i / n * 2 - 1
        half = 1.7 * (1 - abs(t) ** 3.2) + 0.12
        keel = -1.4 + 0.9 * abs(t) ** 4
        deck = 1.0 + 1.3 * t * t + (0.7 if t > 0.55 else 0)
        for k in range(9):
            a = k / 8 * math.pi
            vs.append((t * 5.4, -math.cos(a) * half, keel + (deck - keel) * abs(math.cos(a)) ** 1.6))
    for i in range(n):
        for k in range(8):
            if (i, k) not in ((9, 1), (10, 1), (9, 2), (10, 2), (11, 2), (17, 1)):
                a = i * 9 + k
                fs.append((a, a + 9, a + 10, a + 1))
    ship = made(mesh, vs, fs, w)
    for i in range(12):
        t = -0.85 + i * 0.155
        half = 1.7 * (1 - abs(t) ** 3.2) + 0.1
        ship += made(tube, [(t * 5.4, s * half * (0.4 + 0.6 * abs(s)), 1.0 + 1.3 * t * t if abs(s) == 1 else -1.2) for s in (-1, -0.5, 0.5, 1)], 0.09, dark)
    ship += made(box, (0, 0, 0.7), (9.4, 2.9, 0.12), w)
    ship += made(cyl, (-1.6, 0, 0.6), 0.16, 7.2, dark, 0.1, 12) + made(cyl, (2.2, 0, 0.6), 0.15, 3.6, dark, 0.13, 12)
    ship += made(tube, [(-3.4, 0, 5.6), (0.2, 0, 5.9)], 0.08, dark) + made(tube, [(5.0, 0, 2.6), (7.6, 0, 3.8)], 0.1, dark, 0.5)
    ship += made(cut, [(-3.2, 5.6), (0.1, 5.9), (-0.2, 4.4), (-0.9, 3.4), (-1.3, 4.2), (-2.0, 2.9), (-3.0, 3.6)], 0.03, mat(0x8A8272, 0.95))
    settle(ship, (0, 2.6, 0.5), 1.0, 0.35)
    ship[0].parent.rotation_euler = (0.16, -0.16, 0.35)
    light('POINT', (-1.2, 1.4, 0.9), 0xFFB04A, 320, 0.3)
    light('POINT', (-2.6, -1.6, 0.8), 0xFFB04A, 40, 0.1)
    model('treasure_chest', (3.2, 0.4, 0.15), height=0.8, rot=-0.4)
    light('AREA', (-7, -8, 6), 0xC8D4FF, 2400, 4, to=(0, 2, 2)).visible_glossy = False
    shoot(at=(-6.4, -17, 2.8), to=(0.2, 2, 2.7), fov=34)


def fish_bank():
    street()
    night(19, moon_at=(0.55, 1, 0.45))
    top = temple(10.5, 4.6, 4, trim(0x8FA39C), tall=0.9, r=0.38)
    settle(made(fish, gilt()), (0, -0.4, top + 0.75), 1.6)
    light('SPOT', (-4, -7, 2), 0xFFD8A0, 900, 0.2, to=(0, 0, top + 1.8), spot=0.5)
    lettering('FISH  &  SAVINGS', 0, -2.12, top - 0.46, 0.5, gold())
    # The market stall that pays for it all.
    for i in range(6):
        x = -8.0 + i * 0.5
        mesh([(x, -3.0, 2.5), (x + 0.5, -3.0, 2.5), (x + 0.5, -4.8, 2.0), (x, -4.8, 2.0)], [(0, 1, 2, 3)], mat(0xD8D0C0 if i % 2 else 0x24507A, 0.9))
    for x in (-7.9, -5.1):
        cyl((x, -4.7, 0), 0.05, 2.0, mat(0x5A4030, 0.8), n=8)
    box((-6.5, -4.1, 0), (2.9, 1.2, 0.85), mat(0x5A3A24, 0.8), 0.03)
    for i in range(5):
        ball((-7.5 + i * 0.5, -4.4, 0.95), 0.2, silver(), (0.6, 1.8, 0.5))
    light('POINT', (-6.5, -4.4, 1.8), 0xFFB765, 90, 0.1)
    lamp(5.8, -4.4)
    shoot(at=(-7.6, -18, 2.7), to=(-0.5, 0, 4.3), fov=35)


def aquarium():
    street(0.12)
    night(20, moon_at=(0.58, 1, 0.5))
    m = limestone(0x7E94A0)
    cyl((0, 5, 0), 5.6, 2.2, m, n=64)
    cyl((0, 5, 2.2), 5.8, 0.25, trim(), n=64)
    for a in [-1.2 + i * 0.3 for i in range(9)]:
        x, y = math.sin(a) * 5.6, 5 - math.cos(a) * 5.6
        if abs(a) > 0.2:
            pane((x, y, 0.5), 1.0, 1.2, 0x5AD0F0, 1.0, turn=a)
    dome(0, 5, 2.45, 5.2, glass(0x58C8E8, 0.09), tip=False, ribs=16, squash=0.9)
    cyl((0, 5, 7.0), 0.5, 0.5, trim(), n=16)
    cyl((0, 5, 7.5), 0.25, 0.9, gilt(), r2=0.02, n=12)
    ball((0, 5, 1.4), 4.6, mat(0x0A3A5A, 0.3), (1, 1, 0.6))
    box((0, -0.4, 0), (3, 2.4, 2.7), m, 0.04)
    pane((0, -1.6, 0.1), 1.7, 2.1, 0xBFF0FF, 1.3)
    settle(made(whale, mat(0x6A8CA8, 0.35)), (0.4, 4.2, 3.6), 1.9, 0.3)
    rnd = random.Random(3)
    for i in range(12):
        settle(made(fish, mat(rnd.choice([0xF08A3A, 0xF0C040, 0x5AD0E0]), 0.4), False), (rnd.uniform(-3, 3), rnd.uniform(2.4, 5.5), rnd.uniform(3.6, 5.6)), 0.3, rnd.uniform(-0.5, 0.5))
    light('POINT', (0, 4, 6.2), 0x6AE0FF, 900, 1)
    light('POINT', (0, 1.6, 3.4), 0x6AE0FF, 500, 0.6)
    lamp(-6.4, -2.6)
    lamp(6.4, -2.6)
    shoot(at=(-7, -17, 2.6), to=(0, 1, 3.8), fov=34)


def grand_bank():
    street(0.2)
    night(21, moon_at=(0.62, 1, 0.5))
    top = temple(14, 7.2, 8, trim(0xB2A88E), tall=2.2, r=0.42, emblem=medallion(0.8, None))
    block(0, 11, 6, 3.4, limestone(), 1, 7, y=1.0, first=0.8, base=top + 0.2)
    for s in (-1, 1):
        settle(made(cat, metal_cat()), (s * 6.6, -4.4, 0.6), 1.25)
        box((s * 6.6, -4.4, 0), (2.4, 2.4, 0.7), limestone(), 0.04)
        flag(s * 5.0, 1.4, top + 3.7, 2.6, 0x24508A)
        lamp(s * 9.0, -4.0)
    shoot(at=(-10, -24, 2.4), to=(0, 0, 6.6), fov=39)


def metal_cat():
    return mat(0x8A6A3A, 0.35, 1.0, vary=0.3)


def casino():
    street(0.1, 0x3A3A48)
    night(22, moon_at=(0.6, 1, 0.55))
    m = mat(0x4A1E34, 0.5, bump=0.05)
    block(0, 11, 7, 7.6, m, 2, 6, first=3.6, seed=2, color=0xFFC46A, lit=1)
    red, gd = glow(0xFF3A5A, 6), glow(0xFFC84A, 6)
    for x in (-5.5, 5.5):
        for z in range(5):
            cyl((x, -0.25, 0.4 + z * 1.5), 0.06, 1.3, red if z % 2 else gd, n=8)
    box((0, -1.1, 2.7), (8, 2.4, 0.8), mat(0x1A1420, 0.4), 0.05)
    for i in range(27):
        for z in (2.74, 3.44):
            ball((-3.95 + i * 0.304, -2.33, z), 0.06, gd)
    for i in range(8):
        for j in range(3):
            ball((-3.5 + i, -0.3 - j * 0.7, 2.68), 0.07, gd)
    light('AREA', (0, -1.2, 2.6), 0xFFC46A, 420, 4, to=(0, -1.2, 0))
    lettering('NINE  LIVES', 0, -2.36, 3.08, 0.62, red)
    lettering('CASINO', 0, 0.2, 9.4, 2.1, gd, 0.12)
    box((0, 0.5, 8.1), (8.4, 0.3, 2.6), mat(0x1A1420, 0.4), 0.1)
    for i in range(15):
        a = i / 14 * math.pi
        ball((math.cos(a) * 4.6, 0.3, 10.2 + math.sin(a) * 2.6), 0.12, red if i % 2 else gd)
    pane((0, -0.1, 0.1), 2.6, 2.4, 0xFFD890, 1.5, gold(), 3)
    for i, z in enumerate((0, 0.35)):
        box((-6.9 + i * 0.5, -2.8, z), (1.1, 1.1, 1.1), mat(0xC02A34, 0.3), 0.14, 0.5 + i) if i == 0 else None
    for u, v in ((-0.3, 0.3), (0, 0), (0.3, -0.3)):
        c, s = math.cos(0.5), math.sin(0.5)
        ball((-6.9 + u * c + 0.55 * s, -2.8 + u * s - 0.55 * c, 0.55 + v), 0.1, mat(0xF0F0F0, 0.4), (1, 1, 1))
    lamp(6.9, -3.2)
    shoot(at=(-8.4, -20, 2.4), to=(0, 0, 5.6), fov=38)


def mint():
    street()
    night(23, moon_at=(0.62, 1, 0.5))
    m = bricks(0x7A4634)
    block(-1, 11, 7, 5.4, m, 2, 6, seed=9, arch=True, ww=1.0)
    for i in range(3):
        x = -4.8 + i * 3.7
        mesh([(x - 1.75, 0.2, 5.9), (x + 1.75, 0.2, 5.9), (x + 1.75, 6.8, 5.9), (x - 1.75, 6.8, 5.9), (x - 1.75, 0.2, 7.6), (x - 1.75, 6.8, 7.6)], [(0, 1, 4), (1, 2, 5, 4), (2, 3, 5), (3, 0, 4, 5)], slate(0x30404C))
    for x, h in ((5.8, 12), (7.6, 10)):
        cyl((x, 4.5, 0), 0.75, h, m, r2=0.55, n=24)
        cyl((x, 4.5, h), 0.68, 0.4, trim(), n=24)
        kit.mist((2.4, 2.4, 5), (x + 0.8, 4.8, h + 0.6), 0.16, 0xB8BCD0)
    medallion(1.35)(-1, -0.35, 4.5)
    light('SPOT', (-3, -7, 1), 0xFFD8A0, 700, 0.2, to=(-1, 0, 4.6), spot=0.7)
    pane((-1, -0.1, 0.1), 2.0, 2.2, WARM, 1.2)
    lettering('MINT', -1, -0.3, 2.75, 0.62, gold())
    brass = mat(0xA07838, 0.35, 1, vary=0.3)
    for x, z, r in ((4.0, 1.7, 1.15), (5.55, 2.6, 0.75)):
        ring((x, -0.7, z), r, 0.15, brass, (HALF, 0, 0))
        for i in range(12):
            a = i / 12 * math.tau
            o = box((0, 0, 0), (0.26, 0.26, 0.3), brass)
            o.location, o.rotation_euler = (x + math.sin(a) * (r + 0.2), -0.7, z + math.cos(a) * (r + 0.2)), (0, a, 0)
        for i in range(3):
            o = box((0, 0, 0), (0.14, 0.12, r * 2), brass)
            o.location, o.rotation_euler = (x, -0.7, z), (0, i * math.pi / 3, 0)
    lamp(-7.6, -3.0)
    shoot(at=(-8, -19, 2.6), to=(0, 1, 4.9), fov=37)


def mischief():
    street()
    night(24, moon_at=(0.55, 1, 0.45), low=0x54407E)
    rnd = random.Random(2)
    tilt = [0.05, -0.07, 0.06]
    z = 0
    for i, (w, h, c) in enumerate(((8, 3.4, 0x6A4A8A), (6.6, 3.0, 0x2F7A7A), (4.8, 2.6, 0xA85A3A))):
        parts = made(block, 0, w, 5.5 - i * 0.6, h, mat(c, 0.7, bump=0.1, scale=2), 1, 4 - i, seed=i + 3, first=0.9, wh=1.4, lit=1, ww=1.0, arch=i == 1)
        settle(parts, (0.3 * (-1) ** i, 0.3 * i, z), 1.0, 0.04 * (-1) ** i)
        parts[0].parent.rotation_euler = (0, tilt[i], 0.05 * (-1) ** i)
        z += h + 0.28
    cyl((0.2, 3, z), 2.2, 3.2, slate(0x5A2A5A), r2=0.05, n=24)
    settle(made(mouse, gilt(), True), (0.2, 3, z + 3.0), 0.8, -0.3)
    for i in range(10):
        x = -2.0 + i * 0.42
        mesh([(x, -0.6, 2.95), (x + 0.42, -0.6, 2.95), (x + 0.42, -1.6, 2.5), (x, -1.6, 2.5)], [(0, 1, 2, 3)], mat(0xE8D8B0 if i % 2 else 0xB03A5A, 0.9))
    pane((0, -0.35, 0.1), 1.4, 2.2, 0xFFD890, 1.4)
    # A banana, larger than it needs to be.
    settle(made(tube, [(-1.4, 0, 0.4), (-0.8, 0, -0.5), (0.5, 0, -0.55), (1.5, 0, 0.5)], 0.42, mat(0xE0B428, 0.5, vary=0.3), 0.5), (-5.8, -2.4, 1.3), 1.1, 0.4)
    box((-5.8, -2.4, 0), (1.8, 1.4, 0.5), limestone(), 0.03)
    light('POINT', (-5.4, -4.6, 1.8), 0xFFE0A0, 130, 0.2)
    lamp(5.4, -2.4)
    tree(6.8, 0.5, 3.8)
    shoot(at=(-7.6, -20, 2.6), to=(-0.2, 1, 5.8), fov=38)


def treasury():
    street(0.2)
    night(25, moon_at=(0.55, 1, 0.55))
    m = limestone(0xA09A8E)
    block(0, 15, 7, 5.6, m, 2, 9, seed=5, lit=0.9, arch=True, ww=0.85)
    steps(0, 6, 5, trim(), -1.6)
    box((0, -0.6, 0), (7, 2.2, 0.9), m)
    for i in range(5):
        column(-2.8 + i * 1.4, -1.3, 0.9, 4.8, trim(), 0.28)
    box((0, -0.6, 5.7), (7.2, 2.2, 0.4), trim(), 0.03)
    gable(0, -1.6, 6.1, 7.0, 4, 1.5, slate(), 0.2, trim())
    cyl((0, 4, 6), 2.7, 2.4, m, n=32)
    for i in range(16):
        a = i / 16 * math.tau
        column(math.cos(a) * 2.75, 4 + math.sin(a) * 2.75, 6.2, 2.2, trim(), 0.13)
    cyl((0, 4, 8.4), 3.0, 0.3, trim(), n=32)
    dome(0, 4, 8.7, 2.7, mat(0xC09A48, 0.3, 1, vary=0.2), ribs=16)
    dial(0, -1.86, 6.75, 0.5)
    flag(0, 4, 12.9, 0.1, 0x24508A)
    for s in (-1, 1):
        flag(s * 6.6, 0.8, 6, 2.6, 0x24508A)
        lamp(s * 5.4, -3.4)
        cypress(s * 7.6, -1.6, 3.4)
    light('AREA', (0, 0.4, 6.6), 0xFFC98A, 380, 3, to=(0, 3, 10))
    shoot(at=(-9.4, -22, 2.8), to=(0, 1, 6.0), fov=38)


def gothic(x, y, w, h, m, roof, color, spire=2.6, lit=1.0, base=0.0):
    """A square tower with a steeple and pinnacles."""
    box((x, y, base), (w, w, h), m)
    for sx in (-1, 1):
        for sy in (-1, 1):
            box((x + sx * w / 2, y + sy * w / 2, base), (w * 0.16, w * 0.16, h + 0.3), m, 0.02)
            cyl((x + sx * w / 2, y + sy * w / 2, base + h + 0.3), w * 0.13, w * 0.7, roof, r2=0.01, n=4, rot=(0, 0, math.pi / 4))
    box((x, y, base + h), (w * 1.08, w * 1.08, 0.2), m, 0.02)
    cyl((x, y, base + h + 0.2), w * 0.66, w * spire, roof, r2=0.02, n=8, rot=(0, 0, math.pi / 8))
    cyl((x, y, base + h + 0.1 + w * spire), 0.04, 0.8, gold(), n=6)
    for k in range(max(1, int(h / 3.2))):
        z = base + h - 2.4 - k * 3.0
        if z > base + 0.8:
            pane((x, y - w / 2, z), w * 0.24, 1.3, color, lit, m, arch=True)
            pane((x - w / 2, y, z), w * 0.24, 1.3, color, lit * 0.8, m, arch=True, turn=-HALF)


def midnight_museum():
    street(0.15, 0x3A3A4C)
    night(26, moon_at=(0.02, 1, 0.47), size=17, low=0x3A2F74, tint=0xA8A0FF)
    m, roof, v = limestone(0x4C485C), slate(0x1E1C30), 0xB080FF
    box((0, 6, 0), (9, 8, 5.2), m)
    gable(0, 2, 5.2, 9, 8, 3.6, roof, 0.3, m)
    ring((0, 1.62, 6.3), 0.95, 0.12, trim(0x8A84A0), (HALF, 0, 0))
    cyl((0, 1.75, 5.3), 0.95, 0.05, glow(v, 2.2), rot=(HALF, 0, 0)).location = (0, 1.66, 6.3)
    for i in range(8):
        o = box((0, 0, 0), (0.05, 0.08, 1.9), trim(0x8A84A0))
        o.location, o.rotation_euler = (0, 1.6, 6.3), (0, i * math.pi / 8, 0)
    pane((0, 1.95, 0.2), 1.8, 2.6, v, 1.4, m, arch=True)
    for x in (-3, 3):
        pane((x, 1.95, 1.4), 0.9, 2.0, v, 0.9, m, arch=True)
    for s in (-1, 1):
        gothic(s * 5.4, 2.6, 2.5, 8.2, m, roof, v)
    iron = mat(0x14131C, 0.45, 0.8)
    for i in range(41):
        x = -8 + i * 0.4
        if abs(x) > 1.7:
            cyl((x, -3.2, 0.3), 0.035, 2.0, iron, n=6)
            cyl((x, -3.2, 2.3), 0.07, 0.25, iron, r2=0.005, n=6)
    for z in (0.6, 2.0):
        for s in (-1, 1):
            box((s * 4.9, -3.2, z), (6.4, 0.06, 0.06), iron)
    for s in (-1, 1):
        box((s * 1.75, -3.2, 0), (0.6, 0.6, 3.0), m, 0.03)
        settle(made(cat, mat(0x16141E, 0.25)), (s * 1.75, -3.2, 3.0), 0.42)
        light('POINT', (s * 1.75, -3.9, 2.4), 0xA880FF, 70, 0.2)
        light('POINT', (s * 5.4, -1.2, 1.2), 0x9A70FF, 260, 0.4)
    shoot(at=(-6.8, -19, 2.4), to=(0, 0, 5.4), fov=38)


def nightclaw_lair():
    street(0.3, 0x2C2C3A)
    night(27, moon_at=(0.16, 1, 0.52), size=20, low=0x3A2F74, tint=0xA8A0FF)
    kit.mist((60, 40, 1.6), (0, 8, -0.2), 0.03, 0x8A80C8)
    crag((0, 7, -2.0), 9, 12, mat(0x2A2834, 0.9, bump=0.9, scale=0.8, vary=0.5))
    m, roof, v = limestone(0x46425A), slate(0x1A1828), 0xA878FF
    z = 3.5
    gothic(0, 6.0, 3.4, 9.5, m, roof, v, 2.5, base=z)
    gothic(-3.6, 6.6, 2.2, 5.6, m, roof, v, 2.6, base=z - 0.3)
    gothic(3.4, 6.4, 2.0, 6.8, m, roof, 0xFFB45E, 2.6, base=z - 0.3)
    box((0, 6.4, z - 0.2), (8.4, 3.2, 3.2), m)
    dial(0, 4.24, z + 6.4, 1.05, 0xD8C8FF, 2.2)
    dial(-1.76, 6.0, z + 6.4, 1.05, 0xD8C8FF, 2.2, -HALF)
    pane((0, 4.75, z), 1.1, 1.8, v, 1.3, m, arch=True)
    for i in range(9):
        box((0.0 + 0.16 * i, 4.4 - i * 0.6, z - 0.5 - i * 0.44), (1.5, 0.7, 0.44), trim(0x5A566C), 0.02)
    for x, y, h in ((-7.5, 1.0, 4.0), (6.8, 0.5, 4.6)):
        bark = mat(0x1C1620, 0.95, bump=0.5, scale=6)
        tube([(x, y, 0), (x + 0.2, y, h * 0.5), (x - 0.3, y, h)], 0.22, bark, 0.25)
        for k in range(6):
            a, q = k * 2.1, h * (0.45 + k * 0.09)
            tube([(x, y, q), (x + math.cos(a) * 0.9, y + math.sin(a) * 0.4, q + 0.6), (x + math.cos(a) * 1.5, y + math.sin(a) * 0.7, q + 0.8)], 0.08, bark, 0.2)
    light('POINT', (0, 2.6, z + 1.6), 0xA880FF, 420, 0.4)
    light('POINT', (-4, 2.0, z - 0.6), 0xA880FF, 300, 0.4)
    light('AREA', (-9, -9, 9), 0xB8A8FF, 4200, 5, to=(0, 5, 6)).visible_glossy = False
    shoot(at=(-7.6, -20, 3.0), to=(0, 3, 7.6), fov=42)


PLACES = {
    'l0-corner-gallery': corner_gallery,
    'l1-coin-museum': coin_museum,
    'l2-clocktower': clocktower,
    'l3-pawnbroker': pawnbroker,
    'l4-opera-house': opera_house,
    'l5-natural-history': natural_history,
    'l6-egyptian-wing': egyptian_wing,
    'l7-modern-art': modern_art,
    'l8-gem-hall': gem_hall,
    'l9-planetarium': planetarium,
    'l10-mansion': mansion,
    'l11-sky-garden': sky_garden,
    'l12-glass-tower': glass_tower,
    'l13-yacht-club': yacht_club,
    'l14-observatory': observatory,
    'l15-customs': customs,
    'l16-lighthouse': lighthouse,
    'l17-shipwreck': shipwreck,
    'l18-fish-bank': fish_bank,
    'l19-aquarium': aquarium,
    'l20-grand-bank': grand_bank,
    'l21-casino': casino,
    'l22-mint': mint,
    'l23-mischief': mischief,
    'l24-treasury': treasury,
    'nc-midnight-museum': midnight_museum,
    'nc-lair': nightclaw_lair,
}


def main():
    args = [a for a in sys.argv[1:] if a != '--preview']
    preview = '--preview' in sys.argv
    kit.OUT = os.path.join(kit.ROOT, 'art', 'plates', 'places')
    os.makedirs(kit.OUT, exist_ok=True)
    for name, build in PLACES.items():
        if args and name not in args:
            continue
        kit.reset((0.01, 0.012, 0.03))
        build()
        kit.render(name, 600, 400, samples=96, exposure=0.7, scale=60 if preview else 100, quality=80)
        print('done', name, flush=True)


if __name__ == '__main__':
    main()
