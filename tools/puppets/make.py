"""Cuts the painted characters into pieces that move (see rigs.py) and writes them to art/sprites/puppets/.

    python3 tools/puppets/make.py [name...]      (needs opencv-python-headless and Pillow)

Each character becomes one sheet of pieces (tail, legs, arms, body, and the body from behind) and a mesh for each piece: points on the
painting, and how much each joint moves them. src/render/puppet.ts bends them.
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

from rigs import SIDE

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "art/sprites/puppets"
CELL = 17  # the mesh's grid, in painting pixels
SCALE = 0.62  # stored pixels per painting pixel
PAD = 6


def region(shape, poly):
    m = np.zeros(shape, np.uint8)
    cv2.fillPoly(m, [np.array(poly, np.int32)], 255)
    return m > 0


def fill(rgba, own, want, cloth=None):
    """The piece's own pixels, painted on into the part of it that something else hides."""
    solid = own & (rgba[..., 3] > 200)
    out = rgba.copy()
    out[~own] = 0
    # Skip the drawn outline when picking colors to carry on with.
    core = cv2.erode(solid.astype(np.uint8), np.ones((5, 5))) > 0
    hole = want & ~solid
    if hole.any() and core.any():
        rgb = rgba[..., :3].copy()
        rgb[~core] = 0
        _, lab = cv2.distanceTransformWithLabels((~core).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
        ys, xs = np.nonzero(core)
        look = np.zeros((lab.max() + 1, 3), np.uint8)
        look[lab[ys, xs]] = rgb[ys, xs]
        near = cv2.GaussianBlur(look[lab], (0, 0), 5)
        if cloth:
            near[:] = cloth
        out[hole, :3] = near[hole]
        out[hole, 3] = 255
    return out


def capsule(shape, a, b, r):
    m = np.zeros(shape, np.uint8)
    cv2.line(m, tuple(int(v) for v in a), tuple(int(v) for v in b), 255, int(r * 2))
    return m > 0


def chain_weights(p, joints, soft=16):
    """How much each bone of a chain moves a point: the bones meet softly at the joints."""
    n = len(joints) - 1
    w = np.zeros(n)
    j = np.array(joints, float)
    best = min(range(n), key=lambda i: seg_dist(p, j[i], j[i + 1])[0])
    d, t = seg_dist(p, j[best], j[best + 1])
    ln = np.linalg.norm(j[best + 1] - j[best])
    w[best] = 1
    for nb, end in ((best - 1, 0.0), (best + 1, 1.0)):
        if 0 <= nb < n:
            gap = abs(t - end) * ln
            if gap < soft:
                k = 0.5 * (1 - gap / soft)
                w[nb] += k
                w[best] -= k
    return w


def seg_dist(p, a, b):
    ab = b - a
    t = np.clip(np.dot(p - a, ab) / np.dot(ab, ab), 0, 1)
    return np.linalg.norm(p - (a + ab * t)), t


def mesh(alpha, weigh):
    """A grid over the piece, with the empty cells left out."""
    ys, xs = np.nonzero(alpha > 8)
    x0, y0, x1, y1 = xs.min() - 2, ys.min() - 2, xs.max() + 3, ys.max() + 3
    nx, ny = max(1, round((x1 - x0) / CELL)), max(1, round((y1 - y0) / CELL))
    gx, gy = np.linspace(x0, x1, nx + 1), np.linspace(y0, y1, ny + 1)
    ids, pts, tris, wts = {}, [], [], []

    def vid(i, k):
        if (i, k) not in ids:
            ids[i, k] = len(ids)
            p = (gx[i], gy[k])
            pts.append(p)
            wts.append(weigh(np.array(p)))
        return ids[i, k]

    h, w = alpha.shape
    for k in range(ny):
        for i in range(nx):
            c = alpha[max(0, int(gy[k])): min(h, int(gy[k + 1]) + 1), max(0, int(gx[i])): min(w, int(gx[i + 1]) + 1)]
            if c.size and c.max() > 8:
                a, b, d, e = vid(i, k), vid(i + 1, k), vid(i, k + 1), vid(i + 1, k + 1)
                tris += [a, b, d, b, e, d]
    return (x0, y0, x1, y1), pts, tris, wts


def asleep(img):
    """The night watchman with his eyes shut."""
    k = 4
    big = img.resize((img.width * k, img.height * k), Image.LANCZOS)
    d = ImageDraw.Draw(big)
    for box, lid in (((78, 96, 107, 119), (176, 97, 40)), ((43, 98, 55, 113), (150, 82, 34))):
        b = [v * k for v in box]
        d.ellipse(b, fill=(*lid, 255))
        d.arc([b[0], b[1] - 6 * k, b[2], b[3] - 2 * k], 20, 160, fill=(40, 20, 12, 255), width=2 * k + 2)
    return big.resize(img.size, Image.LANCZOS)


def captain(img):
    """The captain: the same bulldog in a dark red uniform."""
    a = np.array(img)
    hsv = cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2HSV)
    blue = (hsv[..., 0] > 95) & (hsv[..., 0] < 135) & (hsv[..., 1] > 70)
    hsv[..., 0][blue] = 176
    hsv[..., 1][blue] = np.clip(hsv[..., 1][blue] * 0.92, 0, 255)
    a[..., :3] = cv2.cvtColor(hsv, cv2.COLOR_HSV2RGB)
    return Image.fromarray(a, "RGBA")


