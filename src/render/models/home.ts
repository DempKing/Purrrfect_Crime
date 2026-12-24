// The two you only meet in the opening: Leo as he is at home, asleep on his cushion, and the person who
// thinks they own him (seen from behind, or from the knees down).
import { Vector3 } from 'three';
import { handAt, type Frame, SIDES, skeleton, sleeves, trousers } from './anatomy';
import { leoHead } from './cats';
import { ease, Kit, type V3 } from './kit';
import { body, type Ring, trunk } from './tailor';

const BLACK = 0x2b2a38;
const WHITE = 0xf1ece4;

/** A cat curled round himself, chin on his paws, facing +z. */
export function buildNap(fine = 1): Kit {
  const k = new Kit(fine);
  k.bone('hips', null, [0, 0, 0]);
  k.bone('body', 'hips', [0, 0, -4]);
  k.bone('head', 'hips', [1.5, 5, 3]);
  k.bone('eyes', 'head', [0, 6.2, 0]);
  k.bone('lids', 'head', [0, 6.2, 5]);
  k.bone('tail0', 'hips', [9, 2.5, -5]);
  const black = { paint: BLACK, stuff: 'fur', fur: 1.1 } as const;
  // The back, round from the haunches to the shoulders.
  const round = (a: number, r: number, y: number): V3 => [Math.sin(a) * r, y, -5 + Math.cos(a) * r * 0.82];
  k.tube(
    [
      round(1.75, 8.6, 5.4),
      round(2.5, 8.8, 6.4),
      round(3.3, 8.6, 6.6),
      round(4.1, 8, 6.2),
      round(4.9, 6.4, 5.4),
      [-1.5, 4.8, 0.5],
    ],
    [6, 6.9, 7, 6.6, 5.6, 4.4],
    { ...black, bone: 'body', detail: 2.2 },
  );
  k.ball([0, 3.6, -5], [9, 4, 8], { ...black, bone: 'body', detail: 1.6 });
  // The haunch folded on this side, and its paw.
  k.ball([8.4, 5, -1.4], [4.6, 5, 5.6], { ...black, bone: 'body', detail: 1.8, turn: [0.2, 0.5, 0] });
  k.ball([6.6, 1.6, 4.2], [2, 1.5, 3.3], {
    ...black,
    paint: WHITE,
    fur: 0.5,
    bone: 'body',
    turn: [0, -0.7, 0],
  });
  // Front paws, under his chin.
  for (const x of [-3, 1.2]) {
    k.tube(
      [
        [x - 2.5, 3, -1],
        [x - 0.8, 2, 4.5],
        [x, 1.7, 8.4],
      ],
      [2.3, 1.7, 1.9],
      {
        paint: (_d, t) => (t > 0.62 ? WHITE : BLACK),
        stuff: 'fur',
        fur: 0.6,
        bone: 'body',
        detail: 1.8,
      },
    );
    for (const s of [-0.7, 0.7])
      k.tube(
        [
          [x + s, 2.2, 9.7],
          [x + s, 1.3, 10.35],
        ],
        [0.12, 0.08],
        { paint: 0x8a8290, bone: 'body', detail: 0.6 },
      );
  }
  // The tail, brought round to his nose.
  k.tube(
    [
      [9, 2.6, -7],
      [12.4, 2.2, 0],
      [9.6, 1.8, 7],
      [4.6, 1.7, 9.6],
    ],
    [1.7, 1.8, 1.8, 1],
    {
      paint: (_d, t) => (t > 0.84 ? WHITE : BLACK),
      stuff: 'fur',
      fur: 1.1,
      bone: (_p, t) => ['body', 'tail0', ease(0.1, 0.5, t)],
      detail: 1.8,
    },
  );
  // The ruff, then the head: the same one he has when he's dressed.
  k.ball([-0.4, 4.6, 0.6], [5, 4.4, 4.4], {
    ...black,
    paint: (d) => (d.z > 0.45 ? WHITE : BLACK),
    bone: 'body',
    detail: 1.6,
  });
  const f: Frame = {
    hips: 0,
    waist: 0,
    shoulder: 0,
    neck: -0.1,
    eyes: 7.5,
    hipX: 0,
    armX: 0,
    elbow: [0, 0, 0],
    wrist: [0, 0, 0],
  };
  leoHead(k, f);
  return k;
}

