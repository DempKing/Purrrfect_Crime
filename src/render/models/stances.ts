// How the cast hold themselves in the scenes. Each goes on top of an ordinary standing pose, so they still
// breathe, blink and look about.
import type { Pose, R3 } from './pose';
import { hand } from './pose';
import type { Rig } from './rig';

export type Stance = (p: Pose, rig: Rig) => void;

/** Puts both feet where they're wanted (from under each hip) with the hips lowered, moved and turned. */
function legs(
  p: Pose,
  rig: Rig,
  low: number,
  shift: [number, number],
  L: R3,
  R: R3,
  lift: [number, number] = [0, 0],
): void {
  p.shift = [p.shift[0] * 0.4 + shift[0], -low, shift[1]];
  for (const [n, at, up] of [
    ['L', L, lift[0]],
    ['R', R, lift[1]],
  ] as const) {
    const r = rig.rest(`foot${n}`);
    rig.reach(p, [`leg${n}`, `shin${n}`, `foot${n}`], [r.x + at[0], r.y + at[1], r.z + at[2]], 1);
    const over = ['hips', `leg${n}`, `shin${n}`].reduce((a, b) => a + (p.turn.get(b)?.[0] ?? 0), 0);
    p.turn.set(`foot${n}`, [up - over, 0, 0]);
  }
}
const top = (rig: Rig) => rig.rest('armL').y;

/** Leo: one paw on his lapel, the other on his hip, weight on the back leg, chin a little down. */
export const suave: Stance = (p, rig) => {
  p.add('hips', 0, 0.16, 0.07);
  p.add('chest', -0.03, -0.1, -0.1);
  p.add('head', 0.06, 0, 0.07);
  legs(p, rig, 1.4, [-1.6, 0], [2.2, 0, 4.5], [-0.8, 0, -2.5]);
  hand(p, rig, 'R', [-4.2, top(rig) - 6.5, 8.2], 1);
  p.add('handR', 1, 0, 0.5);
  hand(p, rig, 'L', [10.4, rig.rest('hips').y + 2.5, 2.5], 1);
};
/** Down on her haunches, an arm across her knee, ready to go. */
export const crouched: Stance = (p, rig) => {
  p.add('hips', 0.3, 0.1);
  p.add('chest', 0.22);
  p.add('head', -0.42, 0, 0.08);
  legs(p, rig, 14.5, [0, -3], [3.5, 0, 6.5], [-2.5, 0, -5.5], [0, 0.55]);
  hand(p, rig, 'L', [7.5, rig.rest('hips').y - 8.5, 13], 1);
  hand(p, rig, 'R', [-9.5, 9, 9], 1);
};
/** Luna: a paw at her throat, the other on her hip. */
export const poised: Stance = (p, rig) => {
  p.add('hips', 0, 0, -0.07);
  p.add('chest', -0.06, 0, 0.09);
  p.add('head', 0.05, 0, -0.07);
  legs(p, rig, 1.2, [1.8, 0], [0.4, 0, -1.5], [-1.5, 0, 4]);
  hand(p, rig, 'L', [2.4, top(rig) - 2.5, 8.4], 1);
  p.add('handL', 1, 0, -0.5);
  hand(p, rig, 'R', [-9.6, rig.rest('hips').y + 3, 2.5], 1);
};
/** Paws in his front pocket, shoulders up. */
export const pocketed: Stance = (p, rig) => {
  p.add('chest', 0.12);
  p.add('head', 0.02, 0, -0.05);
  legs(p, rig, 1.5, [1, 0], [2.4, 0, 2.5], [-1.8, 0, -1.5]);
  hand(p, rig, 'L', [2.6, rig.rest('hips').y + 7, 7.6], 1);
  hand(p, rig, 'R', [-2.6, rig.rest('hips').y + 7, 7.6], 1);
  p.add('handL', 0.7, 0, -0.7);
  p.add('handR', 0.7, 0, 0.7);
};
/** Thumbs in the straps of the pack. */
export const strapped: Stance = (p, rig) => {
  p.add('chest', -0.1);
  p.add('head', 0, 0, 0.08);
  legs(p, rig, 1.2, [-0.6, 0], [2, 0, 1.5], [-2, 0, -0.5]);
  hand(p, rig, 'L', [5.8, top(rig) - 7, 7.8], 1);
  hand(p, rig, 'R', [-5.8, top(rig) - 7, 7.8], 1);
  p.add('handL', 1.1);
  p.add('handR', 1.1);
};
/** NightClaw: straight as a blade, the claw held up at his chest. */
export const looming: Stance = (p, rig) => {
  p.add('chest', -0.05, 0.12);
  p.add('head', 0.14, -0.1);
  legs(p, rig, 1, [0, 0], [2.5, 0, 0], [-2.5, 0, 2]);
  hand(p, rig, 'R', [-5.5, top(rig) - 2, 11.5], 1);
};

/** The prize, held up to the moon. */
export const aloft: Stance = (p, rig) => {
  p.add('hips', 0, -0.1, -0.07);
  p.add('chest', -0.1, 0.1, 0.06);
  p.add('head', -0.16, 0.34, 0.08);
  legs(p, rig, 1.4, [1.2, 0], [1.2, 0, -1.5], [-3, 0, 4]);
  hand(p, rig, 'L', [12.5, top(rig) + 16.5, 8.5], 1);
  hand(p, rig, 'R', [-10.2, rig.rest('hips').y + 2.5, 2.5], 1);
};
/** Something small, held out to be seen. */
export const showing: Stance = (p, rig) => {
  p.add('chest', 0.02, 0.1);
  hand(p, rig, 'R', [-4, top(rig) - 7, 14], 1);
};
/** Saying something: the head goes with the words, and a paw joins in. It settles once the line is said. */
export const talking =
  (since: number): Stance =>
  (p, rig) => {
    const k = Math.min(1, since * 2) * Math.max(0, Math.min(1, (6.5 - since) / 1.2));
    const beat = Math.sin(since * 4.3) * Math.sin(since * 1.7 + 0.6);
    p.add('head', 0.05 * beat * k, 0.09 * Math.sin(since * 1.3) * k, 0.05 * Math.sin(since * 2.1) * k);
    p.add('chest', 0.02 * beat * k, 0.05 * Math.sin(since * 1.1) * k);
    hand(p, rig, 'R', [-8 + beat * 1.6, top(rig) - 11 + beat * 1.8, 12], k * 0.95);
    p.add('handR', 0.3 * beat * k, 0, 0.3 * k);
  };
/** Passing something across. */
export const handing =
  (since: number): Stance =>
  (p, rig) => {
    const k = Math.min(1, since * 1.6) * Math.max(0, Math.min(1, (4.5 - since) / 0.8));
    p.add('chest', 0.12 * k, -0.15 * k);
    hand(p, rig, 'R', [-5, top(rig) - 9, 19], k);
    p.add('head', 0.08 * k);
  };
