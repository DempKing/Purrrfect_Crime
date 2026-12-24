"""Renders the game's 3D backgrounds with Blender: `pip install bpy`, then
`python tools/plates/make.py [name ...] [--preview]`. The characters are drawn over them live, by
src/ui/film.ts, through the same cameras (art/plates/cameras.json)."""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *  # noqa: E402,F403

PREVIEW = '--preview' in sys.argv
SCALE = 40 if PREVIEW else 100


def rooftop():
    """The top of the city: a stone roof edge, the skyline, and a very large moon."""
    reset()
    at, to, fov = (0, -4.6, 0.62), (0, 0, 0.86), 23
    md = (0.075, 1, 0.115)
    sky(low=0x37458a, high=0x070b28, moon_dir=md, halo=0.45)
    moon(md, 11.5, 2.1)
    city(level=-46, near=95, far=560, seed=11, gap=(-0.08, 0.24), tall=1.5)
    mist((1800, 900, 75), (0, 560, -48), 0.0022)
    stone = brick(0x6d6a78, 0x5a5766, 0x2c2a36, w=0.9, h=0.45, gap=0.012, rough=0.75)
    slate = mat(0x55525f, 0.6, bump=0.35, scale=7)
    # The roof, its low ledge, and a taller pier at each side.
    box((0, -1.6, -0.6), (16, 4.4, 0.6), brick(0x55525f, 0x494653, 0x22202b, w=0.62, h=0.62, gap=0.01, rough=0.55))
    box((0, 0.72, -1.6), (16, 0.34, 1.66), stone)
    box((0, 0.72, 0.06), (16, 0.46, 0.09), slate, 0.02)
    for x in (-2.35, 2.05):
        box((x, 0.75, -1), (0.52, 0.52, 1.5), stone)
        box((x, 0.75, 0.5), (0.66, 0.66, 0.1), slate, 0.02)
        ball((x, 0.75, 0.76), 0.2, slate)
    # Chimneys on the left, behind the menu.
    red = brick(0x6b3d38, 0x54302f, 0x2b2327, w=0.22, h=0.075)
    for x, y, h in ((-1.75, 1.5, 1.25), (-3.2, 2.4, 2.2)):
        box((x, y, -1), (0.75, 0.5, 1 + h), red)
        box((x, y, h), (0.86, 0.6, 0.09), slate, 0.01)
        for s in (-0.2, 0.2):
            cyl((x + s, y, h + 0.09), 0.1, 0.34, mat(0x8a4a38, 0.8), r2=0.085)
    model('Lantern_01', (-1.02, 0.5, 0.0), height=0.34, rot=0.5)
    light('POINT', (-1.02, 0.34, 0.2), 0xffa24a, 7, 0.05)
    light('SUN', (0, 0, 10), 0x9db4ff, 1.6, 0.03, to=(-3, -8.5, 6.9))
    unseen(light('AREA', (-4, -4, 3.5), 0xffc58a, 60, 2.5, to=(0, 0, 0.4)))
    camera(at, to, fov, focus=4.7, fstop=2.6)
    render('rooftop', 1920, 1080, 110, 0.45, scale=SCALE)


