// The guards in 3D. Each type has its own outline, so you can tell them apart across the room: the night
// watchman in his peaked cap, the sleepy one in a nightcap and cardigan, the captain in a long coat and white
// cap, the sniffer dog, and the clockwork robot.
import { Vector3 } from 'three';
import {
  both,
  ear,
  eye,
  type Frame,
  handAt,
  SIDES,
  skeleton,
  skirts,
  skull,
  sleeves,
  trousers,
} from './anatomy';
import { ease, Kit, type Paint, type V3 } from './kit';
import { belt, body, type Body, buttons, collar, jacket, type Ring, trunk } from './tailor';

export type GuardName = 'watch' | 'sleepy' | 'captain' | 'sniffer' | 'robo';
type Bulldog = 'watch' | 'sleepy' | 'captain';

const BRASS = 0xb98a3c;
const STEEL = 0x9aa3b4;

/** Builds one of the guards. `fine` is how smooth to make it. */
export function buildGuard(name: GuardName, fine = 1): Kit {
  const k = new Kit(fine);
  if (name === 'sniffer') dog(k);
  else if (name === 'robo') robo(k);
  else bulldog(k, name);
  return k;
}

/** Each bulldog's coat: the main color, the pale muzzle and chest, and the darker ears and brow. */
const FUR: Record<Bulldog, { coat: number; pale: number; dark: number; iris: number }> = {
  watch: { coat: 0xa8713f, pale: 0xe0d0b8, dark: 0x7a4a28, iris: 0x5a3216 },
  sleepy: { coat: 0xc0a078, pale: 0xe8dcc8, dark: 0x957450, iris: 0x5a3a20 },
  captain: { coat: 0x7d7a80, pale: 0xd2cecb, dark: 0x57545c, iris: 0x4a3a2a },
};

function bulldog(k: Kit, name: Bulldog): void {
  const up = name === 'captain' ? 1.08 : 1;
  const f: Frame = {
    hips: 27.5 * up,
    waist: 32 * up,
    shoulder: 45.6 * up,
    neck: 48 * up,
    eyes: 48 * up + 7.7,
    hipX: 4.1,
    armX: 8.7,
    elbow: [11, 35.2 * up, -0.6],
    wrist: [11.8, 26.6 * up, 1.8],
  };
  skeleton(k, f);
  const stout = name === 'captain' ? 0.92 : 1;
  const rings = (
    [
      [23.5, 5, 4.6, 0],
      [25.5, 7.4, 6, 0],
      [28, 8, 6.6, 0.3],
      [32, 8.2, 7.1, 0.9],
      [36, 8.5, 7, 0.9],
      [40, 9, 6.6, 0.7],
      [43.6, 8.9, 5.8, 0.4],
      [46, 7.4, 4.9, 0.1],
      [47.8, 5.2, 4.3, 0],
      [49.4, 4, 4, 0],
    ] as Ring[]
  ).map(([y, x, z, fwd]): Ring => [y * up, x * stout, z * stout, fwd]);
  const b = body(k, f, 1, rings);
  UNIFORMS[name](b);
  const c = FUR[name];
  for (const [s, n] of SIDES)
    handAt(k, s, n, [s * f.wrist[0], f.wrist[1], f.wrist[2]], 1.18, {
      paint: name === 'captain' ? 0xd8d6d2 : c.coat,
      stuff: name === 'captain' ? 'smooth' : 'fur',
      gloss: 0.1,
      fur: 0.2,
    });
  if (name !== 'sleepy') torch(k, f);
  bulldogHead(k, name, f);
  k.bone('tail0', 'hips', [0, f.hips - 1, -6]);
  if (name !== 'captain')
    k.ball([0, f.hips - 1, -6.6], [1.1, 1.3, 1.3], { paint: c.coat, stuff: 'fur', fur: 0.4, bone: 'tail0' });
}

