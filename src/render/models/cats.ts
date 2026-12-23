// The cats in 3D: Leo, the four rivals and NightClaw, from one body with different fur, clothes and gear.
import { Vector3 } from 'three';
import { ease, Kit, type Paint, type V3 } from './kit';

export type CatName = 'leo' | 'luna' | 'mittens' | 'sammy' | 'prof' | 'nightclaw';

interface CatLook {
  tall?: number; // stretches the legs and body
  wide?: number; // widens the body
  head: Paint; // the fur, by where it is on the head
  muzzle: number;
  ear: number;
  earInside: number;
  nose: number;
  iris: number;
  slyness: number; // 0 = round eyes, 1 = half closed from above
  mask?: number;
  arm: Paint; // along the arm, shoulder to wrist
  hand: number;
  torso: Paint;
  leg: Paint;
  foot: number;
  shoe?: boolean;
  tail: Paint;
  tailSize?: number;
  tufts?: number; // the color of fluffy cheeks
}

const INK = 0x35345c;
const SACK = 0xb07a3e;
const GOLD = 0xf4bf45;

const LOOKS: Record<CatName, CatLook> = {
  leo: {
    head: (d) => {
      // A black cap with a white blaze between the eyes, opening out to white cheeks.
      const blaze = d.z > 0 && Math.abs(d.x) < 0.1 + Math.max(0, 0.32 - d.y) * 0.32;
      const cheeks = d.z > -0.1 && d.y < -0.2 - Math.abs(d.x) * 0.12;
      return blaze || cheeks ? 0xfdfaf4 : INK;
    },
    muzzle: 0xffffff,
    ear: INK,
    earInside: 0xf2938a,
    nose: 0xf28a93,
    iris: 0xffc928,
    slyness: 0.3,
    mask: 0x111022,
    arm: (_d, t) => (t > 0.86 ? 0xffffff : 0x424a96),
    hand: 0xffffff,
    torso: (_d, _t, p) => {
      if (p.z > 0) {
        const open = (p.y - 22.5) * 0.5;
        const x = Math.abs(p.x);
        if (x < open * 0.72 && p.y > 26.5) return 0xffffff;
        if (x < open) return 0x5a64ac; // the waistcoat
        if (x < open + 1.3 && p.y > 24) return 0x222650; // the lapels
      }
      return 0x424a96;
    },
    leg: 0x394085,
    foot: 0xffffff,
    tail: (_d, t) => (t > 0.74 ? 0xffffff : INK),
    tufts: INK,
  },
  luna: {
    head: 0x26233f,
    muzzle: 0x35314f,
    ear: 0x26233f,
    earInside: 0xd97f9a,
    nose: 0x4a4468,
    iris: 0x8dff3a,
    slyness: 0.55,
    arm: 0x26233f,
    hand: 0x26233f,
    torso: 0x2d2a55,
    leg: 0x26233f,
    foot: 0x26233f,
    tail: 0x26233f,
    tailSize: 1.35,
  },
  mittens: {
    head: (d) => {
      if (d.z > 0.2 && Math.abs(d.x) < 0.13 && d.y > 0.2) return 0xfff3e0;
      if (d.z > 0 && d.y < -0.42) return 0xfff3e0;
      return stripes(d.y * 7 + Math.abs(d.x) * 4 + d.z * 2, 0xff8a24, 0x33221f, 0.45);
    },
    muzzle: 0xfff6ea,
    ear: 0x33221f,
    earInside: 0xf2938a,
    nose: 0xe8697c,
    iris: 0x9ae04a,
    slyness: 0.36,
    mask: 0x1d1720,
    arm: (_d, t) => (t > 0.84 ? 0xfff6ea : stripes(t * 22, 0xff8a24, 0x33221f, 0.2)),
    hand: 0xfff6ea,
    torso: (d, _t, p) =>
      p.y < 24
        ? 0x4b4038
        : d.z > 0.75
          ? 0xfff3e0
          : stripes(p.y * 1.3 + Math.abs(d.x) * 3, 0xff8a24, 0x33221f, 0.35),
    leg: 0x4b4038,
    foot: 0xfff6ea,
    tail: (_d, t) => stripes(t * 24, 0xff8a24, 0x33221f, 0),
    tailSize: 1.3,
    tufts: 0xff8a24,
  },
  sammy: {
    head: (d) =>
      d.z > 0.1 && d.y < -0.35 ? 0xe9e4ea : stripes(d.y * 9 + Math.abs(d.x) * 5, 0x9a96a8, 0x5b586c, 0.4),
    muzzle: 0xf1edf2,
    ear: 0x3a4064,
    earInside: 0xe08d94,
    nose: 0xd9808c,
    iris: 0xffd23f,
    slyness: 0.48,
    arm: (_d, t) => (t > 0.7 ? stripes(t * 34, 0xa6a2b4, 0x5b586c, 0.1) : 0x3a4064),
    hand: 0x24273f,
    torso: (d, _t, p) =>
      d.z > 0 && Math.abs(p.x) < 0.5 ? 0xd9dcf0 : p.y > 21 && p.y < 23 ? 0xf0eef5 : 0x3a4064,
    leg: 0x2b2d47,
    foot: 0x24273f,
    shoe: true,
    tail: (_d, t) => stripes(t * 26, 0xa6a2b4, 0x55526a, 0.1),
  },
  prof: {
    wide: 1.28,
    head: (d) =>
      d.z > -0.1 && (d.y < -0.15 || Math.abs(d.x) < 0.16)
        ? 0xfff6e8
        : d.x > 0.2 && d.y > 0.2
          ? 0xf09a3a
          : d.x < -0.3
            ? 0xf09a3a
            : 0xfff0da,
    muzzle: 0xfff9f0,
    ear: 0xf09a3a,
    earInside: 0xf2938a,
    nose: 0xe8798a,
    iris: 0x5cc8f0,
    slyness: 0,
    mask: 0x1d1720,
    arm: (_d, t) => (t < 0.55 ? 0xf6ecd8 : t > 0.78 && t < 0.92 ? 0x6b4526 : 0xf09a3a),
    hand: 0xfff6e8,
    torso: (d, _t, p) =>
      p.y < 21.5
        ? 0x6b553d
        : d.z > 0 && Math.abs(p.x) < 3
          ? 0xf6ecd8
          : Math.abs(p.y - 26) < 0.6 && d.z > 0
            ? 0x3f4f2e
            : 0x64804a,
    leg: 0x6b553d,
    foot: 0x7a4a28,
    shoe: true,
    tail: (_d, t) => (t > 0.65 ? 0xfff6e8 : 0xf09a3a),
    tailSize: 1.2,
    tufts: 0xfff0da,
  },
  nightclaw: {
    tall: 1.24,
    head: (d) => (d.z > 0 && d.y < -0.45 ? 0x9d9cb4 : 0x33324a),
    muzzle: 0x6d6c86,
    ear: 0x33324a,
    earInside: 0x8c8aa8,
    nose: 0x1a1928,
    iris: 0xb45cff,
    slyness: 0.64,
    mask: 0xa3add6,
    arm: 0x33324a,
    hand: 0x33324a,
    torso: (d, _t, p) =>
      Math.abs(p.y - 25) < 1.2
        ? 0x6a6f92
        : d.z > 0 && Math.abs(p.x - (p.y - 32) * 0.8) < 0.9
          ? 0x565b80
          : 0x26263c,
    leg: 0x2c2b42,
    foot: 0x33324a,
    tail: (_d, t) => (t > 0.55 ? 0xb9bcd4 : 0x45445e),
    tailSize: 1.5,
    tufts: 0x8a89a4,
  },
};