def _parlor(tv=True, ajar=False):
    """The front room: sofa, television, a footstool that belongs to Leo, a window on the night, a door."""
    reset((0.02, 0.026, 0.06), 1.0)
    wall = mat(0x6d6a72, 0.85, bump=0.08, scale=40, vary=0.12)
    wood = brick(0x6b4630, 0x553623, 0x1d120c, w=1.5, h=0.13, gap=0.004, rough=0.38, offset=0.37, bump=0.25)
    white = mat(0xb9b2a6, 0.5, vary=0.08)
    box((0, 0, -0.1), (8, 7.2, 0.1), wood)
    # Walls: the far one has the window in it, on the right.
    box((-1.3, 2.75, 0), (5.4, 0.12, 2.8), wall)
    box((3.35, 2.75, 0), (1.3, 0.12, 2.8), wall)
    box((2.05, 2.75, 0), (1.3, 0.12, 0.62), wall)
    box((2.05, 2.75, 2.15), (1.3, 0.12, 0.65), wall)
    for x in (-3.4, 3.7):
        box((x, 0, 0), (0.12, 6, 2.8), wall)
    box((-0.95, -2.3, 0), (4.8, 0.12, 2.8), wall)
    box((3.1, -2.3, 0), (1.2, 0.12, 2.8), wall)
    box((2.0, -2.3, 2.1), (1.1, 0.12, 0.7), wall)
    for y, at in ((2.67, -1.3), (2.67, 3.35)):
        box((at, y, 0), (5.4 if at < 0 else 1.3, 0.03, 0.16), white, 0.005)
    box((-0.95, -2.22, 0), (4.8, 0.03, 0.16), white, 0.005)
    # The window: frame, bars, sill, curtains, the street's roofs beyond.
    for x in (1.42, 2.05, 2.68):
        low = 1.36 if ajar and x == 2.05 else 0.62
        box((x, 2.72, low), (0.05, 0.09, 2.15 - low), white, 0.005)
    for z in (0.62, 1.36, 2.1):
        box((2.05, 2.72, z), (1.3, 0.09, 0.05), white, 0.005)
    if ajar:
        # The lower half slid up behind the upper one.
        box((2.05, 2.66, 1.29), (1.3, 0.05, 0.07), white, 0.005)
    box((2.05, 2.6, 0.58), (1.55, 0.3, 0.05), white, 0.01)
    red = mat(0x6a2436, 0.9, vary=0.2, scale=30)
    cloth(0.62, 2.0, red, (1.18, 2.56, 2.36), folds=5, deep=0.035, gather=0.62, seed=2)
    cloth(0.62, 2.0, red, (2.94, 2.56, 2.36), folds=5, deep=0.035, gather=0.62, seed=5)
    cyl((0.75, 2.54, 2.37), 0.016, 2.6, mat(0xa07a3a, 0.3, 1), rot=(0, math.pi / 2, 0)).location = (2.05, 2.54, 2.38)
    # The television, in its wooden case, on a low cabinet.
    model('painted_wooden_cabinet', (-0.1, 2.38, 0), height=0.62)
    case = mat(0x5a3520, 0.35, vary=0.3, scale=4, stretch=(1, 1, 9))
    box((-0.1, 2.38, 0.62), (0.98, 0.44, 0.7), case, 0.03)
    box((-0.2, 2.15, 0.69), (0.74, 0.03, 0.56), mat(0x17151a, 0.4), 0.03)
    scr = box((-0.2, 2.135, 0.72), (0.66, 0.02, 0.5), glow(0x9fc4ff, 3.2 if tv else 0) if tv else mat(0x0b0d12, 0.08), 0.03)
    for i, z in enumerate((1.2, 1.08)):
        cyl((0.29, 2.15, z), 0.035, 0.03, mat(0xb08a4a, 0.3, 1), rot=(math.pi / 2, 0, 0))
    for s in (-1, 1):
        c = cyl((-0.1 + s * 0.14, 2.4, 1.3), 0.006, 0.55, mat(0xaab0bb, 0.2, 1), n=12, rot=(0, s * 0.5, 0))
    # Furniture.
    model('Sofa_01', (-0.1, -0.25, 0), width=2.1, rot=math.pi, tint=0x8fa6d8)
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=1.75, depth=0.02, location=(0.2, 1.0, 0.01))
    _add_mat(bpy.context.object, mat(0x5a2230, 0.95, bump=0.4, scale=90, vary=0.35))
    ring((0.2, 1.0, 0.02), 1.6, 0.012, mat(0xb08a4a, 0.9))
    # The footstool, with Leo's cushion.
    cyl((1.42, 0.2, 0.08), 0.33, 0.24, mat(0x3f5a52, 0.9, bump=0.2, scale=50), bevel=0.05)
    ball((1.42, 0.2, 0.34), 0.31, mat(0xb98a4a, 0.95, bump=0.3, scale=60), (1, 1, 0.24))
    for a in range(4):
        cyl((1.42 + 0.22 * math.cos(a * 1.57 + 0.78), 0.2 + 0.22 * math.sin(a * 1.57 + 0.78), 0), 0.025, 0.09, case, n=16)
    model('wooden_bookshelf_worn', (-2.4, 2.45, 0), height=1.9)
    model('potted_plant_01', (3.2, 2.2, 0), height=0.95)
    model('vintage_grandfather_clock_01', (0.75, 2.5, 0), height=1.95)
    model('hanging_picture_frame_01', (-0.1, 2.68, 1.62), height=0.5)
    model('fancy_picture_frame_02', (-1.3, 2.68, 1.35), height=0.55)
    # A standing lamp behind the sofa's left end.
    brass = mat(0x9a7436, 0.3, 1)
    cyl((-1.75, -0.6, 0), 0.15, 0.03, brass)
    cyl((-1.75, -0.6, 0), 0.014, 1.45, brass, n=16)
    shade = cyl((-1.75, -0.6, 1.36), 0.25, 0.32, glow(0xffb765, 1.5), r2=0.15)
    light('POINT', (-1.75, -0.6, 1.5), 0xffa552, 260 if tv else 130, 0.12)
    return scr


def _add_mat(o, m):
    o.data.materials.append(m)


def _street_outside():
    md = (0.62, 1, 0.42)
    sky(low=0x3a4a90, high=0x0a1030, moon_dir=(0.45, 1, 0.36), halo=0.6)
    moon((0.475, 1, 0.3), 5.5, 2.4)
    city(level=-13, near=34, far=220, seed=5, tall=0.6)


def parlor_sofa():
    """Behind the sofa, watching the news."""
    _parlor(True)
    _street_outside()
    unseen(light('AREA', (-0.2, 2.05, 0.98), 0x7fb0ff, 150, 0.6, to=(0, -1, 0.7)))
    light('SUN', (0, 0, 10), 0x9db4ff, 1.2, 0.03, to=(-4, -7, 4))
    camera((0.42, -2.12, 1.45), (0.3, 1.8, 0.86), 40, focus=3.4, fstop=3.2)
    render('parlor_sofa', 1600, 900, 96, 1.5, scale=SCALE)