const UNIFORMS: Record<Bulldog, (b: Body) => void> = {
  watch: (b) => {
    // Navy uniform: tunic, pale shirt, black tie, belt with pouches, a badge.
    const { k, f } = b;
    const navy = 0x2c3d63;
    trunk(b, { paint: 0xb9c3d6, seat: 0x252f4a });
    jacket(b, {
      top: 46.6,
      hem: 23,
      button: 41,
      paint: navy,
      inner: 0x1c2438,
      lapel: 0x34466f,
      gloss: 0.08,
      neckline: 0.55,
      below: 0.16,
    });
    buttons(b, [39, 36, 33, 30.4], 0, BRASS, 0.95, true);
    sleeves(k, f, { paint: navy, thick: 1.24, cuff: 0x1f2a44 });
    trousers(k, f, { paint: 0x252f4a, thick: 1.16, shoe: 0x17151a, gloss: 0.8, foot: 1.12 });
    collar(b, 0xcdd5e2);
    necktie(b, 0x15161f);
    belt(b, 28.6, 0x1a171a, STEEL, 1.35);
    pouches(b, 28.2);
    badge(b, 41, 0.62, 1);
    for (const [s] of SIDES) strap(b, s, navy, BRASS);
  },
  sleepy: (b) => {
    // Off duty in all but name: striped pajamas under a loose knitted cardigan, his badge still pinned on.
    const { k, f } = b;
    const stripe: Paint = (_d, _t, p) => (Math.sin(p.x * 3.1) > 0.45 ? 0x7486a3 : 0xb9c3d0);
    trunk(b, { paint: stripe, seat: 0xb9c3d0 });
    jacket(b, {
      top: 46.4,
      hem: 21.5,
      button: 30,
      paint: 0x7a6a58,
      inner: 0x5d5042,
      neckline: 0.62,
      out: 0.8,
      flare: 0.5,
    });
    buttons(b, [29, 26.4], 0.5, 0x4a3828, 1.3);
    sleeves(k, f, { paint: 0x7a6a58, thick: 1.3, cuff: 0x695a4a });
    trousers(k, f, { paint: 0x93a2b8, thick: 1.18, shoe: 0x6e3f3c, gloss: 0.05, sole: 0x4a3a34, foot: 1.12 });
    badge(b, 40, 0.7, 1.25);
  },
  captain: (b) => {
    // A long burgundy greatcoat, double-breasted, with a black belt and restrained gold.
    const { k, f } = b;
    const wool = 0x5e2233;
    trunk(b, { paint: 0xdcd8d0, seat: 0x23222e });
    jacket(b, {
      top: 50.4,
      hem: 27,
      button: 45.6,
      paint: wool,
      inner: 0x3a1822,
      lapel: 0x4d1b2a,
      gloss: 0.08,
      neckline: 0.5,
      below: 0,
      out: 0.8,
    });
    skirts(k, 31, 21, [8.9, 7.7], { outer: wool, inner: 0x3a1822, wrap: 3.06, flare: 2.4 });
    buttons(b, [43.5, 40, 36.5], 2.5, BRASS, 1.2, true);
    buttons(b, [43.5, 40, 36.5], -2.5, BRASS, 1.2, true);
    sleeves(k, f, { paint: wool, thick: 1.24, cuff: 0x3f1521 });
    trousers(k, f, { paint: 0x23222e, thick: 1.1, shoe: 0x141217, gloss: 1, boot: true, foot: 1.12 });
    collar(b, 0xe6e2da);
    necktie(b, 0x1c1a22);
    belt(b, 31.6, 0x17141a, BRASS, 2.1);
    badge(b, 45, 0.72, 1.05);
    for (const [s] of SIDES) {
      strap(b, s, BRASS, BRASS);
      k.ring([s * f.wrist[0], f.wrist[1] + 1.8, f.wrist[2] - 0.2], 2.15, 0.2, {
        paint: BRASS,
        stuff: 'metal',
        gloss: 0.6,
        bone: s > 0 ? 'foreL' : 'foreR',
        turn: [Math.PI / 2, 0, 0],
      });
    }
  },
};

