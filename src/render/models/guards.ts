// The guards in 3D. Each type has its own outline, so you can tell them apart across the room: the night
// watchman and his flat cap, the sleepy one in a nightcap, the captain in a long coat and white cap, the
// sniffer dog, and the brass robot.
import { Vector3 } from 'three';
import { ease, Kit, type Paint, type V3 } from './kit';

export type GuardName = 'watch' | 'sleepy' | 'captain' | 'sniffer' | 'robo';

const GOLD = 0xf4bf45;
const TAN = 0xd98a4a;
const JOWL = 0xffeedd;
const SIDES: [number, string][] = [
  [1, 'L'],
  [-1, 'R'],
];

export function buildGuard(name: GuardName): Kit {
  if (name === 'sniffer') return dog();
  if (name === 'robo') return robo();
  return bulldog(name);
}

/** Bones every two-legged guard has, `y` being the height of the hips, shoulders, neck and eyes. */
function skeleton(k: Kit, y: { hips: number; arms: number; neck: number; eyes: number }, wide: number): void {
  k.bone('hips', null, [0, y.hips, 0]);
  k.bone('chest', 'hips', [0, y.hips + 6, 0]);
  k.bone('head', 'chest', [0, y.neck, 1]);
  k.bone('eyes', 'head', [0, y.eyes, 0]);
  for (const [s, n] of SIDES) {
    k.bone(`arm${n}`, 'chest', [s * wide, y.arms, 0]);
    k.bone(`fore${n}`, `arm${n}`, [s * (wide + 3.4), y.arms - 7, 0]);
    k.bone(`hand${n}`, `fore${n}`, [s * (wide + 4.8), y.arms - 14.6, 3]);
    k.bone(`leg${n}`, 'hips', [s * 5.2, y.hips - 1, 0]);
    k.bone(`shin${n}`, `leg${n}`, [s * 5.4, y.hips * 0.52, 0.6]);
    k.bone(`foot${n}`, `shin${n}`, [s * 5.6, 3, 0]);
  }
}