/** The owner, in a plum cardigan, pajama trousers and slippers, with their hair up. */
export function buildOwner(fine = 1): Kit {
  const k = new Kit(fine);
  const f: Frame = {
    hips: 32,
    waist: 36.5,
    shoulder: 50.5,
    neck: 53,
    eyes: 59.6,
    hipX: 3.2,
    armX: 6.9,
    elbow: [8.3, 39.6, -0.8],
    wrist: [8.8, 30, 1.4],
  };
  skeleton(k, f);
  const skin = 0xb98465;
  const wool = 0x6e3b5c;
  const rings: Ring[] = [
    [27.5, 4, 3.6, 0],
    [29.5, 6.3, 4.8, 0],
    [32, 6.6, 5, 0],
    [36.5, 6, 4.4, 0.1],
    [41, 6.4, 4.7, 0.3],
    [46, 7.1, 4.9, 0.3],
    [49.6, 6.9, 4.2, 0],
    [51.6, 4.6, 3.4, 0],
    [53.4, 2.5, 2.5, 0],
  ];
  const b = body(k, f, 1, rings);
  trunk(b, { paint: wool, seat: 0x3a4468 });
  const plaid = (_d: Vector3, _t: number, p: Vector3) =>
    Math.abs(Math.sin(p.y * 0.8)) > 0.93
      ? 0x8a94b4
      : Math.abs(Math.sin(p.x * 1.6 + p.z * 0.4)) > 0.95
        ? 0x5a3a50
        : 0x3a4468;
  trousers(k, f, { paint: plaid, thick: 1.12, shoe: 0x7a6a5c, gloss: 0, sole: 0x3a302a, foot: 0.86 });
  sleeves(k, f, { paint: wool, thick: 1.12, cuff: 0x5c304d });
  for (const [s, n] of SIDES)
    handAt(k, s, n, [s * f.wrist[0], f.wrist[1], f.wrist[2]], 0.86, { paint: skin, stuff: 'smooth' });
  k.tube(
    [
      [0, 51, -0.2],
      [0, 55, 0],
      [0, 57, 0.4],
    ],
    [2.3, 2.05, 2.3],
    { paint: skin, bone: 'chest', detail: 1.4 },
  );
  k.ring([0, 52.2, 0], 2.9, 0.75, {
    paint: 0x5c304d,
    stuff: 'cloth',
    bone: 'chest',
    turn: [Math.PI / 2, 0, 0],
  });
  // A head and face, though only the back of it is ever seen.
  k.ball([0, 59.6, 0.5], [3.55, 4.7, 4.1], { paint: skin, bone: 'head', detail: 2 });
  for (const [s] of SIDES) k.ball([s * 3.6, 59.2, 0.1], [0.5, 1.15, 0.75], { paint: skin, bone: 'head' });
  const hair = { paint: 0x3a2418, stuff: 'fur', bone: 'head' } as const;
  k.ball([0, 60.4, -0.35], [3.95, 4.75, 4.25], {
    ...hair,
    fur: 0.35,
    detail: 2.6,
    sculpt: (d) => {
      // Off the face, and up from the neck.
      if (d.z > 0.45) d.z = 0.45;
      if (d.y < -0.62) d.y = -0.62;
    },
  });
  k.ball([0, 64.6, -2.4], [2.2, 1.9, 2.1], { ...hair, fur: 0.5, detail: 2.2 });
  k.ring([0, 63.5, -1.9], 1.6, 0.3, { paint: 0xb08a3a, bone: 'head', turn: [Math.PI / 2 - 0.5, 0, 0] });
  return k;
}