function necktie(b: Body, paint: number): void {
  const y = b.f.neck - 1.3;
  const at = (h: number, out: number): V3 => {
    const [, z, fwd] = b.build(h, out);
    return [0, h, z + fwd];
  };
  b.k.ball([0, y, 4.5], [0.75, 0.7, 0.5], { paint, stuff: 'cloth', bone: 'chest' });
  b.k.tube([[0, y - 0.4, 4.7], at(y - 3.4, 0.25), at(y - 8, 0.2)], [0.55, 0.85, 1.15], {
    paint,
    stuff: 'cloth',
    bone: 'chest',
    detail: 1.2,
  });
}
/** A shoulder strap with its button. */
function strap(b: Body, s: number, paint: number, button: number): void {
  const { k, f } = b;
  k.ball([s * (f.armX - 1.4), f.shoulder + 1.5, 0], [2.3, 0.4, 1.15], {
    paint,
    stuff: paint === BRASS ? 'metal' : 'cloth',
    gloss: 0.5,
    bone: 'chest',
    turn: [0, 0, -s * 0.36],
  });
  k.ball([s * (f.armX - 3), f.shoulder + 2.4, 0], [0.36, 0.3, 0.36], {
    paint: button,
    stuff: 'metal',
    gloss: 1,
    bone: 'chest',
  });
}
function badge(b: Body, y: number, a: number, more: number): void {
  const [x, z, fwd] = b.build(y, more);
  b.k.ball([Math.sin(a) * x, y, Math.cos(a) * z + fwd], [1.05, 1.3, 0.34], {
    paint: BRASS,
    stuff: 'metal',
    gloss: 1,
    bone: 'chest',
    turn: [0, a, 0],
    detail: 1.8,
    sculpt: (d) => {
      // A shield: square shoulders, a point below.
      if (d.y < 0) d.x *= 1 - d.y * d.y * 0.5;
      else d.x *= 1.12;
    },
  });
}
function pouches(b: Body, y: number): void {
  for (const [a, w] of [
    [1.1, 1.3],
    [-0.95, 1.2],
    [-1.6, 1.5],
  ]) {
    const [x, z, fwd] = b.build(y, 1.7);
    b.k.ball([Math.sin(a) * x, y - 0.8, Math.cos(a) * z + fwd], [w, 1.7, 0.95], {
      paint: 0x201c1f,
      gloss: 0.35,
      bone: 'hips',
      turn: [0, a, 0],
      sculpt: (d) => {
        for (const c of ['x', 'y', 'z'] as const) d[c] = Math.sign(d[c]) * Math.abs(d[c]) ** 0.55 * 0.86;
      },
    });
  }
}

/** The torch in his right hand, lit. */
function torch(k: Kit, f: Frame): void {
  const [x, y, z] = [-f.wrist[0] + 0.5, f.wrist[1] - 3.6, f.wrist[2]];
  const on = { bone: 'handR', stuff: 'metal' as const, gloss: 0.6 };
  k.tube(
    [
      [x, y, z - 2.6],
      [x, y, z + 5],
    ],
    [0.85, 0.85],
    { ...on, paint: 0x3c3f49 },
  );
  k.tube(
    [
      [x, y, z + 4.6],
      [x, y, z + 6.8],
    ],
    [0.95, 1.5],
    { ...on, paint: 0x565a66, round: false },
  );
  k.ball([x, y, z + 6.8], [1.35, 1.35, 0.35], { paint: 0xffeebb, bone: 'handR', glow: 1 });
}