function bulldog(name: 'watch' | 'sleepy' | 'captain'): Kit {
  const k = new Kit();
  const captain = name === 'captain';
  const sleepy = name === 'sleepy';
  const up = captain ? 5 : 0;
  const hips = 13.5 + up * 0.6;
  const cloth = captain ? 0x7a2440 : sleepy ? 0x6f8fc4 : 0x2f55b0;
  const trim = captain ? 0x5a1830 : sleepy ? 0x56749f : 0x24428c;
  const trousers = captain ? 0x33233f : sleepy ? 0x5a7ab0 : 0x26407f;
  const Y = { hips, arms: 31.5 + up, neck: 34.5 + up, eyes: 46.5 + up };
  skeleton(k, Y, 10.4);

  // Short thick legs in big boots (or slippers).
  for (const [s, n] of SIDES) {
    k.tube(
      [
        [s * 4.8, hips + 1, 0],
        [s * 5.4, hips * 0.52, 0.6],
        [s * 5.6, 3.4, 0],
      ],
      [5.6, 4.8, 5],
      { paint: trousers, bone: (_p, t) => [`leg${n}`, `shin${n}`, ease(0.38, 0.62, t)] },
    );
    k.ball([s * 5.8, 2.6, 2.4], [4.4, 3, 6], {
      paint: sleepy ? 0xe87a9a : 0x23222e,
      bone: `foot${n}`,
      gloss: sleepy ? 0 : 0.7,
      sculpt: (d) => {
        if (d.y < -0.4) d.y = -0.4 - (d.y + 0.4) * -0.35;
      },
    });
    if (sleepy) k.ball([s * 5.8, 5, 6.4], [1.8, 1.6, 1.6], { paint: 0xffffff, bone: `foot${n}` });
  }

  // A barrel of a body.
  const shirt: Paint = (_d, _t, p) => {
    if (sleepy && Math.sin(p.x * 1.25) > 0.72) return 0xa9c0e6; // striped pajamas under the badge
    return cloth;
  };
  k.stack(
    [0, 0, 0],
    [
      [hips - 4, 4.4, 4],
      [hips - 2.6, 8.6, 7.4],
      [hips, 10.4, 9],
      [hips + 4, 11.2, 9.9, 0.6],
      [hips + 8, 11.6, 10, 0.7],
      [hips + 12, 11.6, 9.2, 0.5],
      [30 + up, 11.2, 8.2, 0.3],
      [33 + up, 9, 6.8, 0.2],
      [35 + up, 6.4, 5.6, 0.2],
      [37 + up, 5.4, 5, 0.2],
    ],
    { paint: shirt, bone: (p) => ['hips', 'chest', ease(hips + 1, hips + 9, p.y)], detail: 1.5 },
  );
  if (!sleepy) {
    // Belt, buckle, badge.
    k.ring([0, hips + 1.5, 0.3], 10.6, 1.3, {
      paint: 0x1b1a26,
      bone: 'hips',
      turn: [Math.PI / 2, 0, 0],
      squash: 0.9,
      gloss: 0.4,
    });
    k.ball([0, hips + 1.5, 9.9], [2.2, 1.8, 1], { paint: GOLD, bone: 'hips', gloss: 1 });
  }
  if (captain)
    for (const [s] of SIDES)
      for (const h of [23, 26.4, 29.8])
        k.ball([s * 2.8, h + up, 10.4 - (h - 23) * 0.14], [1.2, 1.2, 0.8], {
          paint: GOLD,
          bone: 'chest',
          gloss: 1,
          line: 0.6,
        });
  else if (!sleepy)
    // A tie that never quite reaches his belt.
    k.tube(
      [
        [0, 33 + up, 7.6],
        [0, 29 + up, 9.6],
        [0, 23.4 + up, 11],
      ],
      [1.1, 1.5, 2.1],
      { paint: 0x15172e, bone: 'chest', line: 0.5 },
    );
  k.ball([5.4, 28 + up, 8.2], [2.1, 2.5, 0.9], { paint: GOLD, bone: 'chest', gloss: 1, glow: 0.2 });

  for (const [s, n] of SIDES) {
    k.tube(
      [
        [s * 9.2, Y.arms, 0],
        [s * 13.8, Y.arms - 7, 0],
        [s * 15, Y.arms - 13.4, 2.4],
      ],
      [4.7, 4.2, 3.7],
      {
        paint: (_d, t) => (t < (captain ? 0.82 : 0.5) ? cloth : captain ? GOLD : TAN),
        bone: (_p, t) => [`arm${n}`, `fore${n}`, ease(0.36, 0.64, t)],
        detail: 1.3,
      },
    );
    k.ball([s * 15.4, Y.arms - 15.4, 3.2], [3.8, 4, 4], {
      paint: captain ? 0xffffff : TAN,
      bone: `hand${n}`,
    });
    if (captain) {
      // Fringed gold epaulettes.
      k.stack(
        [s * 11, Y.arms, 0],
        [
          [-0.6, 5.4, 5],
          [1.8, 5.2, 4.8],
          [3.4, 3.6, 3.4],
        ],
        { paint: GOLD, bone: 'chest', gloss: 0.8, turn: [0, 0, -s * 0.3] },
      );
    }
  }
  if (!sleepy) torch(k, Y.arms);
  if (captain) {
    // The long coat, open at the front.
    k.sheet(
      22,
      8,
      (u, v) => {
        const a = (u * 2 - 1) * 2.75;
        const r = 10.6 + v * 3.4;
        return new Vector3(Math.sin(a) * r, hips + 2 - v * 13.5, -Math.cos(a) * r * 0.9 + 0.2);
      },
      1.2,
      (u) => {
        const a = (u * 2 - 1) * 2.75;
        return new Vector3(-Math.sin(a), 0, Math.cos(a));
      },
      {
        outer: (d, t) => (t > 0.9 || Math.abs(d.x) > 0.92 ? GOLD : cloth),
        inner: trim,
        bone: 'hips',
      },
    );
  }
  bulldogHead(k, name, 45 + up);
  // A stub of a tail.
  k.bone('tail0', 'hips', [0, hips + 2, -8]);
  k.ball([0, hips + 2.6, -9.6], [2.2, 2.4, 2.4], { paint: captain ? cloth : TAN, bone: 'tail0' });
  k.reshape({ hips, legs: captain ? 1.45 : 1.55, arms: 1.12, head: 0.8, neck: 'head' });
  return k;
}

