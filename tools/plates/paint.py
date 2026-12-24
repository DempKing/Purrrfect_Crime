"""The canvases for the loot paintings (see loot.py): sketched here, then smeared into brushwork.
Portraits sit the game's own cast, from the pictures sitters.mjs takes.

    python tools/plates/paint.py <sitters folder> <out folder>       # needs Pillow and numpy"""
import math
import os
import random
import re
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageOps

W, H = 500, 400
SITTERS, OUT = sys.argv[1], sys.argv[2]


def grad(top, low):
    k = np.linspace(0, 1, H)[:, None, None]
    a = np.array(top) * (1 - k) + np.array(low) * k
    return Image.fromarray(np.repeat(a, W, 1).astype('uint8'))


def cloudy(im, seed, much=26):
    """Uneven paint underneath."""
    r = np.random.default_rng(seed)
    n = Image.fromarray(r.integers(0, 255, (9, 12), 'uint8')).resize((W, H), Image.BICUBIC)
    a = np.asarray(im).astype('float32') + (np.asarray(n).astype('float32')[..., None] - 128) / 128 * much
    return Image.fromarray(a.clip(0, 255).astype('uint8'))


def oil(im, seed, brush=7, craquelure=True):
    """Turns a picture into dabs of paint, with the light catching their edges and old varnish on top."""
    im = im.filter(ImageFilter.ModeFilter(brush)).filter(ImageFilter.SMOOTH)
    r = np.random.default_rng(seed)
    n = Image.fromarray(r.integers(60, 195, (H, W), 'uint8')).filter(ImageFilter.GaussianBlur(1.2))
    n = n.rotate(28, Image.BICUBIC, fillcolor=128).filter(ImageFilter.EMBOSS)
    out = np.asarray(im).astype('float32') * (0.8 + np.asarray(n).astype('float32')[..., None] / 128 * 0.2)
    im = Image.fromarray(out.clip(0, 255).astype('uint8'))
    if craquelure:
        im = Image.blend(im, Image.new('RGB', (W, H), (150, 105, 45)), 0.1)
    y, x = np.mgrid[0:H, 0:W]
    v = 1 - 0.5 * (((x / W - 0.5) * 1.5) ** 2 + ((y / H - 0.5) * 1.5) ** 2)
    return Image.fromarray((np.asarray(im) * v[..., None]).clip(0, 255).astype('uint8'))


def sitter(name, size=430, flip=False):
    s = Image.open(os.path.join(SITTERS, name + '.png')).convert('RGBA').resize((size, size), Image.LANCZOS)
    return ImageOps.mirror(s) if flip else s


