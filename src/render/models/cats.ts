// The cats in 3D: Leo, the four rivals and NightClaw. One cat's anatomy, with different coats, builds,
// clothes and gear.
import { Vector3 } from 'three';
import {
  both,
  cape,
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
  whiskers,
} from './anatomy';
import { ease, Kit, type Paint, type V3 } from './kit';
import { belt, body, type Body, buttons, collar, jacket, type Ring, trunk } from './tailor';

export type CatName = 'leo' | 'luna' | 'mittens' | 'sammy' | 'prof' | 'nightclaw' | 'narrator' | 'fence';

interface CatLook {
  tall?: number; // against Leo's height
  wide?: number; // the body
  cheeks?: number; // how full the face is
  furry?: number; // how long the coat is
  coat: Paint; // the head's fur, by direction from the middle of it
  body: number; // the fur elsewhere
  hand: number;
  ear: number;
  nose: number;
  iris: number;
  lid: number;
  narrow: number; // 0..1: how far the eyes are closed
  tail: Paint;
  tailSize?: number;
  whiskers?: number;
  ears?: number; // against a cat's
}

const BRASS = 0xb98a3c;
const STEEL = 0x9aa3b4;
const FLESH = 0xa87472;

/** Tabby bars across the brow and down the cheeks. */
function tabby(d: Vector3, light: number, dark: number, muzzle: number): number {
  if (d.z > 0.35 && d.y < -0.2 && Math.abs(d.x) < 0.52) return muzzle;
  if (d.y < -0.62) return muzzle;
  // The M on the forehead, then stripes sweeping back.
  const brow = d.y > 0.32 && Math.abs(Math.sin(Math.abs(d.x) * 11 + 0.4)) > 0.72;
  const side = Math.abs(d.x) > 0.45 && Math.sin(d.y * 13 + d.z * 6) > 0.35;
  return brow || side ? dark : light;
}
const bars = (light: number, dark: number, tip?: number) => (_d: Vector3, t: number) =>
  tip !== undefined && t > 0.86 ? tip : Math.sin(t * 34) > 0.25 ? dark : light;

const LOOKS: Record<CatName, CatLook> = {
  leo: {
    coat: (d) => {
      // A tuxedo cat: black, with a white blaze widening into a white muzzle and throat.
      const blaze = d.z > 0.2 && d.y < 0.62 && Math.abs(d.x) < 0.035 + Math.max(0, 0.12 - d.y) * 0.85;
      return blaze || (d.z > -0.2 && d.y < -0.42 - Math.abs(d.x) * 0.1) ? 0xf1ece4 : 0x2b2a38;
    },
    body: 0x2b2a38,
    hand: 0xf1ece4,
    ear: 0x2b2a38,
    nose: 0xb87578,
    iris: 0xd59a1e,
    lid: 0x2b2a37,
    narrow: 0.12,
    tail: (_d, t) => (t > 0.86 ? 0xf1ece4 : 0x2b2a38),
  },
  luna: {
    cheeks: 0.7,
    furry: 0.6,
    coat: 0x24222f,
    body: 0x24222f,
    hand: 0x24222f,
    ear: 0x24222f,
    nose: 0x2c2733,
    iris: 0x7fae3a,
    lid: 0x1b1a24,
    narrow: 0.36,
    tail: 0x24222f,
    tailSize: 0.8,
  },
  mittens: {
    cheeks: 1.15,
    coat: (d) => tabby(d, 0xc9772f, 0x7d3f1a, 0xeadcc6),
    body: 0xc9772f,
    hand: 0xeadcc6,
    ear: 0xb0662a,
    nose: 0xb06a62,
    iris: 0x8f9a3c,
    lid: 0xa05c28,
    narrow: 0.18,
    tail: bars(0xc9772f, 0x7d3f1a),
    tailSize: 1.15,
  },
  sammy: {
    cheeks: 0.35,
    furry: 0.8,
    coat: (d) => tabby(d, 0x8b8a90, 0x45454d, 0xc9c6c6),
    body: 0x8b8a90,
    hand: 0x77767d,
    ear: 0x6a6970,
    nose: 0x9a6260,
    iris: 0xb9982f,
    lid: 0x66656d,
    narrow: 0.38,
    tail: bars(0x8b8a90, 0x45454d, 0x33333a),
  },
  prof: {
    wide: 1.2,
    cheeks: 1.35,
    furry: 1.35,
    coat: (d) => {
      // A calico: white face, ginger over one eye, dark over the other.
      if (d.z > 0.1 && (d.y < -0.1 || Math.abs(d.x) < 0.12)) return 0xeee6d8;
      return d.x > 0 ? 0xb8733a : d.y > -0.1 ? 0x3d3432 : 0xeee6d8;
    },
    body: 0xeee6d8,
    hand: 0xeee6d8,
    ear: 0x8a5a34,
    nose: 0xb5787a,
    iris: 0x5b8f9e,
    lid: 0x4a3a34,
    narrow: 0.12,
    tail: (_d, t) => (t < 0.4 ? 0xb8733a : t < 0.72 ? 0x3d3432 : 0xeee6d8),
    tailSize: 1.35,
  },
  nightclaw: {
    tall: 1.14,
    cheeks: 0.85,
    furry: 1.15,
    coat: (d) =>
      d.z > 0.3 && d.y < -0.32 ? 0x8d8d9c : d.y > 0.4 && d.z > 0 && Math.abs(d.x) < 0.2 ? 0x6b6b7a : 0x353543,
    body: 0x353543,
    hand: 0x353543,
    ear: 0x2b2b38,
    nose: 0x1f1d26,
    iris: 0x9a6ad0,
    lid: 0x1b1a24,
    narrow: 0.42,
    tail: (_d, t) => (t > 0.8 ? 0x8d8d9c : 0x353543),
    tailSize: 1.25,
  },
  narrator: {
    // A blue-gray tom who has seen a good deal of this city.
    wide: 1.12,
    cheeks: 1.3,
    furry: 1.1,
    coat: (d) => (d.z > 0.35 && d.y < -0.34 ? 0x9a9eaa : 0x6a7080),
    body: 0x6a7080,
    hand: 0x6a7080,
    ear: 0x5c6272,
    nose: 0x4a4652,
    iris: 0xc48a2a,
    lid: 0x545a69,
    narrow: 0.34,
    tail: 0x6a7080,
    tailSize: 1.1,
  },
  fence: {
    // Slick Whiskers, a raccoon.
    wide: 1.16,
    cheeks: 1.5,
    furry: 1.3,
    ears: 0.68,
    coat: (d) => {
      if (d.z > 0.2 && d.y < -0.24 && Math.abs(d.x) < 0.45) return 0xe6e0d4;
      if (
        d.z > -0.1 &&
        d.y > -0.34 + Math.abs(d.x) * 0.1 &&
        d.y < 0.24 - Math.abs(d.x) * 0.25 &&
        Math.abs(d.x) > 0.1
      )
        return 0x23202a;
      if (d.z > 0 && d.y >= 0.2 && d.y < 0.42) return 0xd8d2c8;
      if (d.y < -0.2 && Math.abs(d.x) > 0.45) return 0xcfc9bf;
      return 0x77727c;
    },
    body: 0x77727c,
    hand: 0x2c2832,
    ear: 0x4a4652,
    nose: 0x1a171e,
    iris: 0x8a6a3a,
    lid: 0x1c1a22,
    narrow: 0.3,
    tail: bars(0x9a948f, 0x2c2832, 0x2c2832),
    tailSize: 1.7,
  },
};

