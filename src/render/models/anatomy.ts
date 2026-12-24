// The parts characters share: heads sculpted from one surface, eyes, ears, hands, legs, shoes and tailoring.
import { Vector3 } from 'three';
import { ease, type Kit, type Paint, type V3 } from './kit';

export const SIDES: [number, 'L' | 'R'][] = [
  [1, 'L'],
  [-1, 'R'],
];

/** Pushes a head's surface out (or in) by `by`, most at the direction `at`, fading over `wide`. */
export interface Swell {
  at: V3;
  wide: number;
  by: V3;
}
/** The same swelling on both sides of the face. */
export function both(at: V3, wide: number, by: V3): Swell[] {
  return SIDES.map(([s]) => ({ at: [at[0] * s, at[1], at[2]], wide, by: [by[0] * s, by[1], by[2]] }));
}

/** A head as one unbroken surface, so that muzzle, cheeks and brow run into each other as they do in life. */
export function skull(
  k: Kit,
  c: V3,
  r: V3,
  swells: Swell[],
  o: { paint: Paint; fur: number; crown?: number },
): (x: number, y: number, z: number) => V3 {
  const shapes = swells.map((w) => ({ at: new Vector3(...w.at).normalize(), wide: w.wide, by: w.by }));
  const sculpt = (d: Vector3) => {
    const n = d.clone();
    if (d.y > 0) d.y *= o.crown ?? 0.92;
    for (const w of shapes) {
      const g = Math.exp(-n.distanceToSquared(w.at) / (w.wide * w.wide));
      d.x += (w.by[0] / r[0]) * g;
      d.y += (w.by[1] / r[1]) * g;
      d.z += (w.by[2] / r[2]) * g;
    }
  };
  k.ball(c, r, {
    paint: o.paint,
    bone: 'head',
    stuff: 'fur',
    fur: (d) => o.fur * (0.16 + 0.84 * ease(-0.1, 0.75, 0.62 - d.z + Math.max(0, Math.abs(d.x) - 0.6) * 0.5)),
    detail: 2.9,
    facing: true,
    sculpt,
  });
  // Where the surface is in a direction, for setting eyes and whiskers into it.
  return (x, y, z) => {
    const d = new Vector3(x, y, z).normalize();
    sculpt(d);
    return [c[0] + d.x * r[0], c[1] + d.y * r[1], c[2] + d.z * r[2]];
  };
}

/** An eye set in the head: a wet ball, mostly iris, with lids that cut it to shape. */
export function eye(
  k: Kit,
  s: number,
  at: V3,
  r: number,
  o: {
    iris: number;
    slit: boolean;
    lid: number;
    out: number;
    tilt: number;
    upper: number;
    lower: number;
    glow?: number;
  },
): void {
  k.ball(at, [r, r, r], {
    paint: o.iris,
    bone: 'eyes',
    stuff: 'eye',
    gloss: o.slit ? 1 : 0,
    glow: o.glow ?? 0,
    facing: true,
    turn: [-0.02, s * o.out, 0],
    detail: 2.2,
  });
  const lid = (up: boolean, from: number) =>
    k.ball(at, [r * 1.045, r * 1.045, r * 1.045], {
      paint: (d) =>
        Math.abs(d.y - (up ? from : -from)) < 0.12 || d.y * (up ? 1 : -1) < from ? 0x14101a : o.lid,
      bone: 'head',
      turn: [-0.02, s * o.out, s * o.tilt],
      detail: 1.8,
      sculpt: (d) => {
        d.y = up ? Math.max(d.y, from) : Math.min(d.y, -from);
      },
    });
  // Shut, for a blink: a whole lid with the lashes low down. It only shows when the eyes close.
  if (k.hasBone('lids'))
    k.ball([at[0], at[1], at[2] - r * 0.12], [r * 1.04, r * 0.92, r], {
      paint: (d) => (d.y < -0.28 && d.y > -0.4 ? 0x0c0a10 : o.lid),
      bone: 'lids',
      turn: [-0.02, s * o.out, s * o.tilt],
      detail: 2,
    });
  lid(true, o.upper);
  lid(false, o.lower);
}