LOOKS = {"guard": {"sleepy": asleep, "captain": captain}}


def cut(rgba, rig):
    """Which pixels belong to each limb, to the parts behind everything, and to the body."""
    shape = rgba.shape[:2]
    left = np.ones(shape, bool)
    for poly in rig.get("body", []):
        left &= ~region(shape, poly)
    masks = {}
    order = ["tail", "front", "back", "near_front", "near_back"]
    for part in order:
        if part in rig:
            masks[part] = region(shape, rig[part]["poly"]) & left
            left &= ~masks[part]
    for i, a in enumerate(rig.get("arms", [])):
        masks[f"arm{i}"] = region(shape, a["poly"]) & left
        left &= ~masks[f"arm{i}"]
    rear = np.zeros(shape, bool)
    for r in rig.get("rear", []):
        rear |= region(shape, r["poly"]) & left
    left &= ~rear
    for poly in rig.get("body", []):
        left |= region(shape, poly)
    # Slivers of a limb left behind by its outline go to whichever limb they touch.
    n, lab, stats, _ = cv2.connectedComponentsWithStats((left & (rgba[..., 3] > 8)).astype(np.uint8))
    biggest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    for i in range(1, n):
        if i != biggest and stats[i, cv2.CC_STAT_AREA] < 2500:
            bit = lab == i
            grown = cv2.dilate(bit.astype(np.uint8), np.ones((7, 7))) > 0
            limb = max(masks, key=lambda k: int((masks[k] & grown).sum()))
            left &= ~bit
            if (masks[limb] & grown).any():
                masks[limb] |= bit
    return masks, rear, left