/** The torch in his right hand, lit. */
function torch(k: Kit, arms: number): void {
  const y = arms - 14.8;
  k.tube(
    [
      [-15.8, y, 2],
      [-15.8, y, 10.5],
    ],
    [1.7, 1.7],
    { paint: 0x2b2b3a, bone: 'handR', gloss: 0.6 },
  );
  k.tube(
    [
      [-15.8, y, 9.5],
      [-15.8, y, 13],
    ],
    [2, 3.2],
    { paint: 0x43435a, bone: 'handR', gloss: 0.6, round: false },
  );
  k.ball([-15.8, y, 13], [2.9, 2.9, 1.2], { paint: 0xfff3b0, bone: 'handR', glow: 1 });
}

function bulldogHead(k: Kit, name: 'watch' | 'sleepy' | 'captain', c: number): void {
  const fur = name === 'captain' ? 0xa9a5b0 : name === 'sleepy' ? 0xe8b27a : TAN;
  k.ball([0, c, 0.6], [13, 11, 11], {
    paint: (d) => (d.z > 0 && Math.abs(d.x) < 0.17 && d.y > -0.3 ? JOWL : fur),
    bone: 'head',
    detail: 1.7,
    sculpt: (d) => {
      const low = Math.exp(-((d.y + 0.4) ** 2) * 5);
      d.x *= 1 + low * 0.16;
      if (d.y > 0) d.y *= 0.85;
    },
  });
  // Jowls, underbite, nose.
  for (const [s] of SIDES) {
    k.ball([s * 4.6, c - 5.2, 10], [5.6, 5, 4.4], {
      paint: JOWL,
      bone: 'head',
      turn: [0, s * 0.25, s * 0.25],
    });
    k.ball([s * 3.4, c - 6, 13.9], [0.9, 1.7, 0.7], { paint: 0xffffff, bone: 'head', turn: [-0.2, 0, 0] });
  }
  k.ball([0, c - 8.6, 9.6], [6, 3, 4], { paint: 0xf6d9bf, bone: 'head' });
  k.ball([0, c - 1.4, 13.4], [3, 2.1, 1.7], { paint: 0x2a2430, bone: 'head', gloss: 0.9 });
  // Small glowering eyes under a heavy brow.
  for (const [s] of SIDES) {
    k.ball([s * 5, c + 2, 10.4], [3.5, 3.6, 2.2], {
      paint: (d) => ((d.x + s * 0.2) ** 2 + (d.y + 0.05) ** 2 < 0.2 && d.z > 0 ? 0x1d1624 : 0xfffaf0),
      bone: 'eyes',
      detail: 2.6,
      glow: 0.4,
      turn: [0, s * 0.35, 0],
    });
    if (name === 'sleepy')
      // Half shut, with bags under them.
      k.ball([s * 5, c + 2.6, 10.3], [3.5, 3.5, 2.4], {
        paint: 0xd29a62,
        bone: 'head',
        turn: [0, s * 0.35, 0],
        sculpt: (d) => {
          d.y = Math.max(d.y, 0);
        },
      });
    k.ball([s * 5, c + 5.4, 10.4], [3.9, 1.5, 1.9], {
      paint: name === 'captain' ? 0xffffff : name === 'sleepy' ? 0xb9834e : 0x9a5a2a,
      bone: 'head',
      turn: [0, s * 0.35, name === 'sleepy' ? -s * 0.28 : s * 0.34],
    });
    // Folded ears.
    k.bone(`ear${s > 0 ? 'L' : 'R'}`, 'head', [s * 10.4, c + 6, -1]);
    k.ball([s * 13, c + 3.6, 0], [3, 5.4, 4], {
      paint: name === 'captain' ? 0x7f7b8a : name === 'sleepy' ? 0xc48a52 : 0xa8602c,
      bone: `ear${s > 0 ? 'L' : 'R'}`,
      turn: [0.1, 0, s * 0.5],
    });
  }
  if (name === 'captain')
    // A magnificent mustache.
    for (const [s] of SIDES)
      k.tube(
        [
          [0, c - 3.4, 14.4],
          [s * 5, c - 4.6, 14.2],
          [s * 9.4, c - 2.6, 11],
        ],
        [1.6, 2.1, 0.3],
        { paint: 0xffffff, bone: 'head' },
      );
  if (name === 'sleepy') return nightcap(k, c);
  cap(k, c + 2, name === 'captain');
}