/** Bands of two colors; `bias` makes the first wider. */
function stripes(x: number, a: number, b: number, bias: number): number {
  return Math.sin(x) > -bias ? a : b;
}

/** Builds one of the cats. */
export function buildCat(name: CatName): Kit {
  const k = new Kit();
  const L = LOOKS[name];
  const T = L.tall ?? 1;
  const W = L.wide ?? 1;
  const y = (v: number) => (v <= 36 ? v * T : v + 36 * (T - 1));
  const hipY = y(17);

  k.bone('hips', null, [0, hipY, 0]);
  k.bone('chest', 'hips', [0, y(25), 0]);
  k.bone('head', 'chest', [0, y(36.5), 0]);
  k.bone('eyes', 'head', [0, y(48.5), 0]);
  k.bone('sack', 'chest', [0, y(35), -6]);
  for (const [s, n] of SIDES) {
    k.bone(`ear${n}`, 'head', [s * 8, y(57), -1]);
    k.bone(`arm${n}`, 'chest', [s * 7.6 * W, y(33), 0]);
    k.bone(`fore${n}`, `arm${n}`, [s * 11 * W, y(26.5), 0]);
    k.bone(`hand${n}`, `fore${n}`, [s * 12.8 * W, y(19.4), 2.2]);
    k.bone(`leg${n}`, 'hips', [s * 4.3 * W, hipY - 0.5, 0]);
    k.bone(`shin${n}`, `leg${n}`, [s * 4.6 * W, y(9), 0.6]);
    k.bone(`foot${n}`, `shin${n}`, [s * 4.8 * W, y(2.6), 0]);
  }
  const tail: V3[] = [
    [0, hipY - 1, -4.5],
    [0, hipY - 2.5, -11],
    [2, hipY + 0.5, -17],
    [5.5, hipY + 7, -20],
    [9, hipY + 14, -18.5],
  ];
  tail.slice(0, 4).forEach((p, i) => k.bone(`tail${i}`, i ? `tail${i - 1}` : 'hips', p));

  legs(k, L, W, y, hipY);
  body(k, L, W, y, hipY);
  arms(k, L, W, y);
  head(k, L, y, name);
  const ts = L.tailSize ?? 1;
  k.tube(tail, [2, 2.5 * ts, 3 * ts, 3.1 * ts, 1.6 * ts], {
    paint: L.tail,
    bone: (_p, t) => {
      const s = Math.min(2.999, t * 4 - 0.4);
      const i = Math.max(0, Math.floor(s));
      return [`tail${i}`, `tail${Math.min(3, i + 1)}`, Math.max(0, s - i)];
    },
    detail: 1.3,
  });
  DRESS[name](k, y, W);
  k.reshape({ hips: hipY, legs: name === 'prof' ? 1.32 : 1.5, arms: 1.22, head: 0.78, neck: 'head' });
  return k;
}