def parlor_stool():
    """Down where Leo sleeps, looking back at the sofa and the door."""
    _parlor(False)
    unseen(light('AREA', (0.6, 2.3, 1.7), 0x7f9ae8, 60, 1.4, to=(0.8, 0, 0.3)))
    # The hall light, through the door.
    box((2.0, -4.0, 0), (3.4, 0.1, 2.8), mat(0x8a7a62, 0.8))
    light('POINT', (2.3, -3.1, 2.2), 0xffb870, 170, 0.1)
    camera((1.0, 1.95, 0.52), (1.1, -0.6, 0.5), 34, focus=1.75, fstop=2.0)
    render('parlor_stool', 1600, 900, 110, 1.0, scale=SCALE)


def parlor_window():
    """The way out."""
    _parlor(False, ajar=True)
    _street_outside()
    light('SUN', (0, 0, 10), 0xa9bdff, 9, 0.02, to=(-4.6, -7, 4.6))
    unseen(light('AREA', (2.05, 2.5, 1.4), 0x8fa8ff, 90, 1.1, to=(1.0, 0, 0.2)))
    camera((0.45, 0.35, 0.62), (1.82, 2.6, 0.95), 46, focus=2.4, fstop=2.8)
    render('parlor_window', 1600, 900, 110, 1.3, scale=SCALE)


def museum():
    """The news pictures: an empty case under a spotlight."""
    reset((0.01, 0.012, 0.02), 0.3)
    marble = mat(0xb9b4aa, 0.18, vary=0.3, scale=1.6, bump=0.02)
    box((0, 0, -0.1), (14, 14, 0.1), brick(0xa9a297, 0x6f6a66, 0x4a4540, w=0.8, h=0.8, gap=0.006, rough=0.15, offset=0, bump=0.1))
    box((0, 5, 0), (14, 0.2, 6), mat(0x5c2a30, 0.8, vary=0.1))
    for x in (-4.2, -2.1, 2.1, 4.2):
        cyl((x, 3.6, 0.2), 0.24, 4.2, marble, r2=0.2)
        box((x, 3.6, 0), (0.7, 0.7, 0.2), marble, 0.02)
        box((x, 3.6, 4.4), (0.7, 0.7, 0.25), marble, 0.02)
    box((0, 1.2, 0), (0.66, 0.66, 0.9), marble, 0.015)
    box((0, 1.2, 0.9), (0.74, 0.74, 0.05), mat(0x9a7436, 0.25, 1), 0.01)
    # The case, open, with nothing on its cushion.
    ball((0, 1.2, 0.97), 0.2, mat(0x5a1c34, 0.9, bump=0.2, scale=70), (1, 1, 0.3))
    g = glass()
    for x, y, w, d in ((-0.34, 1.2, 0.01, 0.68), (0.34, 1.2, 0.01, 0.68), (0, 1.54, 0.68, 0.01)):
        box((x, y, 0.95), (w, d, 0.62), g)
    ed = mat(0x9a7436, 0.25, 1)
    for x in (-0.34, 0.34):
        for y in (0.86, 1.54):
            box((x, y, 0.95), (0.02, 0.02, 0.63), ed)
    d = box((0.62, 0.78, 0.95), (0.62, 0.01, 0.62), g, rot=0.7)
    # Rope barriers, one knocked over.
    for x in (-1.15, 1.15):
        cyl((x, 0.5, 0), 0.03, 0.9, ed)
        cyl((x, 0.5, 0), 0.15, 0.03, ed)
        ball((x, 0.5, 0.93), 0.05, ed)
    light('SPOT', (0, 0.2, 4.2), 0xfff0d0, 1500, 0.1, to=(0, 1.2, 0.9), spot=0.5)
    light('AREA', (-3, -2, 4), 0x7f9ae8, 380, 2, to=(0, 2, 1))
    for x in (-3.1, 3.1):
        light('SPOT', (x, 3, 4.6), 0xffc98a, 700, 0.1, to=(x, 5, 1.6), spot=0.8)
    model('fancy_picture_frame_01', (-3.1, 4.85, 1.3), height=1.2)
    model('fancy_picture_frame_02', (3.1, 4.85, 1.3), height=1.2)
    camera((0.5, -2.2, 1.35), (0.05, 1.4, 1.1), 34, focus=3.4, fstop=2.4)
    render('museum', 1280, 720, 80, 0.5, scale=SCALE)