/** A policeman's flat cap; the captain's is white-topped with gold braid. */
function cap(k: Kit, c: number, captain: boolean): void {
  const top = captain ? 0xf4f1fa : 0x2f55b0;
  const band = captain ? 0x7a2440 : 0x1b2d63;
  k.stack(
    [0, 0, 0],
    [
      [c + 6.4, 11.6, 10.8, 0.4],
      [c + 7, 12, 11.2, 0.4],
      [c + 10, 11.8, 11, 0.2],
      [c + 11, 14.4, 13.6, 0],
      [c + 13.4, 15, 14.2, -0.4],
      [c + 15.4, 13.4, 12.6, -0.6],
      [c + 16.4, 8, 7.6, -0.6],
    ],
    {
      paint: (_d, _t, p) => (p.y < c + 10.2 ? band : top),
      bone: 'head',
      detail: 1.5,
      turn: [0, 0, 0],
    },
  );
  // Peak.
  k.ball([0, c + 6.8, 10.2], [9, 1.2, 4], {
    paint: 0x15141f,
    bone: 'head',
    gloss: 0.9,
    turn: [0.05, 0, 0],
  });
  k.ring([0, c + 7.6, 0.4], 11.9, 0.6, {
    paint: GOLD,
    bone: 'head',
    gloss: 1,
    turn: [Math.PI / 2, 0, 0],
    squash: 0.94,
  });
  // Badge: a shield, or the captain's star.
  k.ball([0, c + 11.6, 13.4], captain ? [3.6, 3.6, 1.3] : [2.6, 3, 1.2], {
    paint: GOLD,
    bone: 'head',
    gloss: 1,
    glow: 0.3,
    detail: captain ? 3 : 1,
    turn: [-0.15, 0, 0],
    sculpt: captain
      ? (d) => {
          const a = Math.atan2(d.x, d.y);
          const k5 = 0.62 + 0.38 * Math.abs(Math.cos(a * 2.5)) ** 1.5;
          d.x *= k5;
          d.y *= k5;
        }
      : undefined,
  });
}

/** A striped nightcap, flopped over with a bobble. */
function nightcap(k: Kit, c: number): void {
  k.ring([0, c + 6.6, 0], 11.4, 2.1, {
    paint: 0xffffff,
    bone: 'head',
    turn: [Math.PI / 2 - 0.08, 0, 0],
    squash: 0.92,
  });
  k.tube(
    [
      [0, c + 5.4, 0],
      [0.5, c + 11.5, -0.6],
      [5, c + 16.4, -3],
      [11.6, c + 13.6, -5],
      [14.4, c + 7.6, -5.6],
    ],
    [11, 9.6, 6.6, 3.6, 1.8],
    { paint: (_d, t) => (Math.sin(t * 26) > 0 ? 0xf2f5ff : 0xe05a6e), bone: 'head', detail: 1.3 },
  );
  k.ball([14.8, c + 5.4, -5.6], [3.1, 3.1, 3.1], { paint: 0xffffff, bone: 'head' });
}