function bulldogHead(k: Kit, name: Bulldog, f: Frame): void {
  const { coat, pale, dark, iris } = FUR[name];
  const c: V3 = [0, f.neck + 6.4, 1.6];
  k.tube(
    [
      [0, f.neck - 2.4, -0.4],
      [0, f.neck + 1.4, 0],
      [0, f.neck + 4.2, 0.4],
    ],
    [4.4, 4.7, 5.4],
    {
      paint: coat,
      stuff: 'fur',
      fur: 0.25,
      bone: (_p, t) => ['chest', 'head', ease(0.3, 0.9, t)],
      detail: 1.4,
    },
  );
  const on = skull(
    k,
    c,
    [6.9, 6, 6.2],
    [
      { at: [0, -0.32, 0.95], wide: 0.5, by: [0, -0.3, 2.3] }, // a short blunt muzzle
      ...both([0.4, -0.42, 0.82], 0.27, [1.15, -1.5, 1.35]), // the flews, hanging over the jaw
      { at: [0, -0.8, 0.6], wide: 0.3, by: [0, -0.7, 1.9] }, // the jaw, set forward
      { at: [0, 0.02, 1], wide: 0.17, by: [0, 0, -0.75] }, // the stop between the eyes
      { at: [0, 0.2, 0.98], wide: 0.12, by: [0, 0, 0.5] }, // wrinkles
      { at: [0, 0.4, 0.92], wide: 0.12, by: [0, 0, 0.35] },
      ...both([0.42, 0.14, 0.9], 0.17, [0, 0, -0.75]), // the sockets
      ...both([0.38, 0.38, 0.85], 0.2, [0.1, -0.15, 0.95]), // a heavy brow
      ...both([0.85, -0.45, 0.35], 0.4, [1.1, -1.1, 0.2]), // the cheeks
    ],
    {
      paint: (d) => {
        const blaze = d.z > 0.2 && Math.abs(d.x) < 0.09 + Math.max(0, d.y) * 0.1;
        const muzzle = d.z > 0.3 && d.y < -0.12 - Math.abs(d.x) * 0.12;
        if (blaze || muzzle || d.y < -0.7) return pale;
        return Math.abs(Math.abs(d.x) - 0.42) < 0.2 && d.y > 0.02 && d.y < 0.4 && d.z > 0.5 ? dark : coat;
      },
      fur: 0.32,
      crown: 0.86,
    },
  );
  // A broad black nose, pushed back; the line of the mouth; lower teeth just showing.
  const nose = on(0, -0.12, 1);
  k.ball([0, nose[1], nose[2] + 0.05], [1.55, 1.05, 0.8], {
    paint: (d) =>
      Math.abs(Math.abs(d.x) - 0.48) < 0.16 && Math.abs(d.y + 0.1) < 0.24 && d.z > 0 ? 0x050406 : 0x26212a,
    bone: 'head',
    gloss: 0.55,
    detail: 2.4,
  });
  const lip = 0x2a1c20;
  k.tube([on(0, -0.27, 1), on(0, -0.52, 0.86)], [0.13, 0.16], { paint: lip, bone: 'head', detail: 0.7 });
  for (const [s] of SIDES) {
    k.tube(
      [on(0, -0.52, 0.86), on(s * 0.24, -0.63, 0.8), on(s * 0.52, -0.66, 0.62), on(s * 0.72, -0.62, 0.4)],
      [0.18, 0.24, 0.22, 0.05],
      {
        paint: lip,
        bone: 'head',
        detail: 0.9,
      },
    );
    const t = on(s * 0.2, -0.64, 0.82);
    k.tube([t, [t[0], t[1] + 0.95, t[2] + 0.15]], [0.27, 0.08], {
      paint: 0xe6dfcc,
      gloss: 0.5,
      bone: 'head',
      detail: 0.8,
    });
  }
  const sit = on(0.42, 0.12, 0.9);
  for (const [s, n] of SIDES) {
    eye(k, s, [s * sit[0], f.eyes - 0.55, sit[2] - 0.7], 1.45, {
      iris,
      slit: false,
      lid: dark,
      out: 0.34,
      tilt: name === 'sleepy' ? -0.2 : 0.2,
      upper: name === 'sleepy' ? 0.05 : 0.38,
      lower: 0.55,
      glow: 0.05,
    });
    // Small folded ears.
    k.bone(`ear${n}`, 'head', [s * 5.2, c[1] + 3.8, -0.5]);
    k.sheet(
      7,
      7,
      (u, v) => {
        const x = u * 2 - 1;
        const w = (1 - v) ** 0.7;
        const over = Math.sin(v * 2.2) * 1.4;
        return new Vector3(
          s * (5.3 + over * 1.25 + v * 0.9),
          c[1] + 3.7 + over * 0.8 - v * v * 4.3,
          -0.6 + x * w * 2.1 + v * 1.3,
        );
      },
      0.55,
      () => new Vector3(-s, 0, 0),
      { outer: dark, inner: 0x8a5f55, stuff: 'fur', fur: 0.2, bone: `ear${n}` },
    );
  }
  if (name === 'captain')
    // A full white mustache.
    for (const [s] of SIDES) {
      const [a, b] = [on(s * 0.08, -0.36, 1), on(s * 0.5, -0.52, 0.75)];
      k.tube([a, [b[0], b[1], b[2] + 0.7], [b[0] + s * 2, b[1] - 0.4, b[2] - 0.9]], [0.7, 1.05, 0.2], {
        paint: 0xe4e1dc,
        stuff: 'fur',
        fur: 0.7,
        bone: 'head',
        detail: 1.3,
      });
    }
  if (name === 'sleepy') nightcap(k, c[1]);
  else cap(k, c[1] + 0.9, name === 'captain');
}