def portrait(name, top, low, seed, size=460, flip=False, warm=1.0):
    im = cloudy(grad(top, low), seed)
    s = sitter(name, size, flip)
    im.paste(s, ((W - size) // 2, H - size + 40), s)
    return ImageEnhance.Color(im).enhance(warm)


def sea(d, y0, colors, seed, tall=16):
    r = random.Random(seed)
    for k, c in enumerate(colors):
        y = y0 + k * (H - y0) / len(colors)
        a, b = r.uniform(0.02, 0.04), r.random() * 6
        pts = [(x, y + math.sin(x * a + b) * tall + math.sin(x * a * 2.3 + b) * tall * 0.4) for x in range(0, W + 8, 8)]
        d.polygon(pts + [(W, H), (0, H)], fill=c)
        d.line(pts, fill=tuple(min(255, v + 45) for v in c), width=3)


def fish(d, x, y, s, body, dark):
    d.polygon([(x + s * 0.8, y), (x + s * 1.35, y - s * 0.38), (x + s * 1.35, y + s * 0.38)], fill=dark)
    d.ellipse((x - s, y - s * 0.4, x + s, y + s * 0.4), fill=body)
    d.chord((x - s, y - s * 0.4, x + s, y + s * 0.4), 200, 340, fill=dark)
    d.ellipse((x - s * 0.72, y - s * 0.14, x - s * 0.58, y), fill=(15, 15, 20))
    d.arc((x - s * 0.6, y - s * 0.3, x - s * 0.2, y + s * 0.3), -70, 70, fill=dark, width=3)


def paint(name):
    seed = sum(ord(c) * (i + 1) for i, c in enumerate(name))
    r = random.Random(seed)
    umber, night = ((70, 50, 34), (22, 15, 12)), ((44, 52, 74), (14, 14, 22))
    if re.search('pug|fishmonger', name):
        return oil(portrait('captain' if 'prize' in name else 'watch', *umber, seed, 470, warm=0.8), seed)
    if 'earring' in name:
        im = portrait('luna', (30, 32, 34), (12, 12, 14), seed, 480)
        d = ImageDraw.Draw(im)
        d.ellipse((318, 212, 344, 242), fill=(238, 232, 220))
        d.ellipse((323, 217, 331, 226), fill=(255, 255, 255))
        return oil(im, seed)
    if re.search('gentleman|old_master', name):
        return oil(portrait('narrator', *umber, seed, 480, 'old' in name, 0.75), seed)
    if 'chairman' in name:
        return oil(portrait('sammy', (62, 30, 30), (20, 10, 12), seed, 480), seed)
    if 'self_portrait' in name:
        return oil(portrait('mittens', (86, 120, 130), (40, 66, 88), seed, 480, warm=1.3), seed, 9, False)
    if 'blue_period' in name:
        g = ImageOps.grayscale(portrait('leo', (120, 130, 140), (50, 56, 70), seed, 480))
        return oil(ImageOps.colorize(g, (8, 16, 44), (205, 225, 240), (52, 92, 150)), seed, 9, False)
    if re.search('mona_lisa|drawing', name) and 'kraken' not in name:
        g = ImageOps.grayscale(portrait('luna' if 'mona' in name else 'prof', (235, 235, 235), (200, 200, 200), 1, 470))
        e = ImageOps.invert(ImageOps.autocontrast(g.filter(ImageFilter.FIND_EDGES)))
        g = ImageChops.multiply(ImageOps.autocontrast(g, 2).point(lambda v: 110 + v * 0.57), e)
        return ImageOps.colorize(g, (52, 32, 20), (232, 214, 178))
    if 'kraken' in name:
        im = Image.new('RGB', (W, H), (226, 212, 180))
        d = ImageDraw.Draw(im)
        for k in range(8):
            a = k / 8 * math.pi + math.pi * 0.02
            x, y = 250 + math.cos(a) * 60, 190 + math.sin(a) * 40
            for i in range(46):
                t = i / 46
                x += math.cos(a + math.sin(t * 5 + k) * 1.4) * 5.4
                y += math.sin(a + math.sin(t * 5 + k) * 1.4) * 4.6
                q = 17 * (1 - t) + 2
                d.ellipse((x - q, y - q, x + q, y + q), fill=(26, 24, 34))
        d.ellipse((180, 50, 320, 230), fill=(26, 24, 34))
        for x in (215, 262):
            d.ellipse((x, 140, x + 24, 160), fill=(226, 212, 180))
        return im.filter(ImageFilter.GaussianBlur(0.8))
    if 'scream' in name:
        y, x = np.mgrid[0:H, 0:W]
        s = np.sin(y * 0.07 + np.sin(x * 0.012 + 1) * 3)[..., None]
        low = np.sin((x + y) * 0.05 + np.sin(y * 0.02) * 2)[..., None]
        a = np.where((y < 210)[..., None], np.array((214, 104, 38)) + s * np.array((30, 46, 20)), np.array((42, 58, 92)) + low * np.array((26, 26, 30)))
        im = Image.fromarray(a.clip(0, 255).astype('uint8'))
        c = sitter('mittens', 440)
        im.paste(c, (30, 0), c)
        return oil(im, seed, 9, False)
    if 'poker' in name:
        im = cloudy(grad((70, 34, 24), (24, 12, 12)), seed)
        for n, x, s, f in (('sniffer', -30, 270, False), ('watch', 120, 290, False), ('captain', 270, 270, True)):
            c = sitter(n, s, f)
            im.paste(c, (x, 60 if n != 'watch' else 30), c)
        d = ImageDraw.Draw(im)
        d.ellipse((-40, 270, 540, 520), fill=(28, 84, 50), outline=(84, 48, 24), width=14)
        for i in range(7):
            x, y = 80 + i * 52, 312 + 12 * (i % 3)
            d.polygon([(x, y), (x + 30, y - 6), (x + 38, y + 32), (x + 8, y + 38)], fill=(238, 230, 212), outline=(90, 60, 50))
            d.ellipse((x + 14, y + 10, x + 24, y + 20), fill=(170, 30, 36) if i % 2 else (20, 20, 26))
        return oil(im, seed, 5)
    if 'invisible' in name:
        return cloudy(Image.new('RGB', (W, H), (236, 230, 216)), seed, 6)
    if 'rooftop_sunset' in name:
        im = cloudy(grad((92, 66, 120), (250, 168, 86)), seed, 30)
        d = ImageDraw.Draw(im)
        d.ellipse((290, 170, 370, 250), fill=(255, 232, 160))
        for layer, c in enumerate(((128, 74, 84), (72, 42, 66), (28, 20, 40))):
            x = -20
            while x < W:
                w, h = r.randint(36, 86), 230 + layer * 46 - r.randint(0, 80)
                d.rectangle((x, h, x + w, H), fill=c)
                if r.random() < 0.6:
                    d.polygon([(x - 4, h), (x + w / 2, h - 34), (x + w + 4, h)], fill=c)
                for _ in range(4 if layer else 0):
                    a, b = x + r.randint(6, w - 10), h + r.randint(16, 90)
                    d.rectangle((a, b, a + 7, b + 11), fill=(255, 206, 110))
                x += w
        return oil(im, seed)
    if 'storm' in name:
        im = cloudy(grad((36, 44, 62), (128, 134, 130)), seed, 46)
        d = ImageDraw.Draw(im)
        sea(d, 230, [(62, 88, 98), (40, 66, 82), (24, 46, 64), (14, 28, 46)], seed, 26)
        d.polygon([(190, 232), (330, 212), (308, 262), (214, 274)], fill=(44, 26, 18))
        d.line((250, 240, 232, 96), fill=(40, 26, 18), width=6)
        d.polygon([(236, 104), (310, 150), (252, 206)], fill=(214, 200, 170))
        d.polygon([(230, 120), (180, 190), (244, 208)], fill=(188, 172, 146))
        return oil(im, seed)
    if 'underwater' in name:
        im = cloudy(grad((236, 150, 90), (12, 40, 84)), seed, 30)
        d = ImageDraw.Draw(im)
        for i in range(9):
            fish(d, r.randint(40, 440), r.randint(120, 320), r.randint(12, 30), (224, 170, 90), (150, 80, 60))
        for i in range(16):
            x = r.randint(0, W)
            d.line([(x + math.sin(k * 0.9 + i) * 9, H - k * 12) for k in range(r.randint(5, 13))], fill=(20, 74, 72), width=9)
        return oil(im, seed)
    if re.search('still_life|tuna', name):
        im = cloudy(grad((58, 44, 34), (26, 18, 14)), seed)
        d = ImageDraw.Draw(im)
        d.rectangle((0, 280, W, H), fill=(94, 56, 32))
        d.ellipse((60, 240, 400, 345), fill=(214, 206, 188), outline=(150, 136, 118), width=5)
        fish(d, 220, 282, 104, (146, 160, 168), (74, 92, 108))
        fish(d, 250, 256, 84, (184, 160, 130), (120, 84, 66))
        for x, y in ((420, 280), (446, 306), (396, 318)):
            d.ellipse((x - 30, y - 28, x + 30, y + 28), fill=(224, 176, 44))
            d.ellipse((x - 18, y - 18, x - 2, y - 6), fill=(250, 226, 130))
        d.rectangle((66, 120, 106, 250), fill=(30, 58, 42))
        d.rectangle((78, 78, 94, 124), fill=(30, 58, 42))
        d.rectangle((72, 130, 78, 240), fill=(120, 160, 130))
        return oil(im, seed)
    if 'lilies' in name:
        im = cloudy(grad((84, 128, 142), (40, 78, 104)), seed, 60)
        d = ImageDraw.Draw(im)
        for i in range(26):
            x, y = r.randint(0, W), r.randint(60, H)
            q = 16 + y * 0.09
            d.ellipse((x - q, y - q * 0.4, x + q, y + q * 0.4), fill=r.choice([(74, 130, 82), (104, 152, 92), (52, 104, 84)]))
            if i % 3 == 0:
                d.ellipse((x - 10, y - 16, x + 10, y - 2), fill=(238, 190, 206))
        for i in range(4):
            fish(d, r.randint(70, 420), r.randint(150, 350), 26, (240, 130, 48), (206, 84, 30))
        return oil(im, seed, 9, False)
    if 'yarn' in name:
        im = cloudy(Image.new('RGB', (W, H), (226, 212, 184)), seed, 14)
        d = ImageDraw.Draw(im)
        d.ellipse((130, 70, 390, 330), fill=(176, 40, 44))
        for i in range(34):
            a = r.randint(0, 360)
            q = r.randint(20, 125)
            d.arc((260 - q, 200 - q * r.uniform(0.4, 1), 260 + q, 200 + q), a, a + 150, fill=r.choice([(222, 92, 80), (120, 20, 32), (242, 150, 120)]), width=5)
        d.line([(350, 300), (420, 340), (470, 320), (500, 350)], fill=(176, 40, 44), width=8)
        return oil(im, seed, 5, False)
    if 'pop_art' in name:
        im = Image.new('RGB', (W, H))
        d = ImageDraw.Draw(im)
        for i, (a, b) in enumerate((((240, 196, 40), (214, 48, 70)), ((40, 150, 170), (244, 132, 40)), ((226, 70, 130), (40, 60, 130)), ((90, 170, 90), (240, 226, 120)))):
            x, y = (i % 2) * 250, (i // 2) * 200
            d.rectangle((x, y, x + 250, y + 200), fill=a)
            d.rounded_rectangle((x + 40, y + 56, x + 210, y + 156), 26, fill=b, outline=(20, 18, 24), width=5)
            fish(d, x + 112, y + 106, 46, (242, 238, 226), (20, 18, 24))
        return im
    # Shapes that are, if you squint, a mouse.
    im = cloudy(Image.new('RGB', (W, H), (206, 188, 152)), seed, 22)
    d = ImageDraw.Draw(im)
    for _ in range(26):
        x, y, q = r.randint(20, 480), r.randint(20, 380), r.randint(30, 110)
        c = r.choice([(150, 60, 44), (56, 82, 104), (206, 150, 60), (92, 78, 60), (226, 210, 180), (38, 36, 44)])
        d.polygon([(x + math.cos(a + r.random()) * q, y + math.sin(a + r.random()) * q) for a in (0, 1.7, 3.4, 4.9)], fill=c, outline=(40, 30, 28))
    for x in (190, 310):
        d.polygon([(x - 50, 110), (x, 60), (x + 50, 110), (x, 160)], fill=(120, 116, 122), outline=(30, 26, 30), width=4)
    d.polygon([(150, 140), (350, 130), (300, 330), (240, 350)], fill=(156, 148, 146), outline=(30, 26, 30), width=4)
    d.polygon([(250, 136), (350, 130), (300, 330)], fill=(110, 104, 112), outline=(30, 26, 30), width=4)
    d.ellipse((196, 184, 224, 212), fill=(20, 18, 22))
    d.ellipse((282, 176, 304, 206), fill=(226, 190, 60))
    return oil(im, seed, 5, False)


os.makedirs(OUT, exist_ok=True)
for line in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art', 'LOOT_LIST.md')):
    g = re.match(r'\| .+ \| painting \| `loot_(\w+)\.webp`', line)
    if g and not re.search('papyrus|star_chart|sea_chart|charter', g[1]):
        paint(g[1]).convert('RGB').save(os.path.join(OUT, g[1] + '.png'))