/** An upright ear: a thin cupped leaf of skin, furred behind and bare inside. */
export function ear(
  k: Kit,
  n: string,
  base: V3,
  tip: V3,
  half: V3,
  o: { back: number; inside: number; fur: number; cup?: number },
): void {
  const a = new Vector3(...base);
  const b = new Vector3(...tip);
  const across = new Vector3(...half);
  const cup = o.cup ?? 1.5;
  k.sheet(
    10,
    9,
    (u, v) => {
      const x = u * 2 - 1;
      const w = Math.pow(1 - v, 0.72) * (1 + 0.18 * Math.sin(v * Math.PI));
      return a
        .clone()
        .lerp(b, v)
        .addScaledVector(across, x * w)
        .add(new Vector3(0, 0, (x * x * cup - cup * 0.6) * w));
    },
    0.5,
    () => new Vector3(0, 0, -1),
    {
      bone: `ear${n}`,
      stuff: 'fur',
      fur: o.fur,
      inner: o.back,
      outer: (d, t) => (Math.abs(d.x) < 0.74 && t < 0.82 ? o.inside : o.back),
    },
  );
}

/** A hand: a palm, four fingers a little curled, and a thumb. */
export function handAt(
  k: Kit,
  s: number,
  n: string,
  at: V3,
  size: number,
  o: { paint: Paint; stuff: 'fur' | 'smooth' | 'metal'; fur?: number; gloss?: number; claws?: number },
): void {
  const { paint, stuff, gloss } = o;
  const part = { paint, stuff, gloss, bone: `hand${n}`, fur: o.fur ?? 0 };
  const p = (x: number, y: number, z: number): V3 => [
    at[0] + s * x * size,
    at[1] + y * size,
    at[2] + z * size,
  ];
  k.ball(p(0.1, -1.1, 0.2), [1.05 * size, 1.9 * size, 1.6 * size], { ...part, turn: [-0.1, 0, 0] });
  for (let i = 0; i < 4; i++) {
    const z = 1.25 - i * 0.78;
    const long = [2.1, 2.5, 2.35, 1.8][i];
    const tip = p(-0.75, -2.3 - long, z + 0.35);
    k.tube(
      [p(0.15, -2.1, z), p(0.2, -2.3 - long * 0.55, z + 0.2), tip],
      [0.52 * size, 0.5 * size, 0.36 * size],
      {
        ...part,
        fur: 0,
        detail: 0.8,
      },
    );
    if (o.claws)
      k.tube(
        [tip, p(-1, -3.4 - long, z + 1), p(-1.7, -4.4 - long, z + 1.3)],
        [0.36 * size, 0.24 * size, 0.04],
        {
          paint: o.claws,
          stuff: 'metal',
          gloss: 1,
          bone: `hand${n}`,
          detail: 0.8,
        },
      );
  }
  k.tube([p(-0.2, -0.9, 1.3), p(-0.55, -2, 2.1), p(-0.75, -3, 2.2)], [0.6 * size, 0.52 * size, 0.38 * size], {
    ...part,
    fur: 0,
    detail: 0.8,
  });
}

/** Where a two-legged character's joints are. x is for the left side. */
export interface Frame {
  hips: number;
  waist: number;
  shoulder: number;
  neck: number;
  eyes: number;
  hipX: number;
  armX: number;
  elbow: V3;
  wrist: V3;
}
/** The bones every two-legged character has. */
export function skeleton(k: Kit, f: Frame): void {
  k.bone('hips', null, [0, f.hips, 0]);
  k.bone('chest', 'hips', [0, f.waist, 0]);
  k.bone('head', 'chest', [0, f.neck, 0.3]);
  k.bone('eyes', 'head', [0, f.eyes, 0]);
  k.bone('lids', 'head', [0, f.eyes, 5]);
  for (const [s, n] of SIDES) {
    k.bone(`arm${n}`, 'chest', [s * f.armX, f.shoulder, 0]);
    k.bone(`fore${n}`, `arm${n}`, [s * f.elbow[0], f.elbow[1], f.elbow[2]]);
    k.bone(`hand${n}`, `fore${n}`, [s * f.wrist[0], f.wrist[1], f.wrist[2]]);
    k.bone(`leg${n}`, 'hips', [s * f.hipX, f.hips - 0.5, 0]);
    k.bone(`shin${n}`, `leg${n}`, [s * f.hipX * 1.04, f.hips * 0.53, 0.7]);
    k.bone(`foot${n}`, `shin${n}`, [s * f.hipX * 1.08, 3.4, -0.4]);
  }
}