def build(name, rig, look=None):
    img = Image.open(ROOT / f"art/models/anim_{name}_a.webp").convert("RGBA")
    if look:
        img = LOOKS[name][look](img)
    rgba = np.array(img)
    shape = rgba.shape[:2]
    masks, rear, left = cut(rgba, rig)
    behind = Image.open(ROOT / f"art/models/back_{name}.webp").convert("RGBA")
    if look == "captain":
        behind = captain(behind)
    soft = lambda poly, s: cv2.GaussianBlur(region(shape, poly).astype(np.float32), (0, 0), s)
    head = soft(rig["head"]["poly"], 9)
    cape = soft(rig["cape"]["poly"], 26) if "cape" in rig else None

    def at(m, p):
        return float(m[int(np.clip(p[1], 0, shape[0] - 1)), int(np.clip(p[0], 0, shape[1] - 1))])

    def body_weights(p):
        w = {"head": at(head, p)}
        if cape is not None:
            w["cape"] = at(cape, p) * (1 - min(1, sum(w.values())))
        s = sum(w.values())
        if s > 1:
            w = {k: v / s for k, v in w.items()}
            s = 1
        w["body"] = 1 - s
        return w

    layers = []

    def add(part, pic, weigh):
        box, pts, tris, wts = mesh(pic[..., 3], weigh)
        layers.append((part, pic, box, pts, tris, wts))

    def limb(part):
        r = rig[part]
        j = r["joints"]
        own = masks[part]
        d = np.linalg.norm(np.subtract(j[1], j[0]))
        near = part.startswith("near")
        want = np.zeros(shape, bool)
        if part == "tail":
            want = capsule(shape, np.array(j[0]) - (np.array(j[1]) - j[0]) * 0.4, j[0], 11 if name != "dog" else 8)
        elif not near:
            # The thigh goes on up under the clothes.
            wide = {"prof": 36, "guard": 36, "robot": 13, "dog": 26, "nightclaw": 21, "luna": 24}.get(name, 29)
            up = np.array(j[0], float)
            want = capsule(shape, up, up + (np.array(j[1]) - up) * 0.55, wide)
        pic = fill(rgba, own, want, rig.get("cloth") if part != "tail" else None)
        if near:
            # A leg on top of the body fades into it.
            keep = cv2.GaussianBlur(own.astype(np.float32), (0, 0), 1)
            top = np.array(j[0], float)
            yy = np.arange(shape[0])[:, None]
            keep = own * np.clip((yy - (top[1] - 6)) / 34.0, 0, 1)
            pic = rgba.copy()
            pic[..., 3] = (pic[..., 3] * keep).astype(np.uint8)
        if part == "tail":
            names = [f"tail{i}" for i in range(len(j) - 1)]
            add(part, pic, lambda p: dict(zip(names, chain_weights(p, j, 26))))
        else:
            foot = (j[2][0] - 40, j[2][1] + 25) if r["foot"] < 25 else (j[2][0] - 8, j[2][1] + 45)
            names = [f"{part}_thigh", f"{part}_shin", f"{part}_foot"]
            add(part, pic, lambda p: dict(zip(names, chain_weights(p, [*j, foot], 15))))

    def arm(i):
        """An arm: held to the body at the shoulder, and free from there on."""
        a = rig["arms"][i]
        j = [np.array(p, float) for p in a["joints"]]
        long = np.linalg.norm(j[1] - j[0])

        def weigh(p):
            along = np.dot(p - j[0], j[1] - j[0]) / long
            free = float(np.clip((along - 6) / 40, 0, 1)) if np.linalg.norm(p - j[2]) > np.linalg.norm(j[1] - j[2]) else 1.0
            c = chain_weights(p, a["joints"])
            w = {k: v * (1 - free) for k, v in body_weights(p).items()}
            w[f"arm{i}a"], w[f"arm{i}b"] = c[0] * free, c[1] * free
            return w

        pic = rgba.copy()
        pic[~masks[f"arm{i}"]] = 0
        add(f"arm{i}", pic, weigh)

    if "tail" in rig:
        limb("tail")
    if rear.any():
        pic = rgba.copy()
        pic[~rear] = 0
        add("rear", pic, body_weights)
    limb("back")
    limb("front")
    for i, a in enumerate(rig.get("arms", [])):
        if not a.get("near"):
            arm(i)
    body = rgba.copy()
    keep = left.copy()
    for part in ("near_front", "near_back"):
        if part in masks:
            # The body keeps what's under the fading top of the leg.
            yy = np.arange(shape[0])[:, None]
            keep |= masks[part] & (yy < rig[part]["joints"][0][1] + 30)
    body[~keep] = 0
    for i, a in enumerate(rig.get("arms", [])):
        if a.get("near"):
            # Paint what the arm covers, as far in as it could swing away from.
            mine = masks[f"arm{i}"]
            around = cv2.morphologyEx((keep & (rgba[..., 3] > 200)).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((61, 61))) > 0
            body = fill(body, body[..., 3] > 0, mine & around)
    add("body", body, body_weights)
    for i, a in enumerate(rig.get("arms", [])):
        if a.get("near"):
            arm(i)
    for part in ("near_back", "near_front"):
        if part in rig:
            limb(part)

    # The head and body again, from behind (see backs.py).
    add("behind", np.array(behind), body_weights)

    # Lay the pieces out on one sheet, side by side.
    sizes = [(int((b[2] - b[0]) * SCALE) + 1, int((b[3] - b[1]) * SCALE) + 1) for _, _, b, *_ in layers]
    spots, x, y, row, width = [], PAD, PAD, 0, 640
    for w, h in sizes:
        if x + w + PAD > width:
            x, y, row = PAD, y + row + PAD, 0
        spots.append((x, y))
        x += w + PAD
        row = max(row, h)
    height = y + row + PAD
    sheet = Image.new("RGBA", (width, height))
    out = []
    bones = sorted({k for l in layers for w in l[5] for k, v in w.items() if v > 0.02})
    for (part, pic, b, pts, tris, wts), (sx, sy), (w, h) in zip(layers, spots, sizes):
        x0, y0, x1, y1 = b
        big = np.zeros((y1 - y0, x1 - x0, 4), np.uint8)
        a0, b0, a1, b1 = max(0, x0), max(0, y0), min(shape[1], x1), min(shape[0], y1)
        big[b0 - y0:b1 - y0, a0 - x0:a1 - x0] = pic[b0:b1, a0:a1]
        # Premultiplied while it shrinks, so the edges don't pick up dirt.
        f = big.astype(np.float32)
        f[..., :3] *= f[..., 3:] / 255
        s = cv2.resize(f, (w, h), interpolation=cv2.INTER_AREA)
        s[..., :3] /= np.maximum(s[..., 3:] / 255, 1e-3)
        sheet.paste(Image.fromarray(np.clip(s, 0, 255).astype(np.uint8), "RGBA"), (sx, sy))
        flat, uv, ws = [], [], []
        for (px, py), wt in zip(pts, wts):
            flat += [round(float(px), 1), round(float(py), 1)]
            uv += [round((sx + (px - x0) / (x1 - x0) * w) / width, 4), round((sy + (py - y0) / (y1 - y0) * h) / height, 4)]
            top = sorted(((v, k) for k, v in wt.items() if v > 0.02), reverse=True)[:3]
            t = sum(v for v, _ in top)
            ws.append([c for v, k in top for c in (bones.index(k), round(v / t, 2))])
        out.append(dict(part=part, at=flat, uv=uv, tris=[int(t) for t in tris], w=ws))
    OUT.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT / f"{name}{'_' + look if look else ''}.webp", quality=88, method=6)
    soles = {}
    for k in ("front", "back", "near_front", "near_back"):
        if k in rig:
            ax, ay = rig[k]["joints"][2]
            ys, xs = np.nonzero(masks[k] & (rgba[..., 3] > 120))
            low = ys > ay
            hull = cv2.convexHull(np.stack([xs[low] - ax, ys[low] - ay], 1).astype(np.int32))
            soles[k] = cv2.approxPolyDP(hull, 2.5, True)[:, 0].tolist()
    legs = {k: dict(joints=rig[k]["joints"], foot=rig[k]["foot"], sole=soles[k]) for k in ("front", "back", "near_front", "near_back") if k in rig}
    return dict(
        size=[shape[1], shape[0]], ground=rig["ground"], bones=bones, layers=out, legs=legs,
        head=rig["head"]["pivot"], tail=rig["tail"]["joints"] if "tail" in rig else [],
        cape=rig["cape"]["pivot"] if "cape" in rig else None,
        arms=[dict(joints=a["joints"], swing=a["swing"]) for a in rig.get("arms", [])],
    )


if __name__ == "__main__":
    for n in sys.argv[1:] or SIDE:
        d = build(n, SIDE[n])
        for look in LOOKS.get(n, {}):
            build(n, SIDE[n], look)
        (OUT / f"{n}.json").write_text(json.dumps(d, separators=(",", ":")) + "\n")
        print(n, len(d["layers"]), "pieces,", sum(len(l["w"]) for l in d["layers"]), "points,", (OUT / f"{n}.webp").stat().st_size // 1024, "KB,", (OUT / f"{n}.json").stat().st_size // 1024, "KB")