/** Builds one of the cats. `fine` is how smooth to make it. */
export function buildCat(name: CatName, fine = 1): Kit {
  const k = new Kit(fine);
  const L = LOOKS[name];
  const T = L.tall ?? 1;
  const W = L.wide ?? 1;
  const f: Frame = {
    hips: 31 * T,
    waist: 36 * T,
    shoulder: 49.6 * T,
    neck: 52.6 * T,
    eyes: 52.6 * T + 7.6,
    hipX: 3.5 * W,
    armX: 6.9 * W,
    elbow: [8.6 * W, 38.6 * T, -0.6],
    wrist: [9.6 * W, 29.2 * T, 1.6],
  };
  skeleton(k, f);
  k.bone('sack', 'chest', [0, 47 * T, -5]);

  const rings = (
    [
      [27, 4.2, 3.8, 0],
      [29, 6, 4.7, 0],
      [31.5, 6.3, 4.9, 0],
      [36, 5.6, 4.3, 0.1],
      [40, 6, 4.6, 0.3],
      [44, 6.7, 5, 0.4],
      [47.5, 7, 4.7, 0.2],
      [50, 6.2, 3.9, 0],
      [51.6, 4.2, 3.2, 0],
      [53, 2.9, 2.9, 0.1],
    ] as Ring[]
  ).map(([h, a, b, z]): Ring => {
    // Extra weight goes on round the middle.
    const belly = 1 + (W - 1) * (1 + 1.6 * Math.exp(-(((h - 37) / 6) ** 2)));
    return [h * T, a * W, b * belly, z + (W - 1) * 3 * Math.exp(-(((h - 37) / 6) ** 2))];
  });
  const b = body(k, f, W, rings);

  OUTFITS[name](b);
  for (const [s, n] of SIDES)
    if (name !== 'nightclaw' || s > 0)
      handAt(k, s, n, [s * f.wrist[0], f.wrist[1], f.wrist[2]], 1, {
        paint: name === 'sammy' ? 0x23232a : L.hand,
        stuff: name === 'sammy' ? 'smooth' : 'fur',
        gloss: name === 'sammy' ? 0.25 : 0,
        fur: 0.25,
      });
  head(k, L, f, name);
  tail(k, L, f);
  return k;
}