def alley():
    """Under a street lamp: where the narrator does business."""
    reset((0.006, 0.008, 0.02), 1.0)
    sky(low=0x37458a, high=0x070b28, moon_dir=(-0.3, 1, 0.5), halo=0.3)
    cob = brick(0x5a5a66, 0x40404c, 0x15151c, w=0.17, h=0.12, gap=0.014, rough=0.22, bump=0.9)
    box((0, 3, -0.1), (9, 16, 0.1), cob)
    red = brick(0x7a4a3c, 0x5e3a32, 0x2b2424, w=0.24, h=0.08)
    dark = brick(0x5a5560, 0x46424e, 0x222028, w=0.3, h=0.1)
    box((-2.6, 5, 0), (0.6, 12, 7), red)
    box((2.9, 5, 0), (0.6, 12, 7), dark)
    box((-2.28, 5, 0), (0.05, 12, 0.3), dark)
    # A lit window and a door on the left, steps and bins on the right.
    white = mat(0x3a332e, 0.6)
    for y, z in ((3.1, 2.0), (6.4, 2.0), (3.1, 4.3), (6.4, 4.3)):
        box((-2.29, y, z), (0.06, 1.0, 1.35), white, 0.01)
        box((-2.27, y, z + 0.07), (0.06, 0.84, 1.2), glow(0xffb25a, 1.6 if (y, z) != (6.4, 2.0) else 0.05))
        box((-2.24, y, z + 0.07), (0.06, 0.04, 1.2), white)
        box((-2.24, y, z + 0.65), (0.06, 0.84, 0.04), white)
    for y in (4.2, 7.0):
        box((2.58, y, 1.8), (0.06, 0.9, 1.3), glow(0xff9a4a, 0.7))
    model('street_lamp_01', (1.0, 1.55, 0), height=3.0)
    light('SPOT', (1.0, 1.5, 2.75), 0xffc07a, 1500, 0.12, to=(0.85, 1.0, 0), spot=2.3, blend=1)
    light('POINT', (1.0, 1.5, 2.6), 0xffb060, 110, 0.12)
    model('metal_trash_can', (-1.75, 1.7, 0), height=0.72)
    model('wooden_crate_01', (-1.8, 2.5, 0), height=0.5, rot=0.3)
    model('wooden_crate_02', (2.15, 1.9, 0), height=0.6, rot=0.2)
    model('fire_hydrant', (2.1, 1.0, 0), height=0.62)
    model('street_lamp_01', (-1.6, 9.2, 0), height=3.0)
    light('POINT', (-1.6, 9.1, 2.6), 0xffb060, 900, 0.12)
    city(level=-4, near=48, far=230, seed=9, tall=1.0)
    mist((14, 40, 8), (0, 16, -0.05), 0.03, 0xaab4d8)
    light('SUN', (0, 0, 10), 0x8fa6ff, 2.5, 0.05, to=(3, -7, 5))
    camera((0, -2.6, 0.72), (0.12, 1, 0.92), 27, focus=2.9, fstop=2.0)
    render('alley', 1600, 900, 120, 1.0, scale=SCALE)