/** Trousers with a crease and a break over the shoe, and the shoes themselves. */
export function trousers(
  k: Kit,
  f: Frame,
  o: {
    paint: Paint;
    thick: number;
    shoe: number;
    gloss: number;
    sole?: number;
    boot?: boolean;
    foot?: number;
  },
): void {
  const w = o.thick;
  const size = o.foot ?? 1;
  for (const [s, n] of SIDES) {
    const x = s * f.hipX;
    const [ankle, knee] = [o.boot ? 6 : 2.7, f.hips * 0.53];
    k.tube(
      [
        [x * 0.92, f.hips + 1.5, -0.2],
        [x, f.hips * 0.78, 0.2],
        [x * 1.04, knee, 0.7],
        [x * 1.08, f.hips * 0.27, -0.3],
        [x * 1.08, ankle, -0.1],
      ],
      [3.7 * w, 3.75 * w, 3.05 * w, 2.85 * w, (o.boot ? 2.7 : 2.95) * w],
      {
        paint: o.paint,
        stuff: 'cloth',
        bone: (p) => [`shin${n}`, `leg${n}`, ease(knee - 2.6, knee + 2.6, p.y)],
        round: true,
        detail: 1.5,
      },
    );
    const leather = { paint: o.shoe, gloss: o.gloss, bone: `foot${n}` };
    // The upper, narrowing over the instep; then the sole and the heel.
    k.ball([x * 1.1, 1.9, 1.9 * size], [2.35 * size, 2.1, 5.3 * size], {
      ...leather,
      detail: 1.6,
      turn: [0, s * 0.1, 0],
      sculpt: (d) => {
        if (d.y < -0.55) d.y = -0.55;
        if (d.y > 0) d.y *= 1.12 - d.z * 0.62;
        if (d.z < 0) d.x *= 0.88;
      },
    });
    k.ball([x * 1.1, 0.65, 1.95 * size], [2.5 * size, 0.65, 5.5 * size], {
      paint: o.sole ?? 0x15131a,
      bone: `foot${n}`,
      turn: [0, s * 0.1, 0],
      sculpt: (d) => {
        d.y = Math.max(-0.7, Math.min(0.7, d.y * 2));
      },
    });
    if (o.boot)
      k.tube(
        [
          [x * 1.08, 2.6, -0.6],
          [x * 1.08, 10, -0.4],
        ],
        [2.7 * w, 3.5 * w],
        {
          paint: o.shoe,
          gloss: o.gloss,
          bone: (_p, t) => [`foot${n}`, `shin${n}`, ease(0.05, 0.3, t)],
          round: false,
        },
      );
  }
}

/** Sleeves from the shoulder to the wrist, with a cuff. */
export function sleeves(
  k: Kit,
  f: Frame,
  o: {
    paint: Paint;
    thick: number;
    stuff?: 'cloth' | 'fur' | 'smooth' | 'metal';
    gloss?: number;
    fur?: number;
    cuff?: number;
    pad?: number; // wider at the shoulder
  },
): void {
  const w = o.thick;
  for (const [s, n] of SIDES) {
    const [ex, ey, ez] = f.elbow;
    const [wx, wy, wz] = f.wrist;
    k.tube(
      [
        [s * (f.armX - 1.5), f.shoulder - 0.7, 0],
        [s * (f.armX * 0.5 + ex * 0.5 + 0.5), (f.shoulder + ey) / 2 + 0.2, -0.2],
        [s * ex, ey, ez],
        [s * (ex + wx) * 0.5, (ey + wy) / 2, (ez + wz) / 2 - 0.1],
        [s * wx, wy + 0.2, wz],
      ],
      [2.3 * w * (o.pad ?? 1), 2.4 * w, 2.05 * w, 2.1 * w, 1.65 * w],
      {
        paint: o.paint,
        stuff: o.stuff ?? 'cloth',
        gloss: o.gloss,
        fur: o.fur,
        bone: (p) => [`fore${n}`, `arm${n}`, ease(ey - 2, ey + 2, p.y)],
        detail: 1.4,
      },
    );
    if (o.cuff !== undefined)
      k.tube(
        [
          [s * wx, wy + 1, wz - 0.1],
          [s * wx, wy - 0.7, wz + 0.1],
        ],
        [1.78 * w, 1.72 * w],
        { paint: o.cuff, stuff: 'cloth', bone: `fore${n}`, round: false, detail: 0.9 },
      );
  }
}