function tail(k: Kit, L: CatLook, f: Frame): void {
  const h = f.hips;
  const pts: V3[] = [
    [0, h - 1.5, -4],
    [0, h - 8, -8.5],
    [1.2, h - 14, -13.5],
    [3.4, h - 14.5, -19.5],
    [5.4, h - 9, -23.5],
  ];
  pts.slice(0, 4).forEach((p, i) => k.bone(`tail${i}`, i ? `tail${i - 1}` : 'hips', p));
  const s = L.tailSize ?? 1;
  k.tube(pts, [1.1 * s, 1.25 * s, 1.35 * s, 1.4 * s, 0.7 * s], {
    paint: L.tail,
    stuff: 'fur',
    fur: 1.1 * (L.furry ?? 1),
    bone: (_p, t) => {
      const u = Math.max(0, Math.min(2.999, t * 4 - 0.4));
      const i = Math.floor(u);
      return [`tail${i}`, `tail${Math.min(3, i + 1)}`, u - i];
    },
    detail: 1.6,
  });
}

function head(k: Kit, L: CatLook, f: Frame, name: CatName, bare = false): void {
  const c: V3 = [0, f.neck + 6.9, 1.3];
  const full = L.cheeks ?? 1;
  const furry = L.furry ?? 1;
  const big = L.ears ?? 1;
  // The neck.
  if (!bare)
    k.tube(
      [
        [0, f.neck - 2.4, -0.4],
        [0, f.neck + 1.5, 0],
        [0, f.neck + 4.4, 0.4],
      ],
      [4.5, 4.3, 4.8],
      {
        paint: name === 'leo' ? (_d, _t, p) => (p.z > 1.6 ? 0xf1ece4 : L.body) : L.body,
        stuff: 'fur',
        fur: 0.4 * furry,
        bone: (_p, t) => ['chest', 'head', ease(0.3, 0.9, t)],
        detail: 1.4,
      },
    );
  // A cat's face is wide and short: a round skull, a clear step down to a blunt muzzle, and full whisker pads.
  // (Any longer in the nose and it turns into a rat.)
  const on = skull(
    k,
    c,
    [6.75, 6, 5.9],
    [
      { at: [0, -0.42, 0.9], wide: 0.5, by: [0, -0.35, 1.25] }, // the muzzle
      ...both([0.24, -0.42, 0.88], 0.23, [0.75, -0.1, 0.95]), // the pads the whiskers grow from
      { at: [0, -0.74, 0.66], wide: 0.26, by: [0, -0.55, 1.35] }, // the chin
      { at: [0, -0.05, 1], wide: 0.2, by: [0, 0, 0.95] }, // the bridge of the nose
      { at: [0, 0.42, 0.9], wide: 0.4, by: [0, 0.1, 0.45] }, // the forehead
      ...both([0.42, 0.06, 0.9], 0.21, [0, 0, -0.7]), // the eye sockets
      ...both([0.95, -0.38, 0.32], 0.45, [1.15 * full, -0.75 * full, 0.35 * full]), // the cheeks
    ],
    { paint: L.coat, fur: 0.75 * furry, crown: 0.86 },
  );
  // Nose and mouth.
  const nose = on(0, -0.24, 1);
  k.ball([0, nose[1], nose[2] - 0.16], [0.92, 0.6, 0.5], {
    paint: L.nose,
    bone: 'head',
    gloss: 0.45,
    detail: 1.6,
    sculpt: (d) => {
      d.x *= 0.62 + 0.42 * (d.y + 0.6); // a triangle, point down
    },
  });
  const lip = 0x2a1a20;
  const m0 = on(0, -0.33, 1);
  const m1 = on(0, -0.52, 0.94);
  k.tube([m0, [0, (m0[1] + m1[1]) / 2, (m0[2] + m1[2]) / 2 + 0.03], m1], [0.09, 0.1, 0.1], {
    paint: lip,
    bone: 'head',
    detail: 0.6,
  });
  for (const [s] of SIDES)
    k.tube([m1, on(s * 0.17, -0.63, 0.88), on(s * 0.4, -0.6, 0.8)], [0.1, 0.13, 0.05], {
      paint: lip,
      bone: 'head',
      detail: 0.8,
    });
  const w = on(0.33, -0.42, 0.86);
  whiskers(k, [w[0], w[1], w[2]], 6.2, L.whiskers ?? 0xe8e6ee);
  // Eyes: large for the head, as a cat's are, but set into it and all iris.
  const sit = on(0.43, 0.06, 0.9);
  for (const [s] of SIDES)
    eye(k, s, [s * (sit[0] + 0.05), f.eyes - 0.3, sit[2] - 1.15], 2.12, {
      iris: L.iris,
      slit: true,
      lid: L.lid,
      out: 0.36,
      tilt: 0.2,
      upper: 0.68 - L.narrow,
      lower: 0.72 - L.narrow * 0.4,
      glow: 0.22,
    });
  for (const [s, n] of SIDES) {
    k.bone(`ear${n}`, 'head', [s * 3.5, c[1] + 4, 0]);
    ear(
      k,
      n,
      [s * 3.95, c[1] + 3, 0.5],
      [s * (3.95 + 1.95 * big), c[1] + 3 + 5.5 * big, 0.5],
      [s * 3.05 * big, -1.75 * big, -0.7],
      {
        back: L.ear,
        inside: FLESH,
        fur: 0.35 * furry,
      },
    );
  }
}

