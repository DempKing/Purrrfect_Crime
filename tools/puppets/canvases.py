"""Paints the cast into the framed pictures among the loot (art/models/loot_*.webp), from their paintings.

    python3 tools/puppets/canvases.py      then: node tools/prep-art.mjs

Every framed picture is the same frame from the same angle, so the canvas is found once, in the blank one.
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

from make import captain

ART = Path(__file__).resolve().parents[2] / "art/models"
SIZE = (520, 400)


def canvas_corners():
    a = np.array(Image.open(ART / "loot_invisible_painting.webp").convert("RGBA")).astype(int)
    pale = (a[..., 3] > 250) & (a[..., :3].min(2) > 165) & (a[..., :3].max(2) - a[..., :3].min(2) < 40)
    pale = cv2.morphologyEx(pale.astype(np.uint8), cv2.MORPH_OPEN, np.ones((9, 9)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(pale)
    big = (lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    ys, xs = np.nonzero(big)
    p, m = xs + ys, xs - ys
    return np.float32([[xs[i], ys[i]] for i in (p.argmin(), m.argmax(), p.argmax(), m.argmin())]), a


def backdrop(inner, outer):
    w, h = SIZE
    y, x = np.mgrid[0:h, 0:w]
    d = np.clip(np.hypot((x - w / 2) / w, (y - h * 0.4) / h) * 1.7, 0, 1)[..., None]
    # Broad strokes.
    rng = np.random.default_rng(4)
    rough = cv2.GaussianBlur(rng.normal(0, 60, (h, w)).astype(np.float32), (0, 0), 6)[..., None]
    return Image.fromarray(np.clip(np.array(inner) * (1 - d) + np.array(outer) * d + rough, 0, 255).astype(np.uint8))


def sitter(name, tall):
    """Somebody from the cast, cropped to themselves."""
    if name == "captain":
        im = captain(Image.open(ART / "anim_guard_idle.webp").convert("RGBA"))
    else:
        im = Image.open(ART / f"{name}.webp").convert("RGBA")
    im = im.crop(im.getbbox())
    return im.resize((round(im.width * tall / im.height), tall), Image.LANCZOS)


def portrait(name, tall, inner, outer, x=0.5, top=14):
    im = backdrop(inner, outer)
    s = sitter(name, tall)
    im.paste(s, (round(SIZE[0] * x - s.width / 2), top), s)
    return im


def gray(im, dark, light, contrast=1.0):
    return ImageOps.colorize(ImageEnhance.Contrast(ImageOps.grayscale(im)).enhance(contrast), dark, light)


def poker(right):
    im = backdrop((96, 60, 34), (28, 16, 12))
    for n, tall, x, top in (("anim_dog_idle", 330, 0.18, 90), (right, 520, 0.52, 20), ("anim_guard_idle", 520, 0.84, 34)):
        s = sitter(n, tall)
        im.paste(s, (round(SIZE[0] * x - s.width / 2), top), s)
    table = Image.new("RGBA", SIZE)
    a = np.zeros((SIZE[1], SIZE[0], 4), np.uint8)
    cv2.ellipse(a, (260, 420), (330, 130), 0, 0, 360, (28, 92, 58, 255), -1)
    cv2.ellipse(a, (260, 420), (330, 130), 0, 0, 360, (92, 52, 26, 255), 12)
    for i, x in enumerate((90, 128, 236, 274, 400, 438)):
        box = cv2.boxPoints(((x, 344 + (i % 2) * 5), (30, 42), -12 + i * 6)).astype(int)
        cv2.fillPoly(a, [box], (246, 240, 224, 255))
        cv2.circle(a, (x, 344 + (i % 2) * 5), 5, (176, 32, 40, 255) if i % 2 else (26, 24, 32, 255), -1)
    table = Image.fromarray(a, "RGBA")
    im.paste(table, (0, 0), table)
    return im


UMBER = ((116, 78, 44), (30, 18, 12))
PICTURES = {
    "oil_portrait_of_a_pug": lambda: portrait("anim_guard_idle", 760, *UMBER),
    "portrait_of_the_fou": lambda: portrait("anim_guard_idle", 700, (70, 84, 70), (18, 24, 22)),
    "portrait_of_a_prize": lambda: portrait("captain", 740, *UMBER),
    "portrait_of_a_gentleman_cat": lambda: portrait("cat_leo", 620, (110, 72, 50), (32, 16, 16)),
    "forged_old_master": lambda: gray(portrait("cat_leo", 640, *UMBER), (30, 16, 8), (236, 200, 140), 1.1),
    "portrait_of_the_chairman": lambda: portrait("cat_sammy", 620, (110, 44, 40), (30, 12, 16)),
    "self_portrait": lambda: portrait("cat_mittens", 600, (96, 150, 170), (34, 66, 98)),
    "lot_19_cat": lambda: portrait("cat_luna", 640, (60, 66, 84), (14, 14, 22)),
    "the_blue_period_cat": lambda: gray(portrait("cat_leo", 620, (120, 150, 190), (30, 50, 90)), (10, 20, 56), (190, 216, 246), 1.2),
    "the_missing_mona_lisa": lambda: gray(portrait("cat_luna", 620, (190, 170, 130), (120, 100, 70)), (64, 40, 20), (240, 220, 170), 1.3),
    "engravers_original": lambda: gray(portrait("cat_prof", 560, (236, 230, 214), (206, 196, 176)), (60, 48, 40), (240, 230, 206), 1.2),
    "the_scream": lambda: portrait("cat_mittens", 560, (250, 140, 50), (120, 40, 60)),
    "dog_playing_poker": lambda: poker("captain"),
    "poker_night_dogs": lambda: poker("captain"),
}


def main():
    corners, blank = canvas_corners()
    w, h = SIZE
    m = cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), corners)
    H, W = blank.shape[:2]
    inside = cv2.warpPerspective(np.full((h, w), 255, np.uint8), m, (W, H))
    shade = np.clip(blank[..., :3].mean(2) / 215, 0.55, 1.08)[..., None]
    for start, paint in PICTURES.items():
        files = sorted(ART.glob(f"loot_{start}*.webp"))
        assert files, start
        art = paint().filter(ImageFilter.MedianFilter(3))
        warped = cv2.warpPerspective(np.array(art), m, (W, H), flags=cv2.INTER_AREA)
        for f in files:
            a = np.array(Image.open(f).convert("RGBA"))
            assert a.shape[:2] == (H, W), (f, a.shape)
            k = (cv2.GaussianBlur(inside, (0, 0), 0.8) / 255.0)[..., None]
            a[..., :3] = np.clip(a[..., :3] * (1 - k) + warped * shade * k, 0, 255).astype(np.uint8)
            Image.fromarray(a, "RGBA").save(f, quality=90, method=6)
            print(f.name)


if __name__ == "__main__":
    main()