const SIDES: [number, string][] = [
  [1, 'L'],
  [-1, 'R'],
];
type Up = (v: number) => number;

function legs(k: Kit, L: CatLook, W: number, y: Up, hipY: number): void {
  for (const [s, n] of SIDES) {
    k.tube(
      [
        [s * 3.8 * W, hipY + 1, 0],
        [s * 4.6 * W, y(9), 0.6],
        [s * 4.8 * W, y(3.4), 0],
      ],
      [4.7 * W, 3.8, 4.2],
      {
        paint: L.leg,
        bone: (_p, t) => [`leg${n}`, `shin${n}`, ease(0.38, 0.62, t)],
      },
    );
    // Big soft paws, or boots.
    k.ball([s * 5 * W, 2.4, 2.2], [3.7, 2.7, 5.4], {
      paint: L.foot,
      bone: `foot${n}`,
      gloss: L.shoe ? 0.4 : 0,
      sculpt: (d) => {
        if (d.y < -0.4) d.y = -0.4 - (d.y + 0.4) * -0.35;
      },
    });
    if (L.shoe) {
      k.ball([s * 5 * W, 0.9, 2.3], [4.1, 1, 5.9], { paint: 0xe8e4da, bone: `foot${n}` });
    } else
      for (const x of [-1.2, 1.2])
        k.ball([s * 5 * W + x, 2.6, 7.2], [0.35, 1.1, 0.6], {
          paint: 0xb9b4c8,
          bone: `foot${n}`,
          detail: 0.6,
          line: 0,
        });
  }
}

function body(k: Kit, L: CatLook, W: number, y: Up, hipY: number): void {
  k.stack(
    [0, 0, 0],
    (
      [
        [hipY - 3.4, 3.6, 3.4],
        [hipY - 2.2, 6.4, 5.2],
        [hipY, 7.5, 6],
        [y(20), 7.4, 6],
        [y(22.5), 7, 5.7],
        [y(24.5), 7, 5.7, 0.2],
        [y(26.5), 7.4, 5.9, 0.3],
        [y(28.5), 7.9, 6.1, 0.4],
        [y(30.5), 8.2, 6.1, 0.4],
        [y(32.5), 8, 5.7, 0.3],
        [y(34.3), 6.6, 4.9, 0.2],
        [y(35.8), 4.4, 3.9, 0.2],
        [y(38), 3.6, 3.6, 0.2],
      ] as [number, number, number, number?][]
    ).map(([h, a, b, z]) => [h, a * W, b * (1 + (W - 1) * 1.2), z]),
    {
      paint: L.torso,
      bone: (p) => ['hips', 'chest', ease(y(19), y(26), p.y)],
      detail: 2.2,
      smooth: 3,
    },
  );
}