/** The swag: a canvas duffel on his back, drawn shut with a cord. Its bone grows as the bag fills. */
function sack(b: Body, paint: number): void {
  const y = b.f.shoulder - 9.5;
  b.k.ball([-1, y, -9.6], [5.4, 7, 4.6], {
    paint,
    stuff: 'cloth',
    bone: 'sack',
    detail: 1.9,
    sculpt: (d) => {
      const up = Math.max(0, d.y);
      d.x *= 1 - up * up * 0.62 + 0.05 * Math.sin(d.y * 9 + d.x * 4);
      d.z *= 1 - up * up * 0.55 + 0.05 * Math.sin(d.x * 8 + d.y * 5);
      if (d.y < -0.6) d.y = -0.6 - (d.y + 0.6) * -0.5;
    },
  });
  b.k.ring([-1, y + 6, -9.6], 1.7, 0.36, { paint: 0x4a3724, bone: 'sack', turn: [Math.PI / 2 - 0.1, 0, 0] });
  b.k.ball([-1, y + 7.2, -9.7], [2.5, 1.2, 2.2], {
    paint,
    stuff: 'cloth',
    bone: 'sack',
    sculpt: (d) => {
      const a = Math.atan2(d.x, d.z);
      d.multiplyScalar(1 + 0.12 * Math.sin(a * 7));
    },
  });
  // The strap across his chest.
  const pts: V3[] = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const h = b.f.shoulder + 1 - t * 15;
    const a = 0.95 - t * 2.1;
    const [x, z, fwd] = b.build(h, 0.95);
    pts.push([-Math.sin(a) * x, h, Math.cos(a) * z + fwd]);
  }
  b.k.tube(pts, [0.42, 0.42], { paint: 0x4a3724, gloss: 0.25, bone: b.bend, flat: 1.4 });
}

/** Goggles worn up on the forehead. */
function goggles(b: Body, rim: number, glass: number): void {
  const c = b.f.neck + 6.9;
  for (const [s] of SIDES) {
    const at: V3 = [s * 2.15, c + 4.35, 5.2];
    const turn: V3 = [-0.72, s * 0.3, 0];
    b.k.ring(at, 1.55, 0.36, { paint: rim, stuff: 'metal', gloss: 0.9, bone: 'head', turn });
    b.k.ball(at, [1.5, 1.5, 0.5], { paint: glass, gloss: 1, bone: 'head', turn, detail: 1.5 });
  }
  b.k.tube(
    [
      [-0.6, c + 4.6, 5.7],
      [0.6, c + 4.6, 5.7],
    ],
    [0.3, 0.3],
    { paint: rim, stuff: 'metal', gloss: 0.9, bone: 'head' },
  );
  for (const [s] of SIDES)
    b.k.tube(
      [
        [s * 3.5, c + 4.1, 4.6],
        [s * 6, c + 2.6, 1.8],
        [s * 5.4, c + 1.6, -3],
        [0, c + 1.2, -5.6],
      ],
      [0.45, 0.5, 0.5, 0.45],
      { paint: 0x33251c, gloss: 0.3, bone: 'head' },
    );
}

/** A soft felt hat, pinched at the front, pulled down between the ears. */
function fedora(b: Body, felt: number, band: number): void {
  const at: V3 = [0, b.f.neck + 6.9 + 3.7, 0.2];
  const turn: V3 = [0.1, 0, 0.1];
  b.k.stack(
    at,
    [
      [0, 9.4, 9.6, 0.4],
      [0.35, 9.5, 9.7, 0.4],
      [0.6, 6, 6.6, 0],
      [0.9, 5.4, 5.9, 0],
      [2.5, 5.2, 5.7, 0],
      [4.7, 4.5, 5.2, -0.1],
      [5.4, 2.6, 3.7, -0.3],
      [4.9, 0.8, 2, -0.4],
    ],
    {
      paint: (_d, t) => (t > 0.4 && t < 0.55 ? band : felt),
      stuff: 'cloth',
      bone: 'head',
      turn,
      detail: 2.2,
      smooth: 3,
    },
  );
}
/** A cat's face on its own, for a body that isn't one of these. */
export function leoHead(k: Kit, f: Frame): void {
  head(k, LOOKS.leo, f, 'leo', true);
}