def belfry():
    """The top of the clock tower: the back of the great dial, lit by the moon, and the works."""
    reset((0.006, 0.008, 0.02), 0.5)
    stone = brick(0x6a6678, 0x524f60, 0x1f1d28, w=0.7, h=0.32, gap=0.012)
    iron = mat(0x2c2b33, 0.45, 0.9, vary=0.3)
    brass = mat(0x8f6a34, 0.35, 1, vary=0.4, scale=5)
    plank = brick(0x5a4030, 0x432f24, 0x140d0a, w=1.8, h=0.18, gap=0.006, rough=0.6, offset=0.4, bump=0.4)
    box((0, 1, -0.1), (10, 9, 0.1), plank)
    for x in (-3.6, 3.6):
        box((x, 1, 0), (0.6, 9, 6), stone)
    # The dial: frosted glass seen from inside, so its numerals run backward.
    R, cy, cz = 1.95, 4.0, 1.75
    m, b = _bsdf_public()
    b.inputs['Base Color'].default_value = rgb(0xcfdcff)
    b.inputs['Emission Color'].default_value = rgb(0xb9ccff)
    b.inputs['Emission Strength'].default_value = 1.15
    b.inputs['Roughness'].default_value = 0.4
    cyl((0.35, cy + 0.1, cz), R, 0.02, m, n=96, rot=(math.pi / 2, 0, 0)).location = (0.35, cy + 0.1, cz)
    for r, t in ((R, 0.09), (R * 0.72, 0.03), (0.16, 0.05)):
        ring((0.35, cy, cz), r, t, iron, rot=(math.pi / 2, 0, 0))
    for i in range(12):
        a = i / 12 * math.tau
        big = i % 3 == 0
        o = box((0, 0, 0), (0.13 if big else 0.07, 0.05, R * 0.24), iron)
        o.location = (0.35 + math.sin(a) * R * 0.86, cy, cz + math.cos(a) * R * 0.86)
        o.rotation_euler = (0, a, 0)
        if big:
            o = box((0, 0, 0), (0.035, 0.05, R * 0.72), iron)
            o.location = (0.35 + math.sin(a) * R * 0.36, cy, cz + math.cos(a) * R * 0.36)
            o.rotation_euler = (0, a, 0)
    for a, l, w in ((0.35, 1.45, 0.07), (-0.95, 0.95, 0.1)):
        o = box((0, 0, 0), (w, 0.03, l), iron)
        o.location = (0.35 + math.sin(a) * l * 0.42, cy + 0.05, cz + math.cos(a) * l * 0.42)
        o.rotation_euler = (0, a, 0)
    # The wall round it.
    vs, fs, n = [], [], 96
    for i in range(n):
        a = i / n * math.tau
        vs.append((0.35 + math.sin(a) * R * 1.02, cy + 0.2, cz + math.cos(a) * R * 1.02))
        q = max(abs(math.sin(a)), abs(math.cos(a)))
        vs.append((0.35 + math.sin(a) / q * 6, cy + 0.2, cz + math.cos(a) / q * 6))
    fs = [(2 * i, 2 * ((i + 1) % n), 2 * ((i + 1) % n) + 1, 2 * i + 1) for i in range(n)]
    mesh(vs, fs, stone)

    def gear(at, r, teeth, w, m, rot=0.0, axis=(math.pi / 2, 0, 0)):
        vs, fs = [], []
        prof = []
        for i in range(teeth):
            for k, (f, q) in enumerate(((0, 1), (0.28, 1), (0.36, 1.12), (0.64, 1.12), (0.72, 1))):
                a = (i + f) / teeth * math.tau + rot
                prof.append((math.cos(a) * r * q, math.sin(a) * r * q))
        inner = [(math.cos(math.atan2(y, x)) * r * 0.8, math.sin(math.atan2(y, x)) * r * 0.8) for x, y in prof]
        n = len(prof)
        for z in (-w / 2, w / 2):
            vs += [(x, y, z) for x, y in prof] + [(x, y, z) for x, y in inner]
        for i in range(n):
            j = (i + 1) % n
            fs += [(i, j, 2 * n + j, 2 * n + i), (n + j, n + i, 3 * n + i, 3 * n + j), (j, i, n + i, n + j), (2 * n + i, 2 * n + j, 3 * n + j, 3 * n + i)]
        o = mesh(vs, fs, m)
        o.location = at
        o.rotation_euler = axis
        for s in range(3):
            b = box((0, 0, 0), (r * 0.12, w * 0.7, r * 1.7), m)
            b.location = at
            b.rotation_euler = (axis[0] - math.pi / 2, s * math.pi / 3 + rot, axis[2])
        c = cyl((0, 0, 0), r * 0.2, w * 1.8, iron)
        c.location = at
        c.rotation_euler = axis

    gear((-2.15, 2.9, 1.5), 0.95, 26, 0.12, brass)
    gear((-2.75, 2.6, 2.95), 0.6, 18, 0.12, iron, 0.1)
    gear((-1.35, 2.7, 0.42), 0.5, 16, 0.12, iron, 0.12)
    gear((2.75, 2.4, 2.5), 0.85, 24, 0.14, brass, 0.05, (math.pi / 2, 0, 0.35))
    gear((2.6, 2.2, 0.95), 0.62, 18, 0.14, iron, 0.0, (math.pi / 2, 0, 0.35))
    for x in (-2.9, 2.9):
        box((x, 1.7, 0), (0.24, 0.24, 6), mat(0x3e2c20, 0.8, bump=0.3, scale=6))
    box((0, 1.7, 3.35), (8, 0.26, 0.26), mat(0x3e2c20, 0.8, bump=0.3, scale=6))
    model('Lantern_01', (1.75, 1.0, 0), height=0.36)
    light('POINT', (1.7, 0.85, 0.24), 0xffa04a, 12, 0.05)
    model('wooden_crate_02', (2.35, 1.3, 0), height=0.5, rot=0.4)
    unseen(light('AREA', (0.35, 3.8, 1.75), 0xa9c0ff, 130, 3, to=(0, -2, 0.2)))
    unseen(light('AREA', (3.5, -2, 2.8), 0xffb070, 30, 1.5, to=(0, 1, 0.5)))
    mist((8, 9, 6), (0, 1, 0), 0.035, 0xaab8e8)
    camera((0, -2.7, 0.7), (0.12, 1, 0.92), 28, focus=3.0, fstop=2.2)
    render('belfry', 1600, 900, 120, 0.5, scale=SCALE)


