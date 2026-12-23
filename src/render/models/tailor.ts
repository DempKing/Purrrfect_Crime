// Clothes, cut to fit whatever body is wearing them.
import { Vector3 } from 'three';
import { type Frame, SIDES } from './anatomy';
import { ease, type Kit, type Paint } from './kit';

/** A slice of a body: its height, half its width, half its depth, and how far forward it sits. */
export type Ring = [y: number, x: number, z: number, fwd: number];
/** The outline of the body at each height: half as wide, half as deep, how far forward. */
export type Build = (y: number, out?: number) => [x: number, z: number, fwd: number];

/** Everything an outfit needs to know. */
export interface Body {
  rings: Ring[];
  k: Kit;
  f: Frame;
  W: number;
  build: Build;
  /** Follows the hips below the waist and the chest above it. */
  bend: (p: Vector3) => [string, string, number];
}

/** A body from its rings, ready to be dressed. */
export function body(k: Kit, f: Frame, W: number, rings: Ring[]): Body {
  const build: Build = (y, out = 0) => {
    let i = 0;
    while (i < rings.length - 2 && y > rings[i + 1][0]) i++;
    const [a, b] = [rings[i], rings[i + 1]];
    const t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0])));
    const mix = (n: number) => a[n] + (b[n] - a[n]) * (0.35 * ease(0, 1, t) + 0.65 * t);
    return [mix(1) + out, mix(2) + out, mix(3)];
  };
  const bend = (p: Vector3): [string, string, number] => [
    'hips',
    'chest',
    ease(f.waist - 3, f.waist + 5, p.y),
  ];
  return { k, f, W, rings, build, bend };
}

/** The body's own surface, as a shirt, a jersey or bare fur. */
export function trunk(
  b: Body,
  o: { paint: Paint; seat?: number; stuff?: 'cloth' | 'fur'; fur?: number }, // `seat` is the trousers' color
): void {
  b.k.stack([0, 0, 0], b.rings, {
    paint: (d, t, p) =>
      o.seat !== undefined && p.y < b.f.hips + 1.6
        ? o.seat
        : typeof o.paint === 'number'
          ? o.paint
          : o.paint(d, t, p),
    stuff: o.stuff ?? 'cloth',
    fur: o.fur,
    bone: b.bend,
    detail: 2.6,
    smooth: 3,
  });
}

/** A jacket over the body, open at the front by `open(y)` (an angle), with lapels down to `button`. */
export function jacket(
  b: Body,
  o: {
    top: number;
    hem: number;
    button: number;
    paint: Paint;
    inner: number;
    lapel?: number;
    gloss?: number;
    neckline?: number;
    below?: number; // how far it falls open under the button
    flare?: number;
    back?: number; // how much longer it is behind
    out?: number;
  },
): void {
  const { k, build, bend } = b;
  const out = o.out ?? 0.55;
  const open = (y: number) =>
    y > o.button
      ? 0.05 + (o.neckline ?? 0.62) * ((y - o.button) / (o.top - o.button)) ** 0.85
      : 0.05 + (o.below ?? 0.45) * ((o.button - y) / Math.max(1, o.button - o.hem)) ** 1.5;
  const at = (a: number, y: number, more = 0) => {
    const [x, z, fwd] = build(
      Math.max(y, b.f.hips - 0.5),
      out + more + 0.9 * ease(b.f.hips + 6, b.f.hips - 1, y) + (o.flare ?? 0) * Math.max(0, (32 - y) / 12),
    );
    return new Vector3(Math.sin(a) * x, y, Math.cos(a) * z + fwd);
  };
  k.sheet(
    34,
    18,
    (u, v) => {
      const y = o.top - v * (o.top - o.hem);
      const a = open(y) + u * (Math.PI * 2 - open(y) * 2);
      const drop = (o.back ?? 0) * Math.max(0, v - 0.7) * 3.3 * ease(-0.2, 0.7, -Math.cos(a));
      const p = at(a, y);
      p.y -= drop;
      return p;
    },
    0.35,
    (u) => new Vector3(-Math.sin(u * Math.PI * 2), 0, -Math.cos(u * Math.PI * 2)),
    { outer: o.paint, inner: o.inner, stuff: 'cloth', bone: bend },
  );
  if (o.lapel !== undefined)
    for (const [s] of SIDES)
      k.sheet(
        6,
        10,
        (u, v) => {
          const y = o.top + 0.4 - v * (o.top + 0.4 - o.button);
          // Wide at the chest, notched near the top, running to nothing at the button.
          const w =
            0.44 *
            Math.sin(Math.min(1, v * 1.05) ** 0.55 * Math.PI) ** 0.6 *
            (v < 0.2 && v > 0.12 ? 0.72 : 1);
          return at(s * (open(Math.min(y, o.top)) - 0.04 + u * w), y, 0.24);
        },
        0.25,
        () => new Vector3(0, 0, -1),
        { outer: o.lapel, inner: o.lapel, gloss: o.gloss ?? 0.5, bone: bend },
      );
}

/** A turned-down shirt collar. */
export function collar(b: Body, paint: number): void {
  const y = b.f.neck - 1.6;
  for (const [s] of SIDES)
    b.k.sheet(
      8,
      3,
      (u, v) => {
        const a = s * (0.16 + u * 2.9);
        const r = 3.35 + v * 0.75;
        return new Vector3(Math.sin(a) * r, y + 1.5 - v * (1.7 + (1 - u) * 1.1), Math.cos(a) * r + 0.1);
      },
      0.2,
      () => new Vector3(0, 0, -0.5),
      { outer: paint, inner: paint, stuff: 'cloth', bone: 'chest' },
    );
}

/** Small round buttons down the front. */
export function buttons(b: Body, ys: number[], x: number, paint: number, out = 0.8, metal = false): void {
  for (const y of ys) {
    const [rx, rz, fwd] = b.build(y, out);
    const a = Math.asin(Math.max(-1, Math.min(1, x / rx)));
    b.k.ball([x, y, Math.cos(a) * rz + fwd], [0.42, 0.42, 0.24], {
      paint,
      stuff: metal ? 'metal' : 'smooth',
      gloss: 0.8,
      bone: b.bend,
      detail: 0.8,
    });
  }
}

export function belt(b: Body, y: number, paint: number, buckle: number, out = 0.5): void {
  const [x, z, fwd] = b.build(y, out);
  b.k.stack(
    [0, 0, fwd],
    [
      [y - 0.85, x - 0.3, z - 0.3],
      [y - 0.75, x, z],
      [y + 0.75, x, z],
      [y + 0.85, x - 0.3, z - 0.3],
    ],
    { paint, gloss: 0.4, bone: 'hips', detail: 1.4 },
  );
  b.k.ring([0, y, z + fwd + 0.1], 0.85, 0.2, { paint: buckle, stuff: 'metal', gloss: 1, bone: 'hips' });
}