type Outfit = (b: Body) => void;
const OUTFITS: Record<CatName, Outfit> = {
  leo: (b) => {
    // White tie for a night's work: a midnight tailcoat with satin lapels, a gray waistcoat, a dark red bow tie.
    const { k, f } = b;
    const coat = 0x2b3252;
    trunk(b, { paint: 0xe9e6e0, seat: 0x23283f });
    jacket(b, {
      top: 48.6,
      hem: 34.4,
      button: 43.4,
      paint: 0x5c6078,
      inner: 0x3a3c4c,
      neckline: 0.5,
      out: 0.25,
    });
    buttons(b, [42, 39.8, 37.6], 0, 0xd8d4c8, 0.65);
    jacket(b, {
      top: 50.6,
      hem: 26,
      button: 39.5,
      paint: coat,
      inner: 0x54202c,
      lapel: 0x1d2240,
      gloss: 0.6,
      back: 9,
      flare: 0.6,
      neckline: 0.72,
    });
    sleeves(k, f, { paint: coat, thick: 1, cuff: 0xe9e6e0, pad: 1.08 });
    trousers(k, f, { paint: 0x23283f, thick: 1, shoe: 0x17151c, gloss: 0.95 });
    collar(b, 0xf0ede6);
    const y = f.neck - 1.5;
    for (const [s] of SIDES)
      k.ball([s * 1.45, y, 3.95], [1.55, 0.95, 0.5], {
        paint: 0x8c1f2c,
        gloss: 0.35,
        bone: 'chest',
        turn: [-0.1, s * 0.3, s * 0.08],
        sculpt: (d) => {
          d.y *= 0.5 + 0.6 * Math.max(0, d.x * s * 0.5 + 0.5);
        },
      });
    k.ball([0, y, 4.2], [0.5, 0.55, 0.4], { paint: 0x701722, gloss: 0.35, bone: 'chest' });
    // Watch chain and pocket square.
    k.tube(
      [
        [-3.4, 38.6, 5],
        [-1.6, 37.3, 5.5],
        [0, 38.2, 5.7],
      ],
      [0.16, 0.16, 0.16],
      { paint: BRASS, stuff: 'metal', gloss: 1, bone: 'chest', detail: 0.8 },
    );
    const [x, z, fwd] = b.build(45, 0.85);
    k.ball([Math.sin(0.78) * x, 45.2, Math.cos(0.78) * z + fwd], [0.95, 0.55, 0.3], {
      paint: 0xf0ede6,
      stuff: 'cloth',
      bone: 'chest',
      turn: [0, 0.75, 0.2],
    });
    goggles(b, BRASS, 0x4a3a22);
    sack(b, 0x7a6547);
  },
  luna: (b) => {
    // A long indigo coat, belted, under a short hooded cape; a silver crescent at the throat.
    const { k, f } = b;
    trunk(b, { paint: 0x24222f, stuff: 'fur', fur: 0.3 });
    jacket(b, {
      top: 50.4,
      hem: 31,
      button: 44,
      paint: 0x34315c,
      inner: 0x57406e,
      lapel: 0x27244a,
      neckline: 0.6,
    });
    skirts(k, 33, 16, [6.6, 5.2], { outer: 0x34315c, inner: 0x57406e, wrap: 2.75, flare: 2.6 });
    sleeves(k, f, { paint: 0x34315c, thick: 0.9 });
    trousers(k, f, { paint: 0x201e2c, thick: 0.86, shoe: 0x1a1820, gloss: 0.5, boot: true, foot: 0.92 });
    belt(b, 35.6, 0x1f1a22, STEEL, 0.95);
    cape(k, f.shoulder + 0.8, { len: 21, wide: 4.5, outer: 0x2a2850, inner: 0x57406e, wrap: 2.05, r: 6 });
    // The hood, down.
    k.ring([0, f.neck - 1.2, -0.9], 4.1, 1.25, {
      paint: 0x2a2850,
      stuff: 'cloth',
      bone: 'chest',
      turn: [Math.PI / 2 - 0.3, 0, 0],
    });
    k.tube(
      [
        [0.75, f.neck - 3.6, 5],
        [-0.6, f.neck - 4.5, 5.35],
        [0.75, f.neck - 5.4, 5.3],
      ],
      [0.08, 0.36, 0.08],
      { paint: 0xc9d0de, stuff: 'metal', gloss: 1, bone: 'chest', detail: 1 },
    );
  },
  mittens: (b) => {
    // A brown leather jacket over a cream jersey, and a coil of plum climbing rope at the hip.
    const { k, f } = b;
    trunk(b, { paint: 0xb9a88c, seat: 0x39434f });
    jacket(b, {
      top: 50.4,
      hem: 31.5,
      button: 36,
      paint: 0x5a3826,
      inner: 0x35231a,
      lapel: 0x6a452f,
      gloss: 0.3,
      neckline: 0.7,
    });
    sleeves(k, f, { paint: 0x5a3826, thick: 1.02, pad: 1.05 });
    trousers(k, f, { paint: 0x39434f, thick: 1.02, shoe: 0x3a271b, gloss: 0.35, boot: true });
    belt(b, 32.5, 0x2e2018, BRASS);
    for (let i = 0; i < 4; i++)
      k.ring([-7.4 - i * 0.12, 27.4, 0.6 + (i - 1.5) * 0.34], 2.6 + (i % 2) * 0.3, 0.42, {
        paint: 0x7c3560,
        stuff: 'cloth',
        bone: 'hips',
        turn: [0, Math.PI / 2 - 0.12, 0],
      });
    k.ring([0, f.neck - 1.4, 0.1], 3.5, 1, {
      paint: 0xb9a88c,
      stuff: 'cloth',
      bone: 'chest',
      turn: [Math.PI / 2, 0, 0],
    });
    sack(b, 0x5f5240);
  },
  sammy: (b) => {
    // A charcoal zip hoodie with the hood up, over dark jeans.
    const { k, f } = b;
    const cloth = 0x3c4150;
    trunk(b, { paint: 0x9a9ca6, seat: 0x272b3a });
    jacket(b, {
      top: 51,
      hem: 30,
      button: 45.5,
      paint: cloth,
      inner: 0x2a2d38,
      neckline: 0.45,
      below: 0.05,
      out: 0.7,
    });
    k.tube(
      [30.5, 38, 45.2].map((y): V3 => {
        const [, z, fwd] = b.build(y, 0.75);
        return [0, y, z + fwd];
      }),
      [0.2, 0.2, 0.2],
      { paint: STEEL, stuff: 'metal', gloss: 0.7, bone: b.bend, detail: 0.8 },
    );
    sleeves(k, f, { paint: cloth, thick: 1.03, cuff: 0x2f333f });
    trousers(k, f, { paint: 0x272b3a, thick: 0.95, shoe: 0x24252c, gloss: 0.15, sole: 0xb9b8b4 });
    const c = f.neck + 6.9;
    k.sheet(
      24,
      16,
      (u, v) => {
        const a = (u * 2 - 1) * 2.1;
        const t = v * 2.45 + 0.02;
        const r = 7.75;
        return new Vector3(
          Math.sin(t) * Math.sin(a) * r * 1.05,
          c + 0.2 + Math.cos(t) * r * 0.96 + Math.max(0, -Math.cos(a)) * 0.3,
          1 - Math.sin(t) * Math.cos(a) * r * 1.08,
        );
      },
      0.6,
      (u, v) => {
        const a = (u * 2 - 1) * 2.1;
        const t = v * 2.45 + 0.02;
        return new Vector3(-Math.sin(t) * Math.sin(a), -Math.cos(t), Math.sin(t) * Math.cos(a));
      },
      { outer: cloth, inner: 0x23262f, stuff: 'cloth', bone: 'head' },
    );
    k.ring([0, f.neck - 0.6, 0.1], 4, 1.3, {
      paint: cloth,
      stuff: 'cloth',
      bone: 'chest',
      turn: [Math.PI / 2 - 0.15, 0, 0],
    });
    for (const [s] of SIDES)
      k.tube(
        [
          [s * 1.3, f.neck - 2, 4.8],
          [s * 1.7, f.neck - 5, 6],
          [s * 1.6, f.neck - 8, 6.3],
        ],
        [0.16, 0.16, 0.22],
        { paint: 0xb9b8b4, bone: 'chest', detail: 0.6 },
      );
    sack(b, 0x2c2e38);
  },
  prof: (b) => {
    // Rolled sleeves, a green tweed waistcoat, brass goggles and a pack of instruments.
    const { k, f, W } = b;
    trunk(b, { paint: 0xcfc6b2, seat: 0x5a4a38 });
    jacket(b, { top: 50, hem: 30, button: 44, paint: 0x4f5a3c, inner: 0x33392a, neckline: 0.5, out: 0.6 });
    buttons(b, [42.5, 40, 37.5, 35, 32.5], 0, BRASS, 1.05, true);
    sleeves(k, f, {
      paint: 0xcfc6b2,
      thick: 1.06,
      cuff: 0xe2dac8,
    });
    trousers(k, f, { paint: 0x5a4a38, thick: 1.12, shoe: 0x4a2f1e, gloss: 0.5 });
    collar(b, 0xe2dac8);
    for (const [s] of SIDES)
      k.ball([s * 1, f.neck - 1.6, 4.2], [1.05, 0.62, 0.4], {
        paint: 0x7a3a2a,
        stuff: 'cloth',
        bone: 'chest',
        sculpt: (d) => {
          d.y *= 0.55 + 0.6 * Math.max(0, d.x * s * 0.5 + 0.5);
        },
      });
    goggles(b, BRASS, 0x3f6a72);
    // The pack: a leather case with a brass tank, a gauge and an aerial.
    k.ball([0, 42, -9.2], [5.6 * W, 6.6, 3.2], {
      paint: 0x5b3c26,
      gloss: 0.3,
      bone: 'chest',
      detail: 1.6,
      sculpt: (d) => {
        // Boxy, with soft corners.
        for (const a of ['x', 'y', 'z'] as const) d[a] = Math.sign(d[a]) * Math.abs(d[a]) ** 0.55 * 0.86;
      },
    });
    k.tube(
      [
        [3.6, 37, -12.8],
        [3.6, 47, -12.8],
      ],
      [1.6, 1.6],
      { paint: BRASS, stuff: 'metal', gloss: 0.9, bone: 'chest', detail: 1.3 },
    );
    k.ring([-2.2, 43, -12.5], 1.6, 0.3, { paint: BRASS, stuff: 'metal', gloss: 1, bone: 'chest' });
    k.ball([-2.2, 43, -12.4], [1.5, 1.5, 0.3], { paint: 0xd9d2bc, gloss: 0.6, bone: 'chest' });
    k.tube(
      [
        [-4.4, 47, -10],
        [-4.8, 62, -11],
      ],
      [0.18, 0.12],
      { paint: STEEL, stuff: 'metal', gloss: 1, bone: 'chest', detail: 0.7 },
    );
    k.ball([-4.8, 62, -11], [0.45, 0.45, 0.45], { paint: 0xd8402e, glow: 0.8, bone: 'chest' });
    for (const [s] of SIDES)
      k.tube(
        [
          [s * 3.6, 50.6, -4],
          [s * 4.3, 51, 1],
          [s * 4.6, 46, 6.2],
          [s * 5.6, 39, 6.6],
          [s * 7.4, 36, -3],
        ],
        [0.55, 0.55],
        { paint: 0x4a2f1e, gloss: 0.25, bone: 'chest', flat: 1.4 },
      );
    belt(b, 31.6, 0x3f2a1c, BRASS, 0.9);
  },
  nightclaw: (b) => {
    // Black armor of layered leather, a heavy blue-black cloak, a steel mask and the claw.
    const { k, f } = b;
    trunk(b, { paint: 0x23242f });
    for (const [i, y] of [55, 51.6, 48.2, 44.8].entries()) {
      const [x, z, fwd] = b.build(y - 2, 0.7);
      k.sheet(
        16,
        4,
        (u, v) => {
          const a = (u * 2 - 1) * (1.25 - i * 0.06);
          const o = 1 + v * 0.05;
          return new Vector3(
            Math.sin(a) * x * o,
            y - v * 4.2 - (1 - Math.abs(u * 2 - 1)) * 0.9,
            Math.cos(a) * z * o + fwd,
          );
        },
        0.35,
        () => new Vector3(0, 0, -1),
        { outer: 0x3b3d4e, inner: 0x1a1a22, gloss: 0.5, bone: b.bend },
      );
    }
    belt(b, 40.4, 0x15141b, STEEL, 0.7);
    skirts(k, 40, 14, [6.9, 5.4], { outer: 0x2a2b38, inner: 0x17171f, wrap: 2.6, flare: 1.6 });
    sleeves(k, f, { paint: 0x2a2b38, thick: 1.02, stuff: 'smooth', gloss: 0.3 });
    trousers(k, f, { paint: 0x1f202a, thick: 1, shoe: 0x1a1a22, gloss: 0.45, boot: true, foot: 1.05 });
    cape(k, f.shoulder + 1, { len: 45, wide: 5.5, outer: 0x2a3563, inner: 0x2f2347, wrap: 1.9, r: 6.6 });
    k.sheet(
      18,
      5,
      (u, v) => {
        const a = (u * 2 - 1) * 2.2;
        const r = 4.3 + v * 1.9;
        return new Vector3(Math.sin(a) * r * 1.15, f.neck - 2.4 + v * 5, -Math.cos(a) * r + 0.3);
      },
      0.45,
      (u) => new Vector3(-Math.sin((u * 2 - 1) * 2.2), 0, Math.cos((u * 2 - 1) * 2.2)),
      { outer: 0x2a3563, inner: 0x2f2347, stuff: 'cloth', bone: 'chest' },
    );
    k.ball([0, f.neck - 2.8, 5], [1, 1, 0.45], { paint: STEEL, stuff: 'metal', gloss: 1, bone: 'chest' });
    // Steel over the brow and one side of the face.
    const c = f.neck + 6.9;
    for (const [s] of SIDES)
      k.ring([s * 2.75, f.eyes + 0.1, 6.35], 2, 0.42, {
        paint: 0x8b93a8,
        stuff: 'metal',
        gloss: 0.9,
        bone: 'head',
        turn: [-0.05, s * 0.45, s * 0.24],
        squash: 0.8,
      });
    k.tube(
      [
        [0, f.eyes - 0.6, 7.9],
        [0, f.eyes + 2, 7],
        [0, c + 5, 4.6],
      ],
      [0.35, 0.7, 0.3],
      { paint: 0x8b93a8, stuff: 'metal', gloss: 0.9, bone: 'head' },
    );
    // The gauntlet.
    const [ex, ey, ez] = f.elbow;
    const [wx, wy, wz] = f.wrist;
    k.tube(
      [
        [-ex, ey - 2, ez],
        [-(ex + wx) / 2, (ey + wy) / 2, (ez + wz) / 2],
        [-wx, wy, wz],
      ],
      [2.75, 2.5, 2],
      { paint: STEEL, stuff: 'metal', gloss: 0.9, bone: 'foreR', detail: 1.4, round: false },
    );
    for (const t of [0.1, 0.45, 0.8])
      k.ring([-(ex + (wx - ex) * t), ey - 2 + (wy - ey + 2) * t, ez + (wz - ez) * t], 2.6 - t * 0.6, 0.25, {
        paint: 0x6d7587,
        stuff: 'metal',
        gloss: 1,
        bone: 'foreR',
        turn: [Math.PI / 2, 0, 0],
      });
    handAt(k, -1, 'R', [-wx, wy, wz], 1.15, { paint: STEEL, stuff: 'metal', gloss: 0.9, claws: 0xd5dbe8 });
  },
  narrator: (b) => {
    // A trench coat with the collar up, a fedora, and a gold monocle.
    const { k, f } = b;
    const coat = 0x8d7a5c;
    trunk(b, { paint: 0xd8d2c4, seat: 0x35333c });
    jacket(b, {
      top: 50.6,
      hem: 31,
      button: 43,
      paint: coat,
      inner: 0x5a3a30,
      lapel: 0x7d6b50,
      gloss: 0.05,
      neckline: 0.6,
      out: 0.8,
    });
    skirts(k, 33, 17, [7.6, 6.6], { outer: coat, inner: 0x5a3a30, wrap: 2.9, flare: 2 });
    belt(b, 34.6, 0x6b5a42, BRASS, 1.3);
    buttons(b, [42, 39, 36.6], 2.2, 0x3a2f24, 1.05);
    buttons(b, [42, 39, 36.6], -2.2, 0x3a2f24, 1.05);
    sleeves(k, f, { paint: coat, thick: 1.12, cuff: 0x7d6b50 });
    trousers(k, f, { paint: 0x35333c, thick: 1.08, shoe: 0x2a1c16, gloss: 0.8 });
    collar(b, 0xe4dfd2);
    k.ball([0, f.neck - 3.2, 4.4], [0.9, 2.6, 0.4], { paint: 0x7a2430, stuff: 'cloth', bone: 'chest' });
    // The collar, turned up at the back.
    k.sheet(
      18,
      4,
      (u, v) => {
        const a = (u * 2 - 1) * 2.35;
        const r = 4.7 + v * 1.1;
        return new Vector3(Math.sin(a) * r * 1.1, f.neck - 2.8 + v * 3.6, -Math.cos(a) * r + 0.2);
      },
      0.4,
      (u) => new Vector3(-Math.sin((u * 2 - 1) * 2.35), 0, Math.cos((u * 2 - 1) * 2.35)),
      { outer: coat, inner: 0x7d6b50, stuff: 'cloth', bone: 'chest' },
    );
    fedora(b, 0x3a3a46, 0x7a2430);
    k.ring([2.95, f.eyes - 0.3, 7.1], 2.35, 0.24, {
      paint: 0xc9973a,
      stuff: 'metal',
      gloss: 1,
      bone: 'head',
      turn: [0, 0.4, 0],
    });
    k.tube(
      [
        [4.9, f.eyes - 1.2, 5.4],
        [6.4, f.eyes - 6, 5],
        [4.6, f.neck - 4, 6.2],
      ],
      [0.12, 0.12],
      { paint: 0xc9973a, stuff: 'metal', gloss: 1, bone: 'head', detail: 0.8 },
    );
  },
  fence: (b) => {
    // Shirtsleeves, a plum pinstripe waistcoat, sleeve garters, a gold chain and a brown hat.
    const { k, f } = b;
    trunk(b, { paint: 0xe6dfd0, seat: 0x2b2730 });
    jacket(b, {
      top: 49.6,
      hem: 30,
      button: 43,
      paint: 0x43273f,
      inner: 0x2a1a28,
      neckline: 0.55,
      out: 0.6,
    });
    buttons(b, [41.5, 39, 36.5, 34], 0, BRASS, 1.05, true);
    sleeves(k, f, { paint: 0xe6dfd0, thick: 1.12, cuff: 0xf3efe4 });
    for (const [s] of SIDES)
      k.ring([s * (f.armX * 0.45 + f.elbow[0] * 0.55), 43.4, -0.3], 2.75, 0.4, {
        paint: 0x7a2430,
        bone: s > 0 ? 'armL' : 'armR',
        turn: [Math.PI / 2, 0, s * 0.18],
      });
    trousers(k, f, { paint: 0x2b2730, thick: 1.1, shoe: 0x2a1c16, gloss: 0.9 });
    collar(b, 0xf3efe4);
    for (const [s] of SIDES)
      k.ball([s * 1.3, f.neck - 1.6, 4.3], [1.35, 0.85, 0.45], {
        paint: 0xb08a3a,
        gloss: 0.3,
        bone: 'chest',
        sculpt: (d) => {
          d.y *= 0.5 + 0.6 * Math.max(0, d.x * s * 0.5 + 0.5);
        },
      });
    k.tube(
      [
        [-4, 38.6, 5.6],
        [-1.6, 36.8, 6.9],
        [1.4, 37.6, 7],
      ],
      [0.2, 0.2, 0.2],
      { paint: BRASS, stuff: 'metal', gloss: 1, bone: 'chest', detail: 0.8 },
    );
    fedora(b, 0x5a3c28, 0x2a1a12);
  },
};
