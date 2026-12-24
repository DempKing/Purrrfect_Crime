"""Furniture for the heists that no downloaded model covers, as 8-direction sprite strips in art/sprites, seen by
the game's own camera (the same strips tools/bake.mjs makes from .glb models).

    python tools/plates/props.py [--preview] [name ...]

One unit is a tile. Every piece stands on the middle of its tile and faces -y (in the game: down the map)."""
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Euler, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
from kit import ball, box, brick, cyl, glow, light, mat, mesh, ring
from loot import gold, silver, tube

HALF = math.pi / 2
SCALE = 2  # stored pixels per game pixel
TILE = 96 / math.sqrt(2)  # game pixels per tile, across the screen
W, H, FOOT = 112, 104, 74  # the frame, and how far down it the middle of the tile is (game pixels)


def slot_machine(body, seed):
    """Two machines back to back: a lacquered cabinet, three lit reels, a lever, and a sign on top."""
    lacquer, brass, dark = mat(body, 0.22, 0.1, vary=0.08), gold(), mat(0x14121A, 0.4)
    box((0, 0, 0), (0.7, 0.62, 0.05), dark)
    box((0, 0, 0.05), (0.64, 0.5, 0.42), lacquer, 0.02)
    box((0, 0, 0.47), (0.56, 0.3, 0.2), lacquer, 0.03)
    for x in (-0.325, 0.325):
        for y in (-0.245, 0.245):
            box((x, y, 0.05), (0.018, 0.03, 0.42), brass, 0.004)
        box((x, 0, 0.14), (0.012, 0.36, 0.24), mat(0x201418, 0.5), 0.004)  # the service door
    cherry, bell, bar = glow(0xD02030, 0.9), glow(0xE8A020, 0.9), glow(0x208048, 0.9)
    for s in (-1, 1):
        box((0, s * 0.262, 0.2), (0.52, 0.03, 0.2), brass, 0.008)  # the window of reels
        for i in range(3):
            x = (i - 1) * 0.155
            box((x, s * 0.274, 0.225), (0.14, 0.02, 0.15), glow(0xFFF0CC, 0.85), 0.004)
            ball((x, s * 0.284, 0.3), 0.034, (cherry, bell, bar)[(i * 2 + seed + (s > 0)) % 3], (1, 0.35, 1))
        box((0, s * 0.3, 0.15), (0.54, 0.1, 0.03), brass, 0.008)  # the ledge with its buttons
        for i in range(4):
            cyl((-0.18 + i * 0.12, s * 0.31, 0.18), 0.018, 0.012, glow((0xFF5040, 0xFFD060, 0x60D0FF, 0x70E090)[i], 1.2), n=16)
        box((0, s * 0.262, 0.07), (0.2, 0.02, 0.05), dark, 0.004)  # the coin tray
        box((0, s * 0.152, 0.5), (0.48, 0.012, 0.13), glow(0xFFB040, 0.8), 0.004)  # the sign
        for i in range(3):
            box(((i - 1) * 0.13, s * 0.16, 0.525), (0.06, 0.01, 0.08), glow(0xC01828, 0.8), 0.002)
    tube([(0.33, 0, 0.3), (0.39, 0, 0.32), (0.4, 0, 0.5)], 0.011, silver())
    ball((0.4, 0, 0.52), 0.032, mat(0xB01020, 0.2))
    cyl((0, 0, 0.67), 0.05, 0.02, brass, n=24)
    ball((0, 0, 0.71), 0.045, glow(0xFFD070, 1.5))


def theater_seat():
    """A tip-up seat in crimson velvet, with gilt scrolls and wooden arms."""
    velvet, wood, brass = mat(0xB02036, 0.85, bump=0.12, scale=24, vary=0.3), mat(0x7A4A2C, 0.35, scale=9, stretch=(1, 6, 1)), gold()
    box((0, -0.04, 0.16), (0.62, 0.5, 0.09), velvet, 0.04)
    box((0, 0.25, 0.13), (0.66, 0.1, 0.46), wood, 0.03, tilt=(-0.12, 0))
    box((0, 0.2, 0.2), (0.58, 0.09, 0.36), velvet, 0.04, tilt=(-0.12, 0))
    for x in (-0.19, 0, 0.19):
        for z in (0.32, 0.45):
            ball((x + (0.095 if z > 0.4 else 0) - 0.045, 0.155 + (z - 0.3) * 0.1, z), 0.012, brass)
    for s in (-1, 1):
        box((s * 0.36, 0.0, 0.0), (0.05, 0.42, 0.3), wood, 0.015)
        box((s * 0.36, -0.03, 0.3), (0.075, 0.46, 0.035), wood, 0.015)
        cyl((0, 0, 0), 0.045, 0.054, brass, n=24, rot=(0, HALF, 0)).location = (s * 0.36, -0.24, 0.27)
    ring((0, 0.27, 0.6), 0.05, 0.012, brass, rot=(HALF, 0, 0))