function dog(): Kit {
  const k = new Kit();
  k.bone('hips', null, [0, 18, 0]);
  k.bone('head', 'hips', [0, 23, 10]);
  k.bone('eyes', 'head', [0, 31, 16]);
  k.bone('tail0', 'hips', [0, 23, -14]);
  const legs: [string, number, number][] = [
    ['FL', 5.4, 8],
    ['FR', -5.4, 8],
    ['BL', 5, -10.5],
    ['BR', -5, -10.5],
  ];
  for (const [n, x, z] of legs) {
    k.bone(`leg${n}`, 'hips', [x, 15.5, z]);
    k.bone(`shin${n}`, `leg${n}`, [x * 1.06, 7.6, z + (n[0] === 'B' ? -1 : 0.6)]);
    k.tube(
      [
        [x * 0.9, 16.5, z],
        [x * 1.06, 7.6, z + (n[0] === 'B' ? -1.4 : 0.4)],
        [x * 1.08, 2.4, z],
      ],
      [5, 3.1, 2.7],
      {
        paint: (_d, t) => (t > 0.66 ? JOWL : TAN),
        bone: (_p, t) => [`leg${n}`, `shin${n}`, ease(0.4, 0.62, t)],
      },
    );
    k.bone(`paw${n}`, `shin${n}`, [x * 1.08, 2.4, z]);
    k.ball([x * 1.08, 1.9, z + 1.6], [3.1, 2.1, 4], { paint: JOWL, bone: `paw${n}` });
  }
  k.tube(
    [
      [0, 18.5, -13],
      [0, 18.8, -5],
      [0, 19, 4],
      [0, 21, 11],
    ],
    [6.6, 7, 8.6, 6.6],
    { paint: (d) => (d.z > 0.75 ? JOWL : TAN), bone: 'hips', detail: 1.4 },
  );
  // The working vest and its badge.
  k.tube(
    [
      [0, 18.9, -4],
      [0, 19.2, 5],
    ],
    [8, 9.4],
    {
      paint: (_d, t) => (t < 0.08 || t > 0.92 ? 0xffd23f : 0x2f55b0),
      bone: 'hips',
      round: false,
      detail: 1.4,
    },
  );
  for (const [s] of SIDES)
    k.ball([s * 8.3, 20, 0.6], [0.9, 2.6, 2.6], { paint: GOLD, bone: 'hips', gloss: 1, glow: 0.2 });
  // Spiked collar.
  const at = new Vector3(0, 23.4, 11.4);
  k.ring([at.x, at.y, at.z], 7.4, 1.6, { paint: 0x23222e, bone: 'hips', turn: [-0.75, 0, 0] });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const d = new Vector3(Math.cos(a), Math.sin(a), 0).applyAxisAngle(new Vector3(1, 0, 0), -0.75);
    const p = (r: number): V3 => [at.x + d.x * r, at.y + d.y * r, at.z + d.z * r];
    k.tube([p(8), p(11)], [1.1, 0.2], { paint: 0xe6e9f5, bone: 'hips', gloss: 1, detail: 0.7 });
  }
  // Head.
  const c: V3 = [0, 30, 16];
  k.ball(c, [9.6, 8.6, 8.4], {
    paint: (d) => (d.z > 0 && Math.abs(d.x) < 0.18 ? JOWL : TAN),
    bone: 'head',
    detail: 1.6,
  });
  for (const [s, n] of SIDES) {
    k.ball([s * 3.5, 26.4, 23], [4.3, 4, 4], { paint: JOWL, bone: 'head' });
    k.ball([s * 4, 32, 23.4], [2.3, 2.5, 1.5], {
      paint: (d) => ((d.x + s * 0.2) ** 2 + d.y ** 2 < 0.26 && d.z > 0 ? 0x1d1624 : 0xfffaf0),
      bone: 'eyes',
      detail: 2.6,
      glow: 0.4,
      turn: [0, s * 0.35, 0],
    });
    k.ball([s * 4, 34.6, 23], [3, 1.1, 1.5], { paint: 0x9a5a2a, bone: 'head', turn: [0, s * 0.35, s * 0.3] });
    k.bone(`ear${n}`, 'head', [s * 6.4, 36, 14]);
    k.tube(
      [
        [s * 6, 35, 14.5],
        [s * 8.4, 40.5, 13.6],
        [s * 9.6, 45, 14.4],
      ],
      [3.4, 2.6, 0.4],
      { paint: 0xa8602c, bone: `ear${n}`, flat: 0.8 },
    );
  }
  k.ball([0, 23.6, 22], [4.4, 2.4, 3.6], { paint: 0xf6d9bf, bone: 'head' });
  k.ball([0, 29, 26.6], [2.7, 2, 1.7], { paint: 0x2a2430, bone: 'head', gloss: 0.9 });
  k.tube(
    [
      [0, 23, -13.5],
      [0, 27, -17],
      [0, 31, -17.5],
    ],
    [2.6, 2.3, 1.2],
    { paint: TAN, bone: 'tail0' },
  );
  k.reshape({ hips: 15.5, legs: 1.3, head: 0.84, neck: 'head' });
  return k;
}