/** A peaked service cap; the captain's has a white top and gold braid. */
function cap(k: Kit, c: number, captain: boolean): void {
  const top = captain ? 0xd9d6d0 : 0x2c3d63;
  const band = captain ? 0x3f1521 : 0x1a2338;
  // Tipped back a little, so that the eyes show under the peak.
  const turn: V3 = [-0.1, 0, 0];
  k.stack(
    [0, c, 0.4],
    [
      [2.7, 6.3, 6.1, 0],
      [3, 6.6, 6.4, 0],
      [5.2, 6.6, 6.4, 0],
    ],
    { paint: band, stuff: 'cloth', bone: 'head', detail: 1.4, turn },
  );
  k.stack(
    [0, c, 0.4],
    [
      [5, 6.55, 6.35, 0],
      [6, 7.6, 7.4, 0.1],
      [7, 8.3, 8, 0.2],
      [7.6, 8.1, 7.8, 0.2],
      [8.2, 6.4, 6.2, 0.4],
      [8.5, 3, 3, 0.6],
    ],
    { paint: top, stuff: 'cloth', bone: 'head', detail: 1.5, smooth: 2, turn },
  );
  k.sheet(
    16,
    5,
    (u, v) => {
      const a = (u * 2 - 1) * 1.05;
      const r = 6.4 + v * 2.9 * Math.cos(a * 1.35);
      return new Vector3(Math.sin(a) * r, c + 3.1 - v * 1.15 * Math.cos(a), Math.cos(a) * r + 0.3);
    },
    0.3,
    () => new Vector3(0, -1, 0),
    { outer: 0x15141a, inner: 0x0e0d12, gloss: 0.85, bone: 'head' },
  );
  k.ring([0, c + 3.4, 0.7], 6.55, 0.2, {
    paint: captain ? BRASS : 0x111118,
    stuff: captain ? 'metal' : 'smooth',
    gloss: 0.8,
    bone: 'head',
    turn: [Math.PI / 2 - 0.1, 0, 0],
    squash: 0.97,
  });
  k.ball([0, c + 5.4, 7.3], [1, 1.25, 0.4], {
    paint: BRASS,
    stuff: 'metal',
    gloss: 1,
    bone: 'head',
    turn: [-0.35, 0, 0],
    detail: 1.4,
  });
}

/** A soft knitted nightcap, hanging to one side. */
function nightcap(k: Kit, c: number): void {
  k.stack(
    [0, c, 0.2],
    [
      [2.6, 6.2, 6, 0],
      [2.8, 6.75, 6.5, 0],
      [4.2, 6.75, 6.5, 0],
      [4.4, 6.2, 6, 0],
    ],
    { paint: 0xc9c3b6, stuff: 'cloth', bone: 'head', detail: 1.4, turn: [-0.14, 0, 0.03] },
  );
  k.tube(
    [
      [0, c + 3.2, -0.2],
      [0.4, c + 6, -1],
      [3.4, c + 7.6, -2.6],
      [7.2, c + 5, -4],
      [8.4, c + 0.4, -4.2],
    ],
    [6, 5.2, 3.5, 2, 0.9],
    {
      paint: (_d, t) => (Math.sin(t * 40) > 0.2 ? 0x8d4a4c : 0x9f8f86),
      stuff: 'cloth',
      bone: 'head',
      detail: 1.6,
    },
  );
  k.ball([8.5, c - 0.8, -4.2], [1.15, 1.15, 1.15], { paint: 0xc9c3b6, stuff: 'fur', fur: 0.6, bone: 'head' });
}

