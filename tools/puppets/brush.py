"""A small painting kit for drawing in the style of the title art: smooth shapes with ink outlines, soft shading,
tapered strokes and colored rims of light. Coordinates are the painting's pixels; everything is drawn three
times as large and scaled down at the end. (Needs skia-python.)"""
import math

import numpy as np
import skia
from PIL import Image

S = 3
INK = (7, 6, 10)
BLUE = (28, 98, 236)  # the moonlit side
GOLD = (255, 158, 44)  # the lamplit side


def curve(pts, closed=True):
    """A smooth path through points. A point with a third value is a sharp corner."""
    n = len(pts)
    p = skia.Path()
    p.moveTo(*pts[0][:2])
    corner = [len(q) > 2 for q in pts]
    if not closed:
        corner[0] = corner[-1] = True

    def tangent(i):
        if corner[i]:
            return None
        a, b = pts[(i - 1) % n], pts[(i + 1) % n]
        return (b[0] - a[0], b[1] - a[1])

    for i in range(n if closed else n - 1):
        a, b = pts[i], pts[(i + 1) % n]
        d = math.hypot(b[0] - a[0], b[1] - a[1])

        def handle(at, t, sign):
            if t is None:
                return (at[0] + (b[0] - a[0]) * sign / 3, at[1] + (b[1] - a[1]) * sign / 3)
            k = d / 3 / (math.hypot(*t) or 1)
            return (at[0] + t[0] * k * sign, at[1] + t[1] * k * sign)

        c1, c2 = handle(a, tangent(i), 1), handle(b, tangent((i + 1) % n), -1)
        p.cubicTo(*c1, *c2, *b[:2])
    if closed:
        p.close()
    return p


def paint_of(color, alpha=1.0, blur=0.0, width=None):
    p = skia.Paint(AntiAlias=True, Color=skia.Color(*color, int(255 * alpha)))
    if blur:
        p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, blur))
    if width:
        p.setStyle(skia.Paint.kStroke_Style)
        p.setStrokeWidth(width)
        p.setStrokeJoin(skia.Paint.kRound_Join)
        p.setStrokeCap(skia.Paint.kRound_Cap)
    return p