function robo(): Kit {
  const k = new Kit();
  const brass = 0xd99a3a;
  const dark = 0x4a3524;
  const hips = 17;
  skeleton(k, { hips, arms: 38, neck: 43, eyes: 50 }, 13);
  const metal = { gloss: 1 };
  for (const [s, n] of SIDES) {
    k.tube(
      [
        [s * 5, hips, 0],
        [s * 5.4, hips * 0.52, 0.6],
      ],
      [2.4, 2.4],
      { paint: dark, bone: `leg${n}`, ...metal },
    );
    k.ball([s * 5.4, hips * 0.56, 1], [3.6, 3.6, 3.6], { paint: brass, bone: `shin${n}`, ...metal });
    k.tube(
      [
        [s * 5.4, hips * 0.5, 0.6],
        [s * 5.6, 3, 0],
      ],
      [3, 4.4],
      { paint: 0xb87a2a, bone: `shin${n}`, ...metal },
    );
    k.ball([s * 5.8, 2.4, 2.4], [4.6, 2.9, 6.2], {
      paint: brass,
      bone: `foot${n}`,
      ...metal,
      sculpt: (d) => {
        if (d.y < -0.4) d.y = -0.4;
      },
    });
    // Shoulder plates, jointed arms.
    k.ball([s * 14, 38, 0], [6, 5.8, 6], { paint: brass, bone: `arm${n}`, ...metal });
    k.tube(
      [
        [s * 14.6, 36, 0],
        [s * 16.4, 31, 0],
      ],
      [2.4, 2.4],
      { paint: dark, bone: `arm${n}`, ...metal },
    );
    k.tube(
      [
        [s * 16.4, 31, 0],
        [s * 17.6, 24.6, 2.4],
      ],
      [3, 4.2],
      { paint: 0xb87a2a, bone: `fore${n}`, ...metal },
    );
    k.ball([s * 17.8, 22, 3.2], [3.7, 3.7, 3.8], { paint: dark, bone: `hand${n}`, ...metal });
  }
  // The boiler: a sphere with a riveted band and a glowing gauge.
  k.ball([0, 30, 0], [14, 14.4, 13], {
    paint: (d) =>
      Math.abs(d.y + 0.05) < 0.1 ? (Math.sin(Math.atan2(d.x, d.z) * 16) > 0.5 ? 0xffe2a0 : 0x7a4a1e) : brass,
    bone: 'chest',
    detail: 1.8,
    ...metal,
  });
  k.ball([0, 18.6, 0], [7.6, 3.6, 7], { paint: dark, bone: 'hips', ...metal });
  k.ring([0, 34, 11.6], 4.1, 1, { paint: 0xffe2a0, bone: 'chest', ...metal, turn: [-0.3, 0, 0] });
  k.ball([0, 34, 11.4], [3.8, 3.8, 1.6], {
    paint: (d) => (Math.abs(d.x - d.y * 0.5) < 0.12 && d.y > -0.1 ? 0x8a1f1f : 0xffb347),
    bone: 'chest',
    glow: 0.7,
    detail: 1.6,
    turn: [-0.3, 0, 0],
  });
  k.ring([0, 42.6, 0], 7, 2.2, { paint: 0x8a2438, bone: 'chest', turn: [Math.PI / 2, 0, 0] });
  // A domed head with one red eye.
  k.stack(
    [0, 0, 0],
    [
      [43, 7, 7],
      [44, 8.8, 8.8],
      [50, 9.2, 9.2],
      [54, 8, 8],
      [56.6, 5, 5],
    ],
    { paint: brass, bone: 'head', detail: 1.4, ...metal },
  );
  k.ring([0, 50, 8.6], 4.7, 1.4, { paint: dark, bone: 'head', ...metal });
  k.ball([0, 50, 8.4], [4.3, 4.3, 2.8], {
    paint: 0xff2f25,
    bone: 'eyes',
    glow: 1,
    line: 0,
  });
  k.ball([0, 50.3, 10.6], [1.9, 1.9, 1], { paint: 0xffd9b8, bone: 'eyes', glow: 1, line: 0 });
  // Top hat with a red band.
  k.ring([0, 56, 0], 9, 1.6, { paint: 0x2b2838, bone: 'head', turn: [Math.PI / 2, 0, 0] });
  k.stack(
    [0, 0, 0],
    [
      [55.4, 9, 9],
      [56.4, 7.2, 7.2],
      [59.4, 7, 7],
      [60, 7.1, 7.1],
      [67, 8, 8],
      [68, 7.4, 7.4],
    ],
    { paint: (_d, _t, p) => (p.y > 56 && p.y < 59.7 ? 0xc02a3c : 0x2b2838), bone: 'head', gloss: 0.4 },
  );
  k.ball([0, 58.4, 7.2], [1.9, 1.9, 0.8], { paint: GOLD, bone: 'head', ...metal });
  k.reshape({ hips, legs: 1.35, arms: 1.1, head: 0.88, neck: 'head' });
  return k;
}