/** The sniffer dog: a shepherd in a working harness. */
function dog(k: Kit): void {
  const tan = 0xa87342;
  const black = 0x2c2728;
  k.bone('hips', null, [0, 22, 0]);
  k.bone('head', 'hips', [0, 27.5, 10.5]);
  k.bone('eyes', 'head', [0, 34, 0]);
  k.bone('tail0', 'hips', [0, 23, -13]);
  const legs: ['FL' | 'FR' | 'BL' | 'BR', number, number][] = [
    ['FL', 3.3, 8],
    ['FR', -3.3, 8],
    ['BL', 3.2, -10],
    ['BR', -3.2, -10],
  ];
  for (const [n, x, z] of legs) {
    const back = n[0] === 'B';
    k.bone(`leg${n}`, 'hips', [x, 19.5, z]);
    k.bone(`shin${n}`, `leg${n}`, [x * 1.02, 10.5, z + (back ? 0.8 : -0.5)]);
    k.bone(`paw${n}`, `shin${n}`, [x * 1.02, 2.2, z]);
    k.tube(
      [
        [x * 0.86, 21, z + (back ? 0.4 : 0)],
        [x, 15.5, z + (back ? 1.2 : -0.2)],
        [x * 1.02, 10.5, z + (back ? 0.3 : -0.5)],
        [x * 1.02, 6.5, z + (back ? -1.4 : 0)],
        [x * 1.02, 2.2, z],
      ],
      back ? [4.4, 3.5, 1.9, 1.3, 1.35] : [3.2, 2.5, 1.7, 1.35, 1.4],
      {
        paint: (_d, t) => (t < 0.16 ? 0x6e4a30 : tan),
        stuff: 'fur',
        fur: 0.45,
        bone: (p) => [`shin${n}`, `leg${n}`, ease(9, 12, p.y)],
        detail: 1.4,
      },
    );
    k.ball([x * 1.04, 1.25, z + 1.1], [1.65, 1.25, 2.5], {
      paint: tan,
      stuff: 'fur',
      fur: 0.2,
      bone: `paw${n}`,
      sculpt: (d) => {
        d.y = Math.max(d.y, -0.7);
      },
    });
    for (const i of [-1, 0, 1])
      k.ball([x * 1.04 + i * 0.95, 1, z + 3], [0.56, 0.8, 0.85], {
        paint: tan,
        stuff: 'fur',
        fur: 0.1,
        bone: `paw${n}`,
        detail: 0.7,
      });
  }
  // Deep in the chest, tucked at the waist; a black saddle over tan.
  k.tube(
    [
      [0, 21.8, -13],
      [0, 22, -8],
      [0, 21.6, -1],
      [0, 21.2, 6],
      [0, 24.2, 10.4],
      [0, 29, 13],
    ],
    [4.2, 5, 4.9, 6.3, 5.3, 4.1],
    {
      paint: (d, t) => (d.z > 0.25 && t < 0.86 ? black : tan),
      stuff: 'fur',
      fur: 0.55,
      bone: (_p, t) => ['hips', 'head', ease(0.84, 1, t)],
      flat: 0.86,
      detail: 2,
    },
  );
  // The harness.
  k.tube(
    [
      [0, 21.4, -2.6],
      [0, 21.2, 4.4],
    ],
    [5.75, 6.95],
    { paint: 0x2a3654, stuff: 'cloth', bone: 'hips', round: false, detail: 1.8, flat: 0.88 },
  );
  for (const z of [-2.4, 4.2])
    k.ring([0, 21.3, z], z < 0 ? 5.7 : 6.85, 0.34, { paint: 0x8d9098, bone: 'hips', gloss: 0.4, squash: 1 });
  k.tube(
    [
      [0, 27.4, -1.4],
      [0, 29.3, 1],
      [0, 28.4, 3.6],
    ],
    [0.4, 0.45, 0.4],
    { paint: 0x1a1a20, gloss: 0.3, bone: 'hips' },
  );
  for (const [s] of SIDES)
    k.ball([s * 5.7, 22.6, 1], [0.25, 1.4, 1.4], { paint: BRASS, stuff: 'metal', gloss: 0.9, bone: 'hips' });
  k.ring([0, 27.2, 11.9], 5.1, 0.55, {
    paint: 0x1d1a1c,
    gloss: 0.45,
    bone: 'hips',
    turn: [-0.95, 0, 0],
    squash: 1,
  });
  k.ball([0, 24, 15.6], [0.7, 0.85, 0.3], { paint: BRASS, stuff: 'metal', gloss: 1, bone: 'hips' });

  const c: V3 = [0, 33, 15.6];
  const on = skull(
    k,
    c,
    [4.1, 4, 4.6],
    [
      { at: [0, -0.3, 0.95], wide: 0.4, by: [0, -0.4, 5.6] }, // a long muzzle
      { at: [0, -0.62, 0.78], wide: 0.24, by: [0, -0.5, 2.6] },
      ...both([0.42, 0.2, 0.88], 0.18, [0, 0, -0.45]),
      ...both([0.4, 0.45, 0.8], 0.2, [0, 0.1, 0.35]),
      ...both([0.9, -0.3, 0], 0.4, [0.7, -0.4, 0]),
    ],
    {
      paint: (d) => (d.z > 0.55 && d.y < 0.12 && Math.abs(d.x) < 0.5 ? black : d.y > 0.55 ? 0x4a3830 : tan),
      fur: 0.6,
      crown: 0.88,
    },
  );
  const nose = on(0, -0.16, 1);
  k.ball([0, nose[1] + 0.2, nose[2] - 0.1], [1, 0.75, 0.75], {
    paint: 0x17141a,
    bone: 'head',
    gloss: 0.6,
    detail: 1.5,
  });
  for (const [s, n] of SIDES) {
    k.tube(
      [on(s * 0.1, -0.5, 0.9), on(s * 0.32, -0.46, 0.84), on(s * 0.6, -0.42, 0.62)],
      [0.12, 0.14, 0.05],
      {
        paint: 0x120e10,
        bone: 'head',
        detail: 0.8,
      },
    );
    const sit = on(0.42, 0.2, 0.88);
    eye(k, s, [s * sit[0], 34, sit[2] - 0.55], 0.98, {
      iris: 0x7a4a1c,
      slit: false,
      lid: black,
      out: 0.5,
      tilt: 0.25,
      upper: 0.42,
      lower: 0.6,
      glow: 0.08,
    });
    k.bone(`ear${n}`, 'head', [s * 2.6, 36, 14]);
    ear(k, n, [s * 2.7, 35.4, 14.4], [s * 3.5, 42.6, 14.2], [s * 1.95, -0.6, -0.3], {
      back: 0x3a2e2a,
      inside: 0x8a6858,
      fur: 0.3,
    });
  }
  k.tube(
    [
      [0, 23, -12.6],
      [0, 19.5, -16.5],
      [0, 14, -18.5],
      [0, 9.5, -20.5],
    ],
    [1.6, 1.7, 1.9, 0.6],
    {
      paint: (d, t) => (d.z < 0 || t > 0.8 ? black : tan),
      stuff: 'fur',
      fur: 1.3,
      bone: 'tail0',
      detail: 1.4,
    },
  );
}