function arms(k: Kit, L: CatLook, W: number, y: Up): void {
  for (const [s, n] of SIDES) {
    k.tube(
      [
        [s * 6.6 * W, y(33), 0],
        [s * 11 * W, y(26.5), 0],
        [s * 12.6 * W, y(20.5), 1.8],
      ],
      [3.3, 2.9, 2.6],
      { paint: L.arm, bone: (_p, t) => [`arm${n}`, `fore${n}`, ease(0.36, 0.64, t)], detail: 1.3 },
    );
    k.ball([s * 13 * W, y(18.4), 2.5], [3.1, 3.4, 3.3], { paint: L.hand, bone: `hand${n}` });
    k.ball([s * 11 * W, y(19), 4.6], [1.3, 1.9, 1.4], { paint: L.hand, bone: `hand${n}`, detail: 0.7 });
  }
}

function head(k: Kit, L: CatLook, y: Up, name: CatName): void {
  const c = y(48);
  k.ball([0, c, 0], [13.6, 12, 12], {
    paint: L.head,
    bone: 'head',
    detail: 2,
    sculpt: (d) => {
      // Fuller cheeks, a flatter crown and a slightly narrower chin.
      const low = Math.exp(-((d.y + 0.25) ** 2) * 6);
      d.x *= 1 + low * 0.1;
      if (d.y < -0.5) d.x *= 1 + (d.y + 0.5) * 0.35;
      if (d.y > 0) d.y *= 0.94;
    },
  });
  if (L.tufts !== undefined)
    for (const [s] of SIDES)
      for (const [dy, len, a] of [
        [-1.5, 7.4, 0.15],
        [-5, 6.8, -0.35],
      ])
        spike(k, [s * 11.6, c + dy, -0.5], [s * Math.cos(a), Math.sin(a), -0.28], len, 3.2, L.tufts, 'head');
  // Muzzle, nose and smile.
  for (const [s] of SIDES)
    k.ball([s * 2.5, c - 5.2, 10.6], [3.7, 3, 3.3], { paint: L.muzzle, bone: 'head', line: 0.5 });
  k.ball([0, c - 7.4, 9.6], [3, 2, 2.8], { paint: L.muzzle, bone: 'head', line: 0.5 });
  k.ball([0, c - 2.9, 13.6], [1.9, 1.25, 1.2], { paint: L.nose, bone: 'head', gloss: 0.6, line: 0.4 });
  for (const [s] of SIDES)
    k.tube(
      [
        [0, c - 6.3, 13.9],
        [s * 2.4, c - 7.5, 13.2],
        [s * 5, c - 6.2, 11.6],
      ],
      [0.35, 0.45, 0.3],
      { paint: 0x3a2030, bone: 'head', detail: 0.7, line: 0 },
    );
  eyes(k, L, c);
  // Ears.
  for (const [s, n] of SIDES) {
    const base = new Vector3(s * 7.6, c + 7.6, -0.5);
    const tip = new Vector3(s * 12.4, c + 19, -2.5);
    const across = new Vector3(s * 5.4, -2.6, 0);
    k.sheet(
      8,
      7,
      (u, v) => {
        const w = (1 - v) ** 0.85;
        const x = u * 2 - 1;
        return base
          .clone()
          .lerp(tip, v)
          .addScaledVector(across, x * w)
          .add(new Vector3(0, 0, (x * x * 2.2 - 1) * w));
      },
      2.4,
      (_u, v) => new Vector3(0, 0, -1 + v * 0.8),
      {
        bone: `ear${n}`,
        inner: L.ear,
        outer: (d, t) => (Math.abs(d.x) < 0.62 && t < 0.72 ? L.earInside : L.ear),
        detail: 1,
      },
    );
  }
  if (name !== 'sammy' && L.tufts !== undefined)
    for (const x of [-2.2, 0.4, 2.8])
      spike(k, [x, c + 10, 3.5], [x * 0.12 + 0.12, 0.9, 0.35], 5.2, 2.2, L.ear, 'head');
}