class Easel:
    def __init__(self, source):
        self.w, self.h = source.size
        self.surface = skia.Surface(self.w * S, self.h * S)
        self.c = self.surface.getCanvas()
        self.c.scale(S, S)
        self.sources = {"": self.load(source)}

    def load(self, im):
        big = im.convert("RGBA").resize((im.width * S, im.height * S), Image.LANCZOS)
        return skia.Image.fromarray(np.array(big), skia.kRGBA_8888_ColorType)

    def within(self, clip):
        self.c.save()
        if clip is not None:
            self.c.clipPath(clip if isinstance(clip, skia.Path) else curve(clip), skia.ClipOp.kIntersect, True)

    def copy(self, clip=None, name="", soft=0, move=None):
        """Part of a painting as it is, or moved: move = (dx, dy, scale x, scale y, degrees), around the part's middle."""
        im = self.sources[name]
        path = clip if clip is None or isinstance(clip, skia.Path) else curve(clip)
        self.c.save()
        if move and path is not None:
            b = path.getBounds()
            cx, cy = b.centerX(), b.centerY()
            dx, dy, sx, sy, deg = (*move, 1, 1, 0)[:5] if len(move) == 2 else move
            self.c.translate(cx + dx, cy + dy)
            self.c.rotate(deg)
            self.c.scale(sx, sy)
            self.c.translate(-cx, -cy)
        m = skia.Matrix()
        m.setScale(1 / S, 1 / S)
        shader = im.makeShader(skia.TileMode.kDecal, skia.TileMode.kDecal, skia.SamplingOptions(skia.FilterMode.kLinear), m)
        p = skia.Paint(AntiAlias=True, Shader=shader)
        if soft:
            p.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, soft))
        self.c.drawPath(path, p) if path is not None else self.c.drawPaint(p)
        self.c.restore()

    def wipe(self, pts):
        p = paint_of((0, 0, 0))
        p.setBlendMode(skia.BlendMode.kClear)
        self.c.drawPath(curve(pts), p)

    def shape(self, pts, color, line=2.8, ink=INK, top=None):
        """A filled shape with an ink outline. `top` makes it a gradient from that color down to `color`."""
        path = pts if isinstance(pts, skia.Path) else curve(pts)
        p = paint_of(color)
        if top:
            b = path.getBounds()
            p.setShader(skia.GradientShader.MakeLinear([(b.centerX(), b.top()), (b.centerX(), b.bottom())], [skia.Color(*top), skia.Color(*color)]))
        self.c.drawPath(path, p)
        if line:
            self.c.drawPath(path, paint_of(ink, width=line))
        return path

    def shade(self, pts, color, alpha=0.5, blur=5, clip=None):
        self.within(clip)
        self.c.drawPath(pts if isinstance(pts, skia.Path) else curve(pts), paint_of(color, alpha, blur))
        self.c.restore()

    def rim(self, path, pts, color, width=7, alpha=1.0, blur=1.7, line=1.6):
        """Light along part of a shape's edge: the shape's own outline, inside it, near an open run of points."""
        self.within(path)
        self.c.drawPath(curve(pts, False), paint_of(color, alpha, blur, width * 1.35))
        glow = tuple(min(255, int(v + (255 - v) * 0.35)) for v in color)
        self.c.drawPath(curve(pts, False), paint_of(glow, alpha * 0.8, 0.8, width * 0.7))
        self.c.restore()
        if line:
            self.within(None)
            self.c.drawPath(curve(pts, False), paint_of(INK, 1, 0, line))
            self.c.restore()

    def stroke(self, pts, width=3, color=INK, alpha=1.0, blur=0.0, clip=None, ends=(0.1, 0.1)):
        """A brush stroke that thins out at its ends."""
        m = skia.PathMeasure(curve(pts, False), False)
        n = max(6, int(m.getLength() / 2))
        left, right = [], []
        for i in range(n + 1):
            k = i / n
            pos, tan = m.getPosTan(m.getLength() * k)
            swell = math.sin(math.pi * k) ** 0.7
            r = width / 2 * max(swell, ends[0] * (1 - k) + ends[1] * k)
            left.append((pos.x() - tan.y() * r, pos.y() + tan.x() * r))
            right.append((pos.x() + tan.y() * r, pos.y() - tan.x() * r))
        path = skia.Path()
        path.addPoly([skia.Point(*q) for q in left + right[::-1]], True)
        self.within(clip)
        self.c.drawPath(path, paint_of(color, alpha, blur))
        self.c.restore()

    def fur(self, rows, color, alpha=0.5, width=2.2, clip=None, blur=0.4):
        """Short strokes of fur: (x, y, length, degrees, curl)."""
        for x, y, length, deg, curl in rows:
            a, b = math.radians(deg), math.radians(deg + curl)
            mid = (x + math.cos(a) * length / 2, y + math.sin(a) * length / 2)
            end = (mid[0] + math.cos(b) * length / 2, mid[1] + math.sin(b) * length / 2)
            self.stroke([(x, y), mid, end], width, color, alpha, blur, clip, ends=(0.8, 0.02))

    def coat(self, area, color, alpha=0.5, size=16, width=2.6, gap=11, lie=95, spread=30, clip=None, seed=1, skip=0.35):
        """Fur over a shape: loose strokes that fan out from its middle, no two alike."""
        path = area if isinstance(area, skia.Path) else curve(area)
        rng = np.random.default_rng(seed)
        b = path.getBounds()
        y, row = b.top(), 0
        while y < b.bottom():
            x = b.left() + (row % 2) * gap / 2
            while x < b.right():
                px, py = x + rng.normal(0, gap * 0.3), y + rng.normal(0, gap * 0.3)
                if path.contains(px, py) and rng.random() > skip:
                    side = (px - b.centerX()) / max(1, b.width() / 2)
                    self.fur([(px, py, size * rng.uniform(0.6, 1.5), lie - side * spread + rng.normal(0, 6), rng.normal(0, 14))],
                             color, alpha * rng.uniform(0.4, 1), width * rng.uniform(0.6, 1.4), clip or path)
                x += gap
            y += gap * 0.9
            row += 1

    def weave(self, clip, amount=16, grain=1.0, seed=1):
        """The grain of cloth, over what's already painted in the clip."""
        rng = np.random.default_rng(seed)
        h, w = self.h * S, self.w * S
        g = rng.normal(0, 1, (int(h / S / grain * 1.5), int(w / S / grain * 1.5)))
        a = np.zeros((*g.shape, 4), np.uint8)
        a[..., :3] = np.where(g[..., None] > 0, 255, 0)
        a[..., 3] = np.clip(np.abs(g) * amount, 0, 255)
        a[..., :3] = a[..., :3] // 255 * a[..., 3:]
        im = skia.Image.fromarray(a, skia.kRGBA_8888_ColorType, skia.kPremul_AlphaType)
        self.within(clip)
        self.c.drawImageRect(im, skia.Rect(0, 0, self.w, self.h), skia.SamplingOptions(skia.FilterMode.kLinear))
        self.c.restore()

    def picture(self):
        a = self.surface.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType).astype(np.float32)
        a[..., :3] *= a[..., 3:] / 255
        import cv2

        s = cv2.resize(a, (self.w, self.h), interpolation=cv2.INTER_AREA)
        s[..., :3] /= np.maximum(s[..., 3:] / 255, 1e-3)
        return Image.fromarray(np.clip(s, 0, 255).astype(np.uint8), "RGBA")