/** A clockwork automaton in gunmetal and brass, with one red lens and a top hat. */
function robo(k: Kit): void {
  const gun = 0x5a5d68;
  const dark = 0x33343d;
  const f: Frame = {
    hips: 29,
    waist: 33,
    shoulder: 49,
    neck: 53,
    eyes: 59,
    hipX: 4.4,
    armX: 10.6,
    elbow: [12.4, 37.6, -0.6],
    wrist: [13, 27.4, 1.8],
  };
  skeleton(k, f);
  const m = { stuff: 'metal' as const, gloss: 0.8 };
  for (const [s, n] of SIDES) {
    const x = s * f.hipX;
    // Legs: pistons between armored plates.
    k.ball([x, f.hips - 0.5, 0], [2.6, 2.6, 2.6], { ...m, paint: dark, bone: `leg${n}` });
    k.tube(
      [
        [x, f.hips - 1.5, 0],
        [x * 1.04, f.hips * 0.55, 0.6],
      ],
      [2.9, 2],
      { ...m, paint: gun, bone: `leg${n}`, detail: 1.3 },
    );
    k.ball([x * 1.04, f.hips * 0.53, 0.9], [2.1, 2.1, 2.1], { ...m, paint: BRASS, bone: `shin${n}` });
    k.tube(
      [
        [x * 1.04, f.hips * 0.5, 0.6],
        [x * 1.06, 9, 0],
        [x * 1.08, 4, -0.3],
      ],
      [2.2, 3, 2.1],
      { ...m, paint: gun, bone: `shin${n}`, detail: 1.3 },
    );
    for (const h of [12.6, 5.6])
      k.ring([x * 1.06, h, 0.1], h > 10 ? 2.65 : 2.4, 0.3, {
        ...m,
        paint: BRASS,
        bone: `shin${n}`,
        turn: [Math.PI / 2, 0, 0],
      });
    k.ball([x * 1.1, 1.7, 1.8], [2.9, 2.1, 5.2], {
      ...m,
      paint: dark,
      bone: `foot${n}`,
      detail: 1.4,
      sculpt: (d) => {
        d.y = Math.max(d.y, -0.75);
      },
    });
    // Arms.
    k.ball([s * (f.armX + 0.4), f.shoulder + 0.4, 0], [3.7, 3.5, 3.9], {
      ...m,
      paint: gun,
      bone: `arm${n}`,
      detail: 1.5,
      sculpt: (d) => {
        if (d.y < -0.25) d.y = -0.25;
      },
    });
    k.ring([s * (f.armX + 0.4), f.shoulder - 0.3, 0], 3.6, 0.32, {
      ...m,
      paint: BRASS,
      bone: `arm${n}`,
      turn: [Math.PI / 2, 0, 0],
    });
    k.tube(
      [
        [s * f.armX, f.shoulder - 1, 0],
        [s * f.elbow[0], f.elbow[1], f.elbow[2]],
      ],
      [1.7, 1.5],
      { ...m, paint: dark, bone: `arm${n}` },
    );
    k.ball([s * f.elbow[0], f.elbow[1], f.elbow[2]], [2, 2, 2], { ...m, paint: BRASS, bone: `fore${n}` });
    k.tube(
      [
        [s * f.elbow[0], f.elbow[1] - 1, f.elbow[2]],
        [s * 12.8, 32, 0.6],
        [s * f.wrist[0], f.wrist[1] + 0.4, f.wrist[2]],
      ],
      [2, 2.6, 1.8],
      { ...m, paint: gun, bone: `fore${n}`, detail: 1.3 },
    );
    handAt(k, s, n, [s * f.wrist[0], f.wrist[1], f.wrist[2]], 1.2, {
      paint: dark,
      stuff: 'metal',
      gloss: 0.7,
    });
  }
  // The body: a riveted boiler, broad at the shoulders.
  k.stack(
    [0, 0, 0],
    [
      [26.5, 4.6, 4.2],
      [28, 6.4, 5.4],
      [31, 6.2, 5.2],
      [33, 5.4, 4.6],
    ],
    { ...m, paint: dark, bone: 'hips', detail: 1.5, smooth: 2 },
  );
  k.stack(
    [0, 0, 0],
    [
      [32.6, 5.6, 4.8],
      [34, 7.2, 6.1, 0.2],
      [40, 9.1, 7.6, 0.6],
      [46, 9.8, 7.4, 0.5],
      [50, 8.4, 6.2, 0.1],
      [52, 5, 4.4],
    ],
    { ...m, paint: gun, bone: 'chest', detail: 1.8, smooth: 3 },
  );
  for (const [y, x, z, fwd] of [
    [35, 7.6, 6.5, 0.3],
    [49, 9, 6.7, 0.2],
  ]) {
    k.stack(
      [0, 0, fwd],
      [
        [y - 0.7, x - 0.2, z - 0.2],
        [y - 0.6, x + 0.15, z + 0.15],
        [y + 0.6, x + 0.15, z + 0.15],
        [y + 0.7, x - 0.2, z - 0.2],
      ],
      { ...m, paint: BRASS, bone: 'chest', detail: 1.6 },
    );
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      k.ball([Math.sin(a) * (x + 0.25), y, Math.cos(a) * (z + 0.25) + fwd], [0.32, 0.32, 0.32], {
        ...m,
        paint: 0xd8b066,
        bone: 'chest',
        detail: 0.6,
      });
    }
  }
  // A pressure gauge, and light from the furnace through a grille.
  k.ring([3.2, 43.6, 7.75], 1.9, 0.4, { ...m, paint: BRASS, bone: 'chest', turn: [-0.05, 0.3, 0] });
  k.ball([3.2, 43.6, 7.75], [1.8, 1.8, 0.35], {
    paint: (d) => (Math.abs(d.x - d.y * 0.6) < 0.1 && d.y > -0.1 ? 0x8a1f1a : 0xd8cfb4),
    bone: 'chest',
    gloss: 0.8,
    glow: 0.15,
    detail: 2.4,
    turn: [-0.05, 0.3, 0],
  });
  for (let i = 0; i < 4; i++)
    k.tube(
      [
        [-4.6, 45.4 - i * 1.5, 7.2 + i * 0.1],
        [-1.2, 45.4 - i * 1.5, 8 + i * 0.08],
      ],
      [0.42, 0.42],
      { paint: 0xe0702a, glow: 0.8, bone: 'chest', detail: 0.8 },
    );
  // The head: a riveted helmet with a jaw plate and one lens.
  k.tube(
    [
      [0, 51, 0],
      [0, 54.6, 0],
    ],
    [2.9, 2.6],
    { ...m, paint: dark, bone: 'head', detail: 1.2 },
  );
  k.stack(
    [0, 0, 0.4],
    [
      [53.6, 3.2, 3.6, 0.6],
      [54.6, 4.4, 4.9, 0.5],
      [58, 5.1, 5.2],
      [61, 5, 5],
      [63.6, 4, 4],
      [64.6, 2.2, 2.2],
    ],
    { ...m, paint: gun, bone: 'head', detail: 1.7, smooth: 2 },
  );
  k.ring([0, 56.4, 0.6], 5, 0.3, {
    ...m,
    paint: BRASS,
    bone: 'head',
    turn: [Math.PI / 2, 0, 0],
    squash: 1.02,
  });
  k.ring([0, 59, 5.6], 2.35, 0.6, { ...m, paint: BRASS, bone: 'head' });
  k.ball([0, 59, 5.3], [2.15, 2.15, 1.3], {
    paint: 0xc4261c,
    bone: 'eyes',
    glow: 0.85,
    gloss: 1,
    detail: 1.4,
  });
  k.ball([0, 59, 6.35], [0.8, 0.8, 0.4], { paint: 0xffb79a, bone: 'eyes', glow: 1 });
  // Top hat.
  k.stack(
    [0, 0, 0.2],
    [
      [62.4, 6.6, 6.6],
      [62.7, 6.7, 6.7],
      [63, 4.4, 4.4],
      [63.4, 4.25, 4.25],
      [65.1, 4.25, 4.25],
      [65.3, 4.25, 4.25],
      [71, 4.5, 4.5],
      [71.5, 4.2, 4.2],
    ],
    {
      paint: (_d, _t, p) => (p.y > 63.1 && p.y < 65.2 ? 0x6e1f2a : 0x1f1e26),
      bone: 'head',
      gloss: 0.35,
      detail: 1.8,
    },
  );
}