def kennel():
    """A plank kennel with a shingled roof and a bowl; the dog's nose is just inside the door."""
    planks = brick(0xB07448, 0x935C38, 0x2C1A10, w=2, h=0.075, gap=0.006, rough=0.8, bump=0.4)
    shingle = brick(0x6C7286, 0x565C70, 0x0C0E14, w=0.11, h=0.07, gap=0.006, rough=0.75, bump=0.5)
    black, fur = mat(0x050406, 1), mat(0xB08450, 0.95, scale=40, vary=0.5, bump=0.5)
    box((0, 0, 0), (0.72, 0.72, 0.04), mat(0x3A2A20, 0.8))
    box((0, 0.02, 0.04), (0.6, 0.62, 0.3), planks)
    mesh([(-0.3, -0.29, 0.34), (0.3, -0.29, 0.34), (0, -0.29, 0.58), (-0.3, 0.33, 0.34), (0.3, 0.33, 0.34), (0, 0.33, 0.58)], [(0, 1, 2), (4, 3, 5)], planks)
    for s in (-1, 1):
        a = math.atan2(0.24, 0.3)
        box((s * 0.18, 0.0, 0.42), (0.47, 0.78, 0.035), shingle, 0.004, tilt=(0, s * a))
    box((0, -0.292, 0.04), (0.26, 0.012, 0.17), black)
    cyl((0, 0, 0), 0.13, 0.012, black, n=40, rot=(HALF, 0, 0)).location = (0, -0.292, 0.21)
    ball((0, -0.3, 0.09), 0.075, fur, (1, 1.1, 0.75))
    ball((0, -0.375, 0.1), 0.024, mat(0x0A080A, 0.2), (1.1, 0.8, 0.8))
    for s in (-1, 1):
        ball((s * 0.07, -0.33, 0.055), 0.036, fur, (0.9, 1.5, 0.6))
    cyl((0.26, -0.4, 0.0), 0.08, 0.045, silver(), r2=0.065, n=32)


PROPS = {
    'slot_red': lambda: slot_machine(0x8E1626, 0),
    'slot_green': lambda: slot_machine(0x0F5A48, 1),
    'slot_blue': lambda: slot_machine(0x1C3478, 2),
    'theater_seat': theater_seat,
    'kennel': kennel,
}


def frames(name, preview):
    """Renders the piece at eight turns of the game's camera, side by side."""
    s = bpy.context.scene
    turn = bpy.data.objects.new('turn', None)
    s.collection.objects.link(turn)
    bpy.context.view_layer.update()
    for o in list(s.objects):
        if o.type in ('MESH', 'CURVE') and not o.parent:
            o.parent = turn
    # The game looks along the map's diagonal, down at 30 degrees.
    d = Vector((math.cos(math.radians(30)) / math.sqrt(2), -math.cos(math.radians(30)) / math.sqrt(2), 0.5))
    cam = bpy.data.cameras.new('c')
    cam.type = 'ORTHO'
    cam.sensor_fit = 'HORIZONTAL'
    cam.ortho_scale = W / TILE
    c = bpy.data.objects.new('c', cam)
    c.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    up = c.rotation_euler.to_matrix() @ Vector((0, 1, 0))
    c.location = d * 12 + up * ((FOOT - H / 2) / TILE)
    s.collection.objects.link(c)
    s.camera = c
    light('AREA', (0.4, -3.4, 3.6), 0xFFE2BC, 120, 1.6, (0, 0, 0.2))
    light('AREA', (3.4, 1.2, 2.2), 0xA9BAFF, 45, 2, (0, 0, 0.2))
    light('AREA', (-2, 2.5, 3), 0xC8D2FF, 50, 1.5, (0, 0, 0.3))
    r = s.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = W * SCALE, H * SCALE, 100
    r.film_transparent = True
    r.image_settings.file_format, r.image_settings.color_mode = 'PNG', 'RGBA'
    s.cycles.samples = 24 if preview else 96
    s.view_settings.look = 'AgX - Medium High Contrast'
    s.view_settings.exposure = 0.35
    strip = np.zeros((H * SCALE, W * SCALE * 8, 4), np.float32)
    for i in range(8):
        turn.rotation_euler = Euler((0, 0, -i * math.pi / 4))
        r.filepath = f'/tmp/prop_{name}_{i}.png'
        bpy.ops.render.render(write_still=True)
        img = bpy.data.images.load(r.filepath)
        px = np.empty(W * SCALE * H * SCALE * 4, np.float32)
        img.pixels.foreach_get(px)
        strip[:, i * W * SCALE : (i + 1) * W * SCALE] = px.reshape(H * SCALE, W * SCALE, 4)
        bpy.data.images.remove(img)
    out = bpy.data.images.new('strip', W * SCALE * 8, H * SCALE, alpha=True)
    out.pixels.foreach_set(strip.ravel())
    out.file_format = 'WEBP'
    folder = '/tmp/props' if preview else os.path.join(kit.ROOT, 'art', 'sprites')
    os.makedirs(folder, exist_ok=True)
    out.filepath_raw = os.path.join(folder, name + '.webp')
    out.save(quality=86)


def main():
    args = [a for a in sys.argv[1:] if a != '--preview']
    preview = '--preview' in sys.argv
    book = os.path.join(kit.ROOT, 'art', 'sprites', 'manifest.json')
    for name in args or PROPS:
        kit.reset((0.2, 0.21, 0.27))
        PROPS[name]()
        frames(name, preview)
        if not preview:
            m = json.load(open(book))
            m[name] = {'w': W * SCALE, 'h': H * SCALE, 'ax': W * SCALE / 2, 'ay': FOOT * SCALE, 'scale': SCALE, 'mount': 'floor', 'size': {'w': 0.7, 'd': 0.6, 'h': 42}}
            with open(book, 'w') as f:
                json.dump(dict(sorted(m.items())), f, indent=1)
                f.write('\n')
        print('done', name, flush=True)


if __name__ == '__main__':
    main()
