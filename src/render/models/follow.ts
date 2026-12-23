// What trails behind a moving body: the tail, the cape, the ears, the sack. Each is on a spring, so it
// starts late, swings past and settles, instead of being told where to be.
import type { Pose } from './pose';

interface Spring {
  x: number;
  v: number;
}
/** What a character's loose parts are doing. */
export interface Follow {
  speed: Spring; // swept back by going forward (1 = a brisk walk)
  swing: Spring[]; // thrown sideways by turning, each link after the one before
  drop: Spring; // left behind by going up and down
}

export function newFollow(): Follow {
  const s = () => ({ x: 0, v: 0 });
  return { speed: s(), swing: [s(), s(), s(), s()], drop: s() };
}

/** Pulls a spring toward `to`. `rate` is how quick it is; `damp` 1 = no overshoot. */
function pull(s: Spring, to: number, rate: number, damp: number, dt: number): void {
  for (let left = dt; left > 1e-5; left -= 1 / 120) {
    const h = Math.min(left, 1 / 120);
    s.v += ((to - s.x) * rate * rate - 2 * damp * rate * s.v) * h;
    s.x += s.v * h;
  }
}

/** Moves the loose parts on by `dt` and adds them to the pose. `speed` is in tiles a second, `turn` radians. */
export function follow(f: Follow, p: Pose, speed: number, turn: number, dt: number): void {
  pull(f.speed, Math.min(1.8, speed / 2.6), 9, 0.5, dt);
  let from = Math.max(-1, Math.min(1, -turn * 0.13));
  for (const s of f.swing) {
    pull(s, from, 13, 0.42, dt);
    from = s.x;
  }
  pull(f.drop, p.shift[1], 14, 0.4, dt);
  const v = Math.max(0, f.speed.x);
  const jolt = Math.max(-1, Math.min(1, (f.drop.x - p.shift[1]) / 6));
  for (let i = 0; i < 4; i++) {
    p.add(`tail${i}`, -0.09 * v - jolt * 0.14, f.swing[i].x * (0.45 + i * 0.12));
    if (i < 3) p.add(`cape${i}`, (i ? 0.13 : 0.2) * v + jolt * 0.12, f.swing[i].x * 0.16, f.swing[i].x * 0.1);
  }
  p.add('sack', 0.05 * v + jolt * 0.16, 0, f.swing[1].x * 0.14);
  p.add('earL', -0.07 * v - jolt * 0.12);
  p.add('earR', -0.07 * v - jolt * 0.12);
}