/** A coat's skirts below the belt: open at the front, hanging from the hips. */
export function skirts(
  k: Kit,
  from: number,
  long: number,
  r: [number, number],
  o: { outer: Paint; inner: number; wrap: number; flare: number },
): void {
  k.sheet(
    26,
    9,
    (u, v) => {
      const a = (u * 2 - 1) * o.wrap;
      const fold = Math.sin(u * Math.PI * 9) * v * 0.45;
      return new Vector3(
        Math.sin(a) * (r[0] + v * o.flare + fold),
        from - v * long,
        -Math.cos(a) * (r[1] + v * o.flare + fold),
      );
    },
    0.5,
    (u) => {
      const a = (u * 2 - 1) * o.wrap;
      return new Vector3(-Math.sin(a), 0, Math.cos(a));
    },
    { outer: o.outer, inner: o.inner, stuff: 'cloth', bone: 'hips' },
  );
}

/** A cape from the shoulders, in three bones that swing one after another. */
export function cape(
  k: Kit,
  top: number,
  o: { len: number; wide: number; outer: Paint; inner: number; wrap: number; r: number },
): void {
  k.bone('cape0', 'chest', [0, top, -2.5]);
  k.bone('cape1', 'cape0', [0, top - o.len * 0.36, -5]);
  k.bone('cape2', 'cape1', [0, top - o.len * 0.7, -6.5]);
  k.sheet(
    30,
    14,
    (u, v) => {
      const a = (u * 2 - 1) * o.wrap * (1 - v * 0.22);
      const out = Math.min(1, v * 6);
      const flare = o.r * (0.55 + 0.45 * out) + v * o.wide;
      const fold = Math.sin(u * Math.PI * 11) * v * 0.9 + Math.sin(u * Math.PI * 5 + 1) * v * 0.6;
      return new Vector3(
        Math.sin(a) * (flare * 1.4 + fold),
        top + 1.6 - v * o.len - out * 1.2,
        -Math.cos(a) * (flare + fold) - v * 1.2,
      );
    },
    0.5,
    (u) => {
      const a = (u * 2 - 1) * o.wrap;
      return new Vector3(-Math.sin(a), 0, Math.cos(a));
    },
    {
      outer: o.outer,
      inner: o.inner,
      stuff: 'cloth',
      bone: (_p, t) => {
        const s = Math.max(0, Math.min(1.999, t * 2.4 - 0.2));
        const i = Math.floor(s);
        return [`cape${i}`, `cape${i + 1}`, s - i];
      },
    },
  );
}

/** Whiskers: fine white hairs from the muzzle. */
export function whiskers(k: Kit, c: V3, long: number, paint: number): void {
  for (const [s] of SIDES)
    for (let i = 0; i < 4; i++) {
      const at: V3 = [s * (c[0] + (i % 2) * 0.4), c[1] + 0.5 - i * 0.38, c[2] - (i % 2) * 0.3];
      const a = 0.16 - i * 0.16;
      k.tube(
        [
          at,
          [at[0] + s * long * 0.55, at[1] + long * 0.55 * a + 0.35, at[2] + 0.3],
          [at[0] + s * long, at[1] + long * a - 0.3, at[2] - 1.2],
        ],
        [0.09, 0.07, 0.02],
        { paint, bone: 'head', detail: 0.5, glow: 0.15 },
      );
    }
}