function eyes(k: Kit, L: CatLook, c: number): void {
  const ey = c + 1.6;
  for (const [s] of SIDES) {
    const at: V3 = [s * 5.1, ey, 9.5];
    const turn: V3 = [-0.05, s * 0.38, 0];
    if (L.mask !== undefined)
      k.ball([s * 5.4, ey + 0.2, 7.6], [6.6, 5.4, 4], {
        paint: L.mask,
        bone: 'head',
        turn: [0, s * 0.4, s * 0.22],
        gloss: shine(L.mask),
        line: 0,
      });
    // The white, the iris, a slit pupil and a glint, one in front of the other. They blink together.
    const cat = L.slyness > 0.3 ? 1.22 : 1;
    const q = new Vector3(Math.sin(turn[1]), 0.05, Math.cos(turn[1]));
    const layer = (r: V3, out: number, paint: number, dx = 0, dy = 0) =>
      k.ball([at[0] - s * 0.5 + dx + q.x * out, at[1] + dy + q.y * out, at[2] + q.z * out], r, {
        paint,
        bone: 'eyes',
        glow: 0.75,
        line: 0,
        turn,
        detail: 1.5,
      });
    k.ball(at, [4.2, 4.7, 3], { paint: 0xfffdf4, bone: 'eyes', glow: 0.55, line: 0, turn, detail: 1.6 });
    layer([3 * cat, 3.3 * cat, 1.6], 1.75, L.iris);
    layer([1.15, 2.6, 0.8], 2.75, 0x140f22);
    layer([0.8, 0.9, 0.4], 3.05, 0xffffff, 1, 1.5);
    // The upper lid: how sly they look.
    if (L.slyness > 0)
      k.ball([s * 5.1, ey + 0.35, 9.2], [4.75, 5, 4.7], {
        paint: L.mask ?? (typeof L.head === 'number' ? L.head : L.ear),
        bone: 'head',
        turn: [-0.05, s * 0.38, -s * 0.32],
        detail: 1.4,
        line: 0,
        sculpt: (d) => {
          d.y = Math.max(d.y, 1 - L.slyness * 1.7);
        },
      });
  }
}
/** Metal masks shine; cloth ones don't. */
function shine(mask: number): number {
  return (mask & 255) > 150 ? 0.9 : 0;
}

/** A tuft of fur: a soft cone. */
function spike(k: Kit, at: V3, dir: V3, len: number, r: number, paint: Paint, bone: string): void {
  const d = new Vector3(...dir).normalize();
  const p = (t: number): V3 => [at[0] + d.x * len * t, at[1] + d.y * len * t, at[2] + d.z * len * t];
  k.tube([p(-0.3), p(0.35), p(1)], [r, r * 0.8, 0.25], { paint, bone, detail: 0.8 });
}

/** The loot sack slung over a shoulder. Its bone grows as the bag fills. */
function sack(k: Kit, y: Up, gems = true): void {
  k.ball([-3, y(26.5), -11.5], [8.4, 9.2, 7.4], {
    paint: (d) => (Math.sin(d.x * 9 + d.y * 3) > 0.93 ? 0x8f6030 : SACK),
    bone: 'sack',
    detail: 1.3,
    sculpt: (d) => {
      if (d.y > 0) d.x *= 1 - d.y * 0.3;
      if (d.y > 0) d.z *= 1 - d.y * 0.3;
    },
  });
  k.ring([-3, y(34.6), -10.6], 4, 1.3, { paint: 0x8f6030, bone: 'sack', turn: [Math.PI / 2 - 0.2, 0, 0] });
  if (gems)
    for (const [x, h, z, r, c] of [
      [-5.1, 35.2, -11.5, 2.4, 0xff4d6d],
      [-0.7, 35.4, -12, 2.5, 0x4d8dff],
      [-2.9, 36, -9.6, 2.6, GOLD],
    ])
      k.ball([x, y(h), z], [r, r, r], { paint: c, bone: 'sack', gloss: 1, glow: 0.35, line: 0.6 });
}