def citymap():
    """The city from straight above at night, under the map where Leo buys his lair (src/ui/pages/citymap.ts).
    One meter here is ten units of that map, so the two line up."""
    reset()
    sky(0x24305E, 0x0A0E26)
    at = lambda x, y: ((x - 300) / 10, (190 - y) / 10)
    rnd = random.Random(12)
    box((0, 0, -0.5), (90, 60, 0.5), mat(0x3A3A46, 0.45, bump=0.08, scale=3))
    walls = [mat(c, 0.85, vary=0.3, scale=2) for c in (0x6E4A3C, 0x7C7264, 0x58505A, 0x6A6E78)]
    roofs = [mat(c, 0.7, vary=0.35, scale=3, bump=0.1) for c in (0x39404F, 0x5C3A30, 0x4A4650, 0x2F3A3C)]
    grass, stone = mat(0x31472F, 0.95, scale=4, vary=0.4), mat(0x9A927F, 0.7, scale=3)
    leaves = [mat(c, 0.9, scale=5, vary=0.5, bump=0.4) for c in (0x3C5A34, 0x2C4A34)]

    def house(x, y, w, d, h, style):
        box((x, y, 0), (w, d, h), rnd.choice(walls))
        r = rnd.choice(roofs)
        if style == 'gable':
            up, a, b = h + min(w, d) * 0.4, w / 2 + 0.06, d / 2 + 0.06
            pts = [(x - a, y - b, h), (x + a, y - b, h), (x + a, y + b, h), (x - a, y + b, h)]
            long = [(x - a, y, up), (x + a, y, up)] if w > d else [(x, y - b, up), (x, y + b, up)]
            mesh(pts + long, [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)] if w > d else [(1, 2, 5, 4), (3, 0, 4, 5), (0, 1, 4), (2, 3, 5)], r)
            box((x + w * 0.25, y + d * 0.2, h), (0.16, 0.16, up - h + 0.1), walls[0])
        else:
            box((x, y, h), (w * 0.9, d * 0.9, 0.04), r)
            for k in range(2):
                box((x + rnd.uniform(-0.3, 0.3) * w, y + rnd.uniform(-0.3, 0.3) * d, h), (w * 0.2, d * 0.16, 0.25), rnd.choice(roofs))
            if rnd.random() < 0.3:
                box((x + rnd.uniform(-0.2, 0.2) * w, y, h + 0.03), (w * 0.24, d * 0.14, 0.1), glow(0xFFB45E, 1.0))

    def lots(x, y, c, r):
        nx, ny = 4, 3
        tall = 3.4 if c > 3 and r == 2 else 1.9 if c > 3 else 1.3 if c > 1 else 1.0
        for i in range(nx):
            for j in range(ny):
                if (i in (1, 2) and j == 1) and rnd.random() < 0.7:  # a yard in the middle
                    ball((*at(x + 78 * (i + 0.5) / nx, y + 37), 0.2), 0.4, rnd.choice(leaves))
                    continue
                w, d = 7.8 / nx - rnd.uniform(0.05, 0.3), 7.4 / ny - rnd.uniform(0.05, 0.4)
                house(*at(x + 78 * (i + 0.5) / nx, y + 74 * (j + 0.5) / ny), w, d, tall * rnd.uniform(0.6, 1.5), 'gable' if c < 2 and rnd.random() < 0.75 else 'flat')

    for r in range(3):
        for c in range(6):
            x, y = 24 + c * 94, 30 + r * 92
            mx, my = at(x + 39, y + 37)
            box((mx, my, 0), (8.1, 7.7, 0.06), mat(0x5E5B60, 0.7, scale=4))
            if (c, r) == (1, 0):  # the Corner Gallery: skylights
                box((mx, my, 0), (6.4, 5.6, 1.7), stone, 0.05)
                box((mx, my, 1.7), (5.8, 5.0, 0.06), roofs[0])
                for k in range(3):
                    box((mx - 1.8 + k * 1.8, my, 1.7), (1.1, 3.4, 0.2), glow(0xFFB45E, 0.7))
            elif (c, r) == (2, 1):  # the City Museum: a dome and two wings
                box((mx, my, 0), (7.4, 3.2, 1.6), stone, 0.05)
                box((mx, my, 0), (3.2, 6.4, 1.8), stone, 0.05)
                cyl((mx, my, 1.8), 1.5, 0.5, stone)
                ball((mx, my, 2.3), 1.35, mat(0x4E8A7C, 0.45, 0.4, vary=0.3))
                ball((mx, my, 3.6), 0.16, glow(0xFFE2A8, 2))
            elif (c, r) == (4, 1):  # the park
                box((mx, my, 0), (8.0, 7.6, 0.1), grass)
                cyl((mx + 0.4, my - 0.6, 0.1), 1.3, 0.03, mat(0x16283A, 0.08))
                for k in range(34):
                    a, q = rnd.random() * math.tau, rnd.uniform(1.9, 3.6)
                    ball((mx + math.cos(a) * q, my + math.sin(a) * q * 0.92, 0.35), rnd.uniform(0.3, 0.62), rnd.choice(leaves))
            elif (c, r) == (0, 2):  # the abandoned building: dark, with a hole in its roof
                dark = mat(0x4A3A34, 0.95, scale=3, vary=0.5)
                box((mx, my, 0), (6.2, 5.4, 2.0), dark)
                box((mx, my, 2.0), (6.4, 5.6, 0.1), mat(0x3A3230, 0.95, scale=2, vary=0.6, bump=0.3))
                cyl((mx + 1.2, my + 0.6, 2.09), 0.9, 0.02, mat(0x050507, 1), n=7)
                box((mx - 2, my + 1.5, 2.1), (0.6, 0.6, 0.9), walls[0])
                for k in range(5):
                    box((mx + 0.6 + k * 0.3, my + 0.5, 2.11), (0.07, 2.0, 0.05), walls[0], rot=0.1 * k)
                light('SPOT', (mx - 1, my - 1, 16), 0xFFB765, 9000, 0.6, to=(mx, my, 0), spot=0.62, blend=0.7)
            else:
                lots(x, y, c, r)
            for sx, sy in ((-7, -7), (39, -7), (-7, 37)):  # street lamps
                q = at(x + sx, y + sy)
                ball((*q, 0.75), 0.09, glow(0xFFC27A, 9))
                light('POINT', (*q, 1.0), 0xFF9E4A, 150, 0.12)
    # The river along the bottom, and its two bridges.
    bank = [(-5, 330), (60, 319), (130, 322), (200, 337), (260, 341), (320, 336), (400, 326), (470, 329), (530, 336), (605, 329)]
    pts = [(*at(x, y), 0.05) for x, y in bank] + [(*at(605, 420), 0.05), (*at(-5, 420), 0.05)]
    mesh(pts, [tuple(range(len(pts)))[::-1]], mat(0x14283E, 0.12, bump=0.25, scale=2.2, vary=0.3))
    for (xa, ya), (xb, yb) in zip(bank, bank[1:]):
        a, b = at(xa, ya), at(xb, yb)
        box(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0), (math.dist(a, b) + 0.1, 0.3, 0.3), stone, rot=math.atan2(b[1] - a[1], b[0] - a[0]))
    for bx in (205, 487):
        q = at(bx, 362)
        box((q[0], q[1], 0.3), (1.5, 8.4, 0.2), mat(0x6A665E, 0.7))
        for k in range(4):
            for sx in (-0.65, 0.65):
                p = (q[0] + sx, q[1] + 2.8 - k * 1.7)
                ball((*p, 0.8), 0.07, glow(0xFFD59A, 8))
            light('POINT', (q[0], q[1] + 2.8 - k * 1.7, 1.2), 0xFFA95A, 70, 0.1)
    light('SUN', (-30, 40, 40), 0x8FA6FF, 4.5, 0.03, to=(0, 0, 0))
    camera((0, 0, 72), (0, 0.0001, 0), math.degrees(2 * math.atan(19 / 72)))
    render('citymap', 1500, 950, 80, 0.6, scale=SCALE)


