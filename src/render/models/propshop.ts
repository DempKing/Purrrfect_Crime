// Small things the cast hold in the scenes: the night's prize, and NightClaw's collar.
import { Vector3 } from 'three';
import { Kit, type V3 } from './kit';

export type PropName = 'watch' | 'necklace' | 'pearl' | 'gem' | 'idol' | 'canvas' | 'collar';

const GOLD = 0xc9973a;
const bone = 'prop';

/** Builds a prop. It hangs from, or stands on, the middle of its space. */
export function buildProp(name: PropName): Kit {
  const k = new Kit(1.6);
  k.bone(bone, null, [0, 0, 0]);
  const gold = { paint: GOLD, stuff: 'metal', gloss: 1, bone } as const;
  switch (name) {
    case 'watch':
      k.ball([0, 0, 0], [4.4, 4.4, 1.2], gold);
      k.ring([0, 0, 0.7], 3.9, 0.5, gold);
      k.ball([0, 0, 0.75], [3.6, 3.6, 0.5], { paint: 0xf3ead2, gloss: 0.9, glow: 0.15, bone });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        k.ball([Math.sin(a) * 2.9, Math.cos(a) * 2.9, 1.08], [0.2, 0.2, 0.1], { paint: 0x2a2028, bone });
      }
      k.tube(
        [
          [0, 0, 1.3],
          [1.4, 1.2, 1.3],
        ],
        [0.16, 0.1],
        { paint: 0x1c1820, bone },
      );
      k.tube(
        [
          [0, 0, 1.35],
          [-0.5, 2.5, 1.35],
        ],
        [0.13, 0.07],
        { paint: 0x1c1820, bone },
      );
      k.tube(
        [
          [0, 4.2, 0],
          [0, 5.4, 0],
        ],
        [0.7, 0.7],
        gold,
      );
      k.ring([0, 6.4, 0], 1.1, 0.22, gold);
      break;
    case 'necklace': {
      const at = (a: number): V3 => [Math.sin(a) * 5.4, -Math.cos(a) * 7.6 + 0.5, Math.cos(a) * 1.4];
      for (let i = 0; i < 34; i++) {
        const a = ((i + 0.5) / 34 - 0.5) * 5.4;
        k.ball(at(a), [0.5, 0.5, 0.5], i % 2 ? { paint: 0xe8edff, gloss: 1, glow: 0.12, bone } : gold);
      }
      k.ball([0, -9.6, 1.6], [2.3, 2.8, 1.1], { paint: 0xbfd6ff, gloss: 1, glow: 0.5, bone });
      k.ring([0, -9.6, 1.6], 2.45, 0.42, { ...gold, squash: 1.2 });
      break;
    }
    case 'pearl':
      k.ball([0, 0, 0], [4.6, 4.6, 4.6], {
        paint: (d) => (d.y > 0.2 ? 0xfdf2ee : d.x > 0 ? 0xe9d9ee : 0xd6e2ee),
        gloss: 1,
        glow: 0.22,
        bone,
      });
      break;
    case 'gem':
      cut(k, 5, 0xa9dcff);
      break;
    case 'idol': {
      // A seated golden cat, the oldest prize there is.
      k.stack(
        [0, 0, 0],
        [
          [-5.4, 3.2, 3.2],
          [-4.4, 3.2, 3.2],
          [-4.2, 2.6, 2.6],
        ],
        gold,
      );
      k.stack(
        [0, 0, 0],
        [
          [-4.4, 2.5, 2.8, 0],
          [-1.5, 2.6, 2.7, 0],
          [1.2, 1.8, 1.8, 0.3],
          [2.8, 1.1, 1.2, 0.4],
        ],
        {
          ...gold,
          smooth: 4,
        },
      );
      k.ball([0, 4.1, 0.7], [1.7, 1.6, 1.8], gold);
      for (const s of [-1, 1]) {
        k.tube(
          [
            [s * 1, 5, 0.4],
            [s * 1.35, 7.2, 0.3],
          ],
          [0.75, 0.08],
          gold,
        );
        k.tube(
          [
            [s * 0.9, 0.8, 1.9],
            [s * 0.9, -4, 2.7],
          ],
          [0.62, 0.62],
          gold,
        );
        k.ball([s * 0.72, 4.4, 2.2], [0.34, 0.3, 0.2], { paint: 0x39d08a, gloss: 1, glow: 0.7, bone });
      }
      k.ring([0, 2.7, 0.45], 1.25, 0.3, { paint: 0x2d5fb0, gloss: 0.9, bone, turn: [Math.PI / 2, 0, 0] });
      break;
    }
    case 'canvas':
      // A painting, out of its frame and rolled.
      k.tube(
        [
          [-9, 0, 0],
          [9, 0, 0],
        ],
        [1.6, 1.6],
        { paint: 0xd9cbb0, stuff: 'cloth', bone, round: false },
      );
      for (const x of [-4.5, 4.5])
        k.ring([x, 0, 0], 1.66, 0.22, { paint: 0x8c1f2c, stuff: 'cloth', bone, turn: [0, Math.PI / 2, 0] });
      break;
    case 'collar':
      k.stack(
        [0, 0, 0],
        [
          [-0.9, 4.1, 4.1],
          [-0.85, 4.4, 4.4],
          [0.85, 4.4, 4.4],
          [0.9, 4.1, 4.1],
        ],
        {
          paint: 0x7a2130,
          gloss: 0.35,
          bone,
        },
      );
      k.ring([0, -1.4, 4.4], 0.7, 0.16, gold);
      k.ball([0, -3.6, 4.5], [1.9, 1.9, 0.4], gold);
      break;
  }
  return k;
}

/** A brilliant-cut stone: flat facets, because every corner has points of its own. */
function cut(k: Kit, r: number, paint: number): void {
  const n = 8;
  const rows: [number, number, number][] = [
    [0.62, 0.5, 0],
    [0.42, 0.82, 0.5],
    [0.12, 1, 0],
    [0, 1, 0.5],
    [-1.05, 0.02, 0],
  ];
  const at = (j: number, i: number) => {
    const [y, w, turn] = rows[j];
    const a = ((i + turn) / n) * Math.PI * 2;
    return new Vector3(Math.sin(a) * w * r, y * r, Math.cos(a) * w * r);
  };
  const face = (a: Vector3, b: Vector3, c: Vector3) =>
    k.facet(a, b, c, { paint, gloss: 1, glow: 0.28, bone });
  const top = new Vector3(0, rows[0][0] * r, 0);
  for (let i = 0; i < n; i++) {
    face(top, at(0, i), at(0, i + 1));
    for (let j = 0; j < rows.length - 1; j++) {
      face(at(j, i), at(j + 1, i), at(j, i + 1));
      face(at(j, i + 1), at(j + 1, i), at(j + 1, i + 1));
    }
  }
}