/** A cape from the collar, in three bones that swing one after another. */
function cape(
  k: Kit,
  y: Up,
  o: { len: number; wide: number; outer: Paint; inner: number; edge: number; wrap: number; jag?: number },
): void {
  k.bone('cape0', 'chest', [0, y(35), -3]);
  k.bone('cape1', 'cape0', [0, y(35) - o.len * 0.36, -7]);
  k.bone('cape2', 'cape1', [0, y(35) - o.len * 0.7, -9]);
  k.sheet(
    22,
    12,
    (u, v) => {
      const a = (u * 2 - 1) * o.wrap * (1 - v * 0.28);
      const flare = 5.4 + v * o.wide;
      const fold = Math.sin(u * Math.PI * 7) * v * 1.3;
      const hem = v * v * (o.jag ?? 0) * Math.abs(Math.sin(u * Math.PI * 3.5));
      return new Vector3(
        Math.sin(a) * (flare * 1.25 + fold),
        y(35.6) - v * o.len + hem,
        -Math.cos(a) * (flare + fold) + 0.4 - v * 1.5,
      );
    },
    0.9,
    (u) => {
      const a = (u * 2 - 1) * o.wrap;
      return new Vector3(-Math.sin(a), 0, Math.cos(a));
    },
    {
      outer: (d, t, p) =>
        t > 0.93 || Math.abs(d.x) > 0.94 ? o.edge : typeof o.outer === 'number' ? o.outer : o.outer(d, t, p),
      inner: o.inner,
      bone: (_p, t) => {
        const s = Math.min(1.999, t * 2.4 - 0.2);
        const i = Math.max(0, Math.floor(s));
        return [`cape${i}`, `cape${i + 1}`, Math.max(0, s - i)];
      },
    },
  );
}