def _bsdf_public():
    import kit

    return kit._bsdf('dial')


def _den(level):
    """The hideout, an attic with one round window: a wreck, then comfortable, then a proper headquarters."""
    reset((0.006, 0.008, 0.02), 0.5)
    md = (0.13, 1, 0.13)
    sky(low=0x3d4d95, high=0x0a1030, moon_dir=md, halo=0.5)
    moon(md, 7, 2.0)
    city(level=-24, near=50, far=300, seed=21, tall=1.0)
    old = level == 1
    plank = brick(0x6e4c36, 0x523626, 0x150d09, w=1.9, h=0.19, gap=0.006 if not old else 0.012, rough=0.42 if not old else 0.75, offset=0.4, bump=0.3)
    lath = brick(0x4e3a30, 0x3c2c26, 0x120c0a, w=2.4, h=0.2, gap=0.008, rough=0.8, offset=0.3, bump=0.4)
    beam = mat(0x3a281e, 0.75, bump=0.35, scale=7, stretch=(1, 1, 1))
    iron = mat(0x24222a, 0.5, 0.8)
    box((0, 1, -0.1), (12, 9, 0.1), plank)
    # The end wall, with the round window in it.
    R, y, z = 1.15, 4.6, 1.75
    n = 96
    vs, fs = [], []
    for i in range(n):
        a = i / n * math.tau
        q = max(abs(math.sin(a)), abs(math.cos(a)))
        vs.append((0.5 + math.sin(a) * R, y, z + math.cos(a) * R))
        vs.append((0.5 + math.sin(a) / q * 7, y, z + math.cos(a) / q * 7))
    fs = [(2 * i, 2 * ((i + 1) % n), 2 * ((i + 1) % n) + 1, 2 * i + 1) for i in range(n)]
    mesh(vs, fs, lath)
    ring((0.5, y, z), R, 0.085, beam, rot=(math.pi / 2, 0, 0))
    ring((0.5, y, z), R * 0.42, 0.028, iron, rot=(math.pi / 2, 0, 0))
    for k in range(4):
        a = k * math.pi / 4
        o = box((0, 0, 0), (0.045, 0.05, R * 2), iron)
        o.location = (0.5, y, z)
        o.rotation_euler = (0, a, 0)
    # The slope of the roof on both sides, with its rafters.
    for s in (-1, 1):
        o = box((s * 3.6, 0.6, 0), (0.1, 8.4, 1.0), lath)
        roof = mesh([(s * 3.6, -4, 0.9), (s * 3.6, 5, 0.9), (0, 5, 4.4), (0, -4, 4.4)], [(0, 1, 2, 3)], lath)
        for i in range(5):
            yy = 4.3 - i * 1.35
            L = math.hypot(3.6, 3.5)
            o = box((0, 0, 0), (0.15, 0.17, L), beam)
            o.location = (s * 1.75, yy, 2.62)
            o.rotation_euler = (0, -s * math.atan2(3.6, 3.5), 0)
    for i in (0, 2):
        box((0, 4.3 - i * 1.35, 3.0), (3.0, 0.16, 0.16), beam)
    light('SUN', (0, 0, 10), 0xa9bdff, 4.5 if old else 3, 0.02, to=(-1.6, -8, 4.4))
    unseen(light('AREA', (0.5, 4.3, 1.75), 0x8fa8ff, 40, 2, to=(0, 0, 0)))
    lamps = []
    if old:
        # One bulb, boards over the wall, dust sheets and boxes.
        cyl((-1.0, 2.0, 2.2), 0.006, 1.6, iron, n=8)
        ball((-1.0, 2.0, 2.16), 0.05, glow(0xffc27a, 30))
        lamps.append(((-1.0, 2.0, 2.1), 60))
        model('wooden_crate_01', (-2.7, 3.3, 0), height=0.62, rot=0.3)
        model('wooden_crate_02', (-2.1, 3.7, 0), height=0.5, rot=-0.2)
        model('cardboard_box_01', (2.6, 3.5, 0), height=0.45, rot=0.5)
        model('cardboard_box_01', (2.95, 2.7, 0), height=0.36, rot=1.2)
        model('wooden_bucket_02', (1.0, 2.4, 0), height=0.32)
        model('old_tyre', (-3.0, 2.2, 0), height=0.22)
        model('painted_wooden_bench', (2.5, 1.6, 0), width=1.4, rot=1.4)
        for a, zz in ((0.12, 1.2), (-0.1, 2.15)):
            o = box((0, 0, 0), (2.7, 0.03, 0.2), beam)
            o.location = (0.5, y - 0.12, zz)
            o.rotation_euler = (0, a, 0)
    else:
        rug = mat(0x55202e if level == 2 else 0x23305e, 0.95, bump=0.4, scale=90, vary=0.4)
        cyl((0.3, 2.0, 0), 1.7, 0.02, rug, n=96)
        ring((0.3, 2.0, 0.02), 1.5, 0.014, mat(0xb08a4a, 0.9))
        model('dining_table', (0.35, 2.1, 0), width=1.9, rot=0.0)
        # The plans on the table.
        for x, w, r, c in ((0.1, 0.8, 0.1, 0x35508f), (0.75, 0.5, -0.3, 0xcdbb92)):
            box((x, 2.05, 0.765), (w, 0.5, 0.004), mat(c, 0.8), rot=r)
        model('Lantern_01', (1.05, 2.25, 0.77), height=0.3)
        lamps.append(((1.0, 2.05, 1.05), 20))
        model('wooden_bookshelf_worn', (-2.6, 4.2, 0), height=1.75)
        model('drawer_cabinet', (2.75, 4.1, 0), height=0.95)
        model('treasure_chest', (-2.85, 2.2, 0), height=0.55, rot=1.2)
        model('standing_chalkboard_01', (2.7, 2.6, 0), height=1.5, rot=-0.9)
        model('ArmChair_01', (-2.0, 3.3, 0), height=0.95, rot=0.7)
        cyl((-2.75, 3.5, 0), 0.012, 1.45, iron, n=12)
        cyl((-2.75, 3.5, 1.32), 0.2, 0.26, glow(0xffb765, 2.0), r2=0.12)
        lamps.append(((-2.6, 3.3, 1.4), 45))
        lamps.append(((2.4, 3.6, 1.5), 22))
        # Strings of small lights along the beams.
        for i in range(26):
            x = -2.9 + i * 0.232
            ball((x, 2.9, 2.62 + 0.14 * math.cos((x % 1.16) / 1.16 * math.tau) - 0.05), 0.017, glow(0xffc070, 25))
        if level == 3:
            model('sofa_02', (2.45, 1.4, 0), width=1.7, rot=-1.25)
            model('vintage_grandfather_clock_01', (-1.35, 4.35, 0), height=1.9)
            model('fancy_picture_frame_01', (2.3, 4.55, 1.35), height=0.75)
            model('fancy_picture_frame_02', (-0.95, 4.55, 2.35), height=0.45)
            model('gothic_statue', (1.95, 4.2, 0), height=1.1)
            model('concrete_cat_statue', (-1.75, 1.6, 0), height=0.7, rot=0.4)
            model('potted_plant_02', (3.1, 0.9, 0), height=0.8)
            model('brass_candleholders', (-0.35, 2.2, 0.77), height=0.3)
            lamps.append(((-0.35, 2.05, 1.15), 14))
            model('ornate_mirror_01', (-3.2, 1.2, 0), height=1.5, rot=1.3)
    for at, power in lamps:
        light('POINT', at, 0xffa552, power, 0.08)
    mist((9, 10, 5), (0, 1, 0), 0.02, 0xaab4d8)
    camera((0, -3.0, 1.12), (0.12, 2, 1.2), 40, focus=4.2, fstop=3.2)
    render(f'den{level}', 1600, 900, 110, 1.8 if old else 1.4, scale=SCALE)


def den1():
    _den(1)


def den2():
    _den(2)


def den3():
    _den(3)


PLATES = {k: v for k, v in list(globals().items()) if not k.startswith('_') and getattr(v, '__module__', '') == '__main__'}
if __name__ == '__main__':
    names = [a for a in sys.argv[1:] if not a.startswith('-')] or list(PLATES)
    for n in names:
        PLATES[n]()