const DRESS: Record<CatName, (k: Kit, y: Up, W: number) => void> = {
  leo: (k, y) => {
    // The red bow tie from his calling card.
    for (const [s] of SIDES)
      k.ball([s * 3.3, y(35.4), 6.6], [3.2, 2.7, 1.6], {
        paint: 0xe8344a,
        bone: 'chest',
        turn: [0, s * 0.25, s * 0.12],
        sculpt: (d) => {
          d.y *= 0.45 + 0.6 * Math.max(0, d.x * s * 0.5 + 0.5);
        },
      });
    k.ball([0, y(35.4), 7.2], [1.3, 1.5, 1.2], { paint: 0xb81f38, bone: 'chest' });
    // A collar, the watch chain and a pocket square.
    for (const [s] of SIDES)
      k.ball([s * 2.8, y(36.6), 4.2], [2.6, 1.7, 1.4], {
        paint: 0xffffff,
        bone: 'chest',
        turn: [0.2, s * 0.5, -s * 0.5],
      });
    k.tube(
      [
        [-3.6, y(26.6), 6.2],
        [-1.4, y(24.8), 6.9],
        [1.6, y(25), 6.7],
      ],
      [0.45, 0.45, 0.45],
      { paint: GOLD, bone: 'chest', gloss: 1, detail: 0.8 },
    );
    k.ball([4.7, y(30.8), 5.7], [1.5, 1.1, 0.7], { paint: 0xffffff, bone: 'chest', turn: [0, 0.5, 0.3] });
    // Tailcoat.
    for (const [s] of SIDES)
      k.sheet(
        6,
        6,
        (u, v) =>
          new Vector3(
            s * (0.7 + u * 6.9 * (1 - v * 0.45)),
            y(23) - v * 13,
            -4.6 - v * 3.2 + u * u * 4.4 * (1 - v * 0.5),
          ),
        1,
        () => new Vector3(0, 0, 1),
        { outer: 0x424a96, inner: 0xb81f38, bone: 'hips' },
      );
    // Gold-rimmed goggles, with their chain.
    for (const [s] of SIDES)
      k.ring([s * 5.1, y(49.6), 10.7], 4.8, 0.85, {
        paint: GOLD,
        bone: 'head',
        gloss: 1,
        glow: 0.15,
        line: 0.35,
        turn: [-0.05, s * 0.38, 0],
      });
    k.ball([0, y(50.2), 12], [1.3, 0.6, 0.7], { paint: GOLD, bone: 'head', gloss: 1, line: 0 });
    k.tube(
      [
        [9.6, y(48.6), 8.6],
        [11.8, y(43), 6.8],
        [9.6, y(38.6), 5],
      ],
      [0.4, 0.4, 0.4],
      { paint: GOLD, bone: 'head', gloss: 1, detail: 0.8, line: 0.5 },
    );
    sack(k, y);
  },
  luna: (k, y) => {
    cape(k, y, {
      len: 27,
      wide: 9,
      outer: (d, t) => ((d.x * 5.3 + t * 7.1 + 40) % 1 < 0.13 && (t * 9 + 0.3) % 1.6 < 0.5 ? GOLD : 0x3b3a8c),
      inner: 0x6a3fa0,
      edge: GOLD,
      wrap: 2,
    });
    k.ring([0, y(35.6), 0.2], 4.8, 1.2, { paint: GOLD, bone: 'chest', gloss: 1, turn: [Math.PI / 2, 0, 0] });
    k.ball([0, y(31), 6.8], [1.9, 1.9, 0.9], { paint: 0x6ee04a, bone: 'chest', glow: 0.5, gloss: 0.6 });
    // A crescent moon on her forehead.
    k.tube(
      [
        [1.7, y(59), 8.2],
        [-0.9, y(57.2), 9.8],
        [1.7, y(55.2), 11],
      ],
      [0.2, 1, 0.2],
      { paint: 0xffe28a, bone: 'head', glow: 0.7, detail: 0.8 },
    );
    skirt(k, y, 0x2f2c62, GOLD);
  },
  mittens: (k, y) => {
    k.ring([0, y(20.5), 0], 7.4, 1.2, {
      paint: 0x6b3f22,
      bone: 'hips',
      turn: [Math.PI / 2, 0, 0],
      squash: 0.84,
    });
    k.ball([0, y(20.5), 6.8], [1.9, 1.6, 0.9], { paint: GOLD, bone: 'hips', gloss: 1 });
    // Her yarn, and a rubber chicken in the back pocket.
    k.ball([-13, y(17.5), 5.6], [4.6, 4.6, 4.6], {
      paint: (d) => (Math.sin(d.x * 11 + d.y * 13) > 0 ? 0xd62fb0 : 0xa81f8c),
      bone: 'foreR',
      detail: 1.6,
    });
    k.ball([6.4, y(21), -5], [2.2, 3.4, 2], { paint: 0xffd23f, bone: 'hips' });
    k.ball([6.8, y(25), -5.4], [1.7, 1.7, 1.7], { paint: 0xffd23f, bone: 'hips' });
    k.ball([6.8, y(26.8), -5.4], [0.6, 1.1, 1.4], { paint: 0xe8344a, bone: 'hips' });
    sack(k, y);
  },
  sammy: (k, y) => {
    // The hood, up, with his ears through it.
    k.sheet(
      16,
      12,
      (u, v) => {
        const a = (u * 2 - 1) * 2.15;
        const b = v * 2.35 + 0.02;
        const r = 14.4;
        return new Vector3(
          Math.sin(b) * Math.sin(a) * r * 1.04,
          y(48.4) + Math.cos(b) * r * 0.95,
          -Math.sin(b) * Math.cos(a) * r * 0.98 - 0.4,
        );
      },
      1.4,
      (u, v) => {
        const a = (u * 2 - 1) * 2.15;
        const b = v * 2.35 + 0.02;
        return new Vector3(-Math.sin(b) * Math.sin(a), -Math.cos(b), Math.sin(b) * Math.cos(a));
      },
      { outer: 0x3a4064, inner: 0x24273f, bone: 'head' },
    );
    k.ring([0, y(36), 0.4], 5.6, 2, { paint: 0x3a4064, bone: 'chest', turn: [Math.PI / 2 - 0.15, 0, 0] });
    for (const [s] of SIDES)
      k.tube(
        [
          [s * 2.2, y(35), 6.4],
          [s * 2.6, y(30), 7],
        ],
        [0.45, 0.6],
        { paint: 0xf0eef5, bone: 'chest', detail: 0.7 },
      );
    sack(k, y, false);
  },
  prof: (k, y, W) => {
    // Goggles pushed up on his forehead.
    for (const [s] of SIDES) {
      k.ring([s * 4.6, y(57.4), 8], 3.8, 1.2, {
        paint: 0xc98a3a,
        bone: 'head',
        gloss: 0.9,
        turn: [-0.75, s * 0.35, 0],
      });
      k.ball([s * 4.6, y(57.4), 8], [3.4, 3.4, 1.4], {
        paint: 0x4db8f0,
        bone: 'head',
        gloss: 1,
        glow: 0.35,
        turn: [-0.75, s * 0.35, 0],
      });
    }
    // The gadget pack: a boiler, a coil, two aerials and a dish.
    k.stack(
      [0, 0, -12],
      [
        [y(21), 6.4, 3.8],
        [y(22), 7.4, 4.8],
        [y(33), 7.4, 4.8],
        [y(35), 5.8, 3.6],
      ],
      { paint: (_d, _t, p) => (Math.abs(p.y - y(27)) < 1 ? GOLD : 0x7a4a28), bone: 'chest', gloss: 0.3 },
    );
    k.stack(
      [4.2, 0, -12.4],
      [
        [y(34), 2.4, 2.4],
        [y(42), 2.4, 2.4],
        [y(43), 1.4, 1.4],
      ],
      { paint: 0x58d8ff, bone: 'chest', glow: 0.6, gloss: 0.8 },
    );
    for (const [x, h] of [
      [-4.6, 62],
      [-1.6, 54],
    ]) {
      k.tube(
        [
          [x, y(34), -12.6],
          [x, y(h), -13.4],
        ],
        [0.6, 0.45],
        { paint: 0x3a3a4a, bone: 'chest', detail: 0.7 },
      );
      k.ball([x, y(h), -13.4], [1.5, 1.5, 1.5], { paint: 0xff3b30, bone: 'chest', glow: 0.8 });
    }
    k.ring([0, y(20.8), 0], 7.5 * W, 1.3, {
      paint: 0x5a3a20,
      bone: 'hips',
      turn: [Math.PI / 2, 0, 0],
      squash: 0.86,
    });
    for (const x of [-5.4, 5.4])
      k.ball([x, y(19.4), 7.4], [2.5, 2.6, 1.7], { paint: 0x8a5a30, bone: 'hips' });
  },
  nightclaw: (k, y) => {
    cape(k, y, { len: 37, wide: 11, outer: 0x2c3fc0, inner: 0x4a2a8c, edge: 0xc9d4ff, wrap: 1.95, jag: 5 });
    // The high collar.
    k.sheet(
      14,
      4,
      (u, v) => {
        const a = (u * 2 - 1) * 2.3;
        const r = 5.4 + v * 4.6;
        return new Vector3(Math.sin(a) * r * 1.1, y(34.6) + v * 7.5, -Math.cos(a) * r + 0.6);
      },
      0.9,
      (u) => {
        const a = (u * 2 - 1) * 2.3;
        return new Vector3(-Math.sin(a), 0, Math.cos(a));
      },
      { outer: (_d, t) => (t > 0.8 ? 0xc9d4ff : 0x2c3fc0), inner: 0x4a2a8c, bone: 'chest' },
    );
    k.ball([0, y(34.6), 6.2], [1.7, 1.7, 1], { paint: 0xe4ebff, bone: 'chest', gloss: 1, glow: 0.3 });
    // The silver claw.
    k.tube(
      [
        [-10.6, y(27), 0],
        [-12.6, y(20.4), 1.8],
      ],
      [4, 3.4],
      { paint: 0xc4cbe2, bone: 'foreR', gloss: 1 },
    );
    for (const x of [-1.9, 0, 1.9])
      k.tube(
        [
          [-13 + x, y(18), 4],
          [-13 + x * 1.4, y(15), 7],
          [-13 + x * 1.5, y(12), 7.4],
        ],
        [1.2, 0.8, 0.15],
        { paint: 0xeaf0ff, bone: 'foreR', gloss: 1, detail: 0.9 },
      );
  },
};

/** Luna's skirt. */
function skirt(k: Kit, y: Up, color: number, edge: number): void {
  k.stack(
    [0, 0, 0],
    [
      [y(9), 9.4, 8.6],
      [y(10), 9.6, 8.8],
      [y(15), 8.4, 7.2],
      [y(22), 7.2, 5.9],
      [y(23), 6, 5],
    ],
    { paint: (_d, _t, p) => (p.y < y(10.5) ? edge : color), bone: 'hips', detail: 1.4 },
  );
}
