// How the 3D characters move: works out every joint for a moment of a walk, a crawl, a lock being picked.
// Turning a joint by +x swings what hangs from it backward (and tips what stands on it forward).
import type { Bone } from 'three';
import type { Gait } from '../draw/types';
import type { ModelName } from './stage';

/** What a character is doing right now. */
export interface Move {
  id: string; // changes when the pose should blend to a different one
  gait?: Gait;
  phase?: number; // tiles walked so far
  leapT?: number; // 0..1 through a pounce
  work?: number; // 0..1: busy with a lock, a safe or a case
  duck?: number; // 0..1: how far into a crate
  asleep?: boolean;
  off?: boolean; // a robot with its power cut
  load?: number; // 0..1: how full the sack is (not set: the usual sack)
  vain?: boolean; // turns to face the camera when he has nothing to do
  mood?: '' | 'wary' | 'angry' | 'gotcha' | 'caught' | 'won' | 'proud';
  job?: Job; // what the work is
  since?: number; // seconds since the mood last changed, for the jump of surprise
}
/** Kinds of work with the paws: a lock, taking something, breaking glass, a switch, a throw. */
export type Job = 'pick' | 'grab' | 'smash' | 'press' | 'toss';

type R3 = [number, number, number];

export class Pose {
  turn = new Map<string, R3>();
  size = new Map<string, R3>();
  shift: R3 = [0, 0, 0]; // moves the whole body

  /** Adds to a joint's turn. */
  add(bone: string, x: number, y = 0, z = 0): void {
    const t = this.turn.get(bone);
    if (t) {
      t[0] += x;
      t[1] += y;
      t[2] += z;
    } else this.turn.set(bone, [x, y, z]);
  }
  /** Moves this pose part of the way (k) toward another. */
  blend(o: Pose, k: number): void {
    const mix = (a: Map<string, R3>, b: Map<string, R3>, none: number) => {
      for (const n of new Set([...a.keys(), ...b.keys()])) {
        const p = a.get(n) ?? [none, none, none];
        const q = b.get(n) ?? [none, none, none];
        a.set(n, [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k]);
      }
    };
    mix(this.turn, o.turn, 0);
    mix(this.size, o.size, 1);
    this.shift = this.shift.map((v, i) => v + (o.shift[i] - v) * k) as R3;
  }
}
export function newPose(): Pose {
  return new Pose();
}

/** Puts a pose on a skeleton. */
export function applyPose(p: Pose, bones: Map<string, Bone>, rest: Map<string, R3>): void {
  for (const [name, b] of bones) {
    const t = p.turn.get(name);
    b.rotation.set(t?.[0] ?? 0, t?.[1] ?? 0, t?.[2] ?? 0, 'YXZ');
    const s = p.size.get(name);
    b.scale.set(s?.[0] ?? 1, s?.[1] ?? 1, s?.[2] ?? 1);
  }
  const hips = bones.get('hips')!;
  const r = rest.get('hips')!;
  hips.position.set(r[0] + p.shift[0], r[1] + p.shift[1], r[2] + p.shift[2]);
}

const sin = Math.sin;
const SIDES = [
  [1, 'L'],
  [-1, 'R'],
] as const;

/** How each one carries themselves: the same walk and run, in character. */
interface Gait3 {
  legs: number; // how long the stride is
  arms: number; // how much the arms swing
  bounce: number; // how far they bob
  roll: number; // side to side, like a waddle
  twist: number; // shoulders against hips
  lean: number; // forward (or back, chest out)
  pace: number; // steps against the usual
}
const EVEN: Gait3 = { legs: 0.6, arms: 0.55, bounce: 1.4, roll: 0.02, twist: 0.13, lean: 0.05, pace: 1 };
const STYLE: Record<Exclude<ModelName, 'sniffer'>, Gait3> = {
  leo: { ...EVEN, legs: 0.64, arms: 0.6, twist: 0.16 }, // light on his feet
  luna: { ...EVEN, arms: 0.3, roll: 0.11, twist: 0.24, lean: -0.03 }, // sways
  mittens: { ...EVEN, legs: 0.7, arms: 0.95, bounce: 3.4, roll: 0.06 }, // skips
  sammy: { ...EVEN, legs: 0.72, arms: 0.35, bounce: 0.8, lean: 0.2 }, // hurries, hunched
  prof: { ...EVEN, legs: 0.45, arms: 0.4, roll: 0.16, pace: 1.25 }, // waddles
  nightclaw: { ...EVEN, legs: 0.78, arms: 0.22, bounce: 0.5, twist: 0.2, lean: 0.12, pace: 0.8 }, // prowls
  watch: { ...EVEN, legs: 0.52, arms: 0.45, roll: 0.09 }, // plods
  sleepy: { ...EVEN, legs: 0.28, arms: 0.12, bounce: 0.5, roll: 0.13, lean: 0.14, pace: 1.2 }, // shuffles
  captain: { ...EVEN, legs: 0.8, arms: 0.85, bounce: 1.8, twist: 0.05, lean: -0.08, pace: 0.9 }, // marches
  robo: { ...EVEN, legs: 0.5, arms: 0.35, bounce: 0.6, roll: 0.05, twist: 0, lean: 0, pace: 1 }, // clanks
};

/** Works out the pose for a model at a moment. */
export function poseFor(name: ModelName, m: Move, t: number, p: Pose): void {
  if (name === 'sniffer') return dog(m, t, p);
  const heavy = name === 'watch' || name === 'sleepy' || name === 'captain' || name === 'robo';
  const cat = !heavy;
  const go = STYLE[name];
  let w = (m.phase ?? 0) * Math.PI * 2 * 0.75 * go.pace; // about three steps every two tiles
  if (name === 'robo') {
    // Clockwork: each joint clicks from place to place.
    const step = Math.PI / 4;
    const k = w / step;
    w = (Math.floor(k) + Math.min(1, (k % 1) * 2.2)) * step;
  }
  let tail = 0; // how hard the tail and the cape are swept back
  // Arms hang a little away from the body, bent.
  for (const [s, n] of SIDES) {
    p.add(`arm${n}`, 0.05, 0, s * 0.05);
    p.add(`fore${n}`, -0.35);
  }

  if (heavy) p.add('head', -0.12); // so their eyes show under the cap from above

  switch (m.gait) {
    case 'walk':
      stride(p, w, go.legs, go.arms);
      p.shift[1] += Math.abs(sin(w)) * go.bounce - 0.8;
      p.add('chest', go.lean, sin(w) * go.twist);
      p.add('hips', 0, 0, sin(w) * go.roll);
      p.add('head', -go.lean * 0.6, 0, -sin(w) * go.roll * 0.7);
      habits(name, p, w, t);
      tail = 0.3;
      break;
    case 'run':
      stride(p, w, go.legs * 0.6 + 0.55, go.arms * 0.7 + 0.6);
      p.shift[1] += Math.abs(sin(w)) * (2.6 + go.bounce) - 1;
      p.add('hips', 0.2 + go.lean * 0.5, 0, sin(w) * go.roll);
      p.add('chest', 0.18, sin(w) * (0.08 + go.twist));
      p.add('head', -0.28);
      for (const [, n] of SIDES) p.add(`fore${n}`, -0.9);
      tail = 1;
      break;
    case 'sneak': {
      // Low, on tiptoe, paws held up in front: the classic creep.
      stride(p, w, 0.6, 0);
      p.shift[1] -= 4.4 - Math.abs(sin(w)) * 1.2;
      p.add('hips', 0.3);
      p.add('chest', 0.32, sin(w) * 0.12);
      p.add('head', -0.5, sin(w * 0.5) * 0.2);
      for (const [s, n] of SIDES) {
        p.add(`leg${n}`, -0.75);
        p.add(`shin${n}`, 0.95);
        p.add(`foot${n}`, -0.2 + Math.max(0, sin(w) * -s) * 0.4);
        p.add(`arm${n}`, -0.95 + sin(w) * s * 0.35, 0, s * 0.1);
        p.add(`fore${n}`, -1.15);
        p.add(`ear${n}`, -0.15);
      }
      tail = 0.6;
      break;
    }
    case 'crawl': {
      // On all fours along the duct.
      p.shift[1] -= 8.5 - Math.abs(sin(w)) * 0.8;
      p.shift[2] -= 6;
      p.add('hips', 1.2, sin(w) * 0.08, sin(w) * 0.06);
      p.add('chest', 0.22);
      p.add('head', -1.25);
      for (const [s, n] of SIDES) {
        const k = sin(w + (s > 0 ? 0 : Math.PI));
        p.add(`leg${n}`, -1.75 + k * 0.4, 0, s * 0.12);
        p.add(`shin${n}`, 1.75 - k * 0.2);
        p.add(`arm${n}`, -1.5 - k * 0.5, 0, s * 0.12);
        p.add(`fore${n}`, 0.1);
        p.add(`ear${n}`, -0.3);
      }
      tail = -1.4;
      break;
    }
    case 'leap': {
      // Stretched out long on the way up, legs gathered to land.
      const k = m.leapT ?? 0.5;
      const land = Math.max(0, (k - 0.6) / 0.4);
      p.add('hips', 1.05 - land * 0.85);
      p.add('head', -0.75 + land * 0.5);
      for (const [s, n] of SIDES) {
        p.add(`arm${n}`, -2.5 + land * 1.1, 0, s * 0.15);
        p.add(`fore${n}`, 0.3);
        p.add(`leg${n}`, 0.55 - land * 1.6 + s * 0.2 * (1 - land));
        p.add(`shin${n}`, 0.25 + land * 1);
        p.add(`foot${n}`, 0.5 * (1 - land));
        p.add(`ear${n}`, -0.35);
      }
      p.shift[1] += 3 - land * 5;
      tail = 1.6;
      break;
    }
    case 'climb':
      for (const [s, n] of SIDES) {
        const k = sin(t * 16) * s;
        p.add(`arm${n}`, -2.7 + k * 0.45, 0, s * 0.1);
        p.add(`fore${n}`, -0.35 - k * 0.3);
        p.add(`leg${n}`, -0.75 - k * 0.6);
        p.add(`shin${n}`, 1.2 + k * 0.5);
      }
      p.add('head', -0.35);
      p.add('hips', 0, 0, sin(t * 16) * 0.06);
      break;
    default:
      idle(p, m, t, cat);
      if (!m.asleep && !m.off && !m.work && !m.duck) pastime(name, p, m, t);
  }

  if (m.work && m.work > 0 && !m.gait) work(p, m.job ?? 'pick', m.work, t);
  // A jump of surprise when something wakes or alarms them.
  if (!m.gait && m.since !== undefined && m.since < 0.5 && (m.mood === 'wary' || m.mood === 'angry')) {
    const k = sin((m.since / 0.5) * Math.PI);
    p.shift[1] += k * 7;
    p.add('chest', -0.2 * k);
    for (const [s, n] of SIDES) {
      p.add(`arm${n}`, -0.4 * k, 0, s * 1.1 * k);
      p.add(`leg${n}`, -0.35 * k, 0, s * 0.2 * k);
      p.add(`shin${n}`, 0.6 * k);
      p.add(`ear${n}`, 0, 0, s * 0.35 * k);
    }
  }
  if (m.duck) {
    p.shift[1] -= m.duck * 16;
    for (const [, n] of SIDES) {
      p.add(`leg${n}`, -1.5 * m.duck);
      p.add(`shin${n}`, 2.2 * m.duck);
      p.add(`ear${n}`, -0.6 * m.duck);
    }
    p.add('chest', 0.3 * m.duck);
  }

  // Secondary motion: the tail swishes, the cape follows, the sack sways, the eyes blink.
  const sway = m.gait ? sin(w) * 0.22 : sin(t * 1.7) * 0.2;
  for (let i = 0; i < 4; i++) {
    p.add(`tail${i}`, -tail * 0.13 + sin(t * 1.3 + i) * 0.05, sway * (0.5 + i * 0.35), 0);
    if (i < 3)
      p.add(
        `cape${i}`,
        (i ? 0.1 : 0.16) * Math.max(0, tail) * 1.7 +
          sin(t * 2.1 - i * 0.9) * (0.03 + 0.05 * Math.max(0, tail)),
        sway * 0.2,
      );
  }
  if (m.gait) p.add('sack', sin(w * 2) * 0.08, 0, sin(w) * 0.1);
  const load = m.load;
  if (load !== undefined) {
    const k = 0.5 + Math.min(1, load) * 0.68;
    p.size.set('sack', [k, k, k]);
  }
  const blink = !m.asleep && (t * 0.31 + (m.id.length % 3)) % 1 > 0.965;
  if (blink) p.size.set('eyes', [1, 0.12, 1]);
}

/** Legs and arms swinging in opposite pairs; `w` is the point in the stride. */
function stride(p: Pose, w: number, legs: number, arms: number): void {
  for (const [s, n] of SIDES) {
    const k = sin(w) * s;
    const lifted = Math.max(0, Math.cos(w) * s); // the leg swinging through bends at the knee
    p.add(`leg${n}`, k * legs - lifted * 0.3);
    p.add(`shin${n}`, lifted * legs * 1.5 + 0.08);
    p.add(`foot${n}`, -k * legs * 0.35);
    p.add(`arm${n}`, -k * arms);
    p.add(`fore${n}`, -Math.max(0, k) * arms * 0.5);
  }
}

/** What someone does with the rest of themselves while they walk. */
function habits(name: ModelName, p: Pose, w: number, t: number): void {
  switch (name) {
    case 'watch':
      // The torch stays up, sweeping the floor ahead.
      p.turn.set('armR', [-0.55, sin(t * 1.6) * 0.3, -0.05]);
      p.turn.set('foreR', [-0.75, 0, 0]);
      p.add('head', 0, sin(t * 1.6) * 0.25);
      break;
    case 'sleepy':
      p.add('head', 0.28 + sin(w) * 0.05, 0, sin(w * 0.5) * 0.12);
      p.size.set('eyes', [1, 0.45, 1]);
      break;
    case 'captain':
      // Eyes front, arms straight.
      for (const [, n] of SIDES) p.add(`fore${n}`, 0.28);
      break;
    case 'luna':
      for (const [s, n] of SIDES) p.add(`fore${n}`, 0.1, 0, s * 0.45);
      break;
    case 'nightclaw':
      p.add('armR', -0.3, 0, -0.18);
      p.add('foreR', -0.55 + sin(t * 3) * 0.1);
      break;
  }
}

/** A few seconds of something to do, every so often: 0 outside it, rising to 1 and back inside. */
function spell(t: number, every: number, from: number, long: number): number {
  const u = (((t % every) + every) % every) - from;
  if (u < 0 || u > long) return 0;
  return Math.min(1, Math.min(u, long - u) / 0.3);
}

/** What each one does while they wait. */
function pastime(name: ModelName, p: Pose, m: Move, t: number): void {
  if (m.mood === 'angry') {
    // Searching: leaning out to look one way, then the other.
    const look = sin(t * 2.2);
    p.add('head', 0.05, look * 0.75);
    p.add('chest', 0.06, look * 0.25);
    return;
  }
  if (m.mood) return;
  switch (name) {
    case 'leo': {
      // Straightens his bow tie; stretches.
      const tie = spell(t, 13, 5, 1.7);
      p.add('armR', -0.95 * tie, 0.55 * tie, 0);
      p.add('foreR', (-1.35 + sin(t * 16) * 0.08) * tie);
      p.add('head', -0.12 * tie, 0, sin(t * 8) * 0.05 * tie);
      const stretch = spell(t, 13, 10, 1.6);
      for (const [s, n] of SIDES) {
        p.add(`arm${n}`, -0.3 * stretch, 0, s * 1.7 * stretch);
        p.add(`fore${n}`, 0.2 * stretch, 0, s * 1.1 * stretch);
      }
      p.add('chest', -0.16 * stretch);
      break;
    }
    case 'watch': {
      // Sweeps the torch about; taps a foot.
      p.add('armR', -0.5, sin(t * 0.9) * 0.4);
      p.add('foreR', -0.4);
      p.add('footL', -Math.max(0, sin(t * 9)) * 0.35 * spell(t, 7, 3, 2));
      break;
    }
    case 'sleepy': {
      // Can barely stay up: nods, and now and then a great big yawn.
      p.size.set('eyes', [1, 0.5, 1]);
      p.add('head', 0.14 + Math.max(0, sin(t * 0.9)) * 0.2);
      const yawn = spell(t, 8, 4, 1.9);
      p.add('head', -0.45 * yawn);
      p.add('chest', -0.12 * yawn);
      for (const [s, n] of SIDES) {
        p.add(`arm${n}`, -0.2 * yawn, 0, s * 1.6 * yawn);
        p.add(`fore${n}`, 0, 0, s * 1 * yawn);
      }
      break;
    }
    case 'captain':
      // Hands behind his back, rocking on his heels.
      for (const [s, n] of SIDES) {
        p.add(`arm${n}`, 0.5, 0, -s * 0.05);
        p.add(`fore${n}`, 0.15, -s * 0.9, 0);
      }
      p.add('hips', sin(t * 1.8) * 0.05);
      p.add('chest', -0.1);
      break;
    case 'robo': {
      // The head turns in clicks, like a clock hand.
      const k = t * 0.8;
      const at = (n: number) => [0, 0.6, 0, -0.6][((n % 4) + 4) % 4];
      const n = Math.floor(k);
      p.add('head', 0, at(n) + (at(n + 1) - at(n)) * Math.min(1, (k - n) * 6));
      break;
    }
    case 'nightclaw': {
      // Flexes the claw.
      const k = spell(t, 6, 2, 1.8);
      p.add('armR', -0.75 * k, 0, -0.2 * k);
      p.add('foreR', (-0.9 + sin(t * 10) * 0.12) * k);
      p.add('head', 0.08 * k, -0.35 * k);
      break;
    }
    case 'mittens':
      // Bounces her yarn.
      p.add('foreR', -0.35 - Math.abs(sin(t * 5)) * 0.6);
      p.shift[1] += Math.abs(sin(t * 5)) * 1.2;
      break;
    case 'luna':
      p.add('hips', 0, 0, sin(t * 1.4) * 0.07);
      break;
    case 'prof':
      // Adjusts his goggles.
      p.add('armL', -1.7 * spell(t, 9, 4, 1.6), -0.3 * spell(t, 9, 4, 1.6));
      p.add('foreL', -1.2 * spell(t, 9, 4, 1.6));
      break;
  }
}

/** Something done with the paws. `left` runs from 1 (just started) to 0; it stays above 1 while a lock is open. */
function work(p: Pose, job: Job, left: number, t: number): void {
  const done = 1 - Math.min(1, left);
  const k = Math.min(1, left * 2.5);
  switch (job) {
    case 'pick':
      // Crouched over a lock: both paws busy, ears pricked, tail tip twitching.
      p.shift[1] -= 4 * k;
      p.add('hips', 0.18 * k);
      p.add('chest', 0.3 * k);
      p.add('head', 0.05 * k, sin(t * 5) * 0.08 * k, 0.16 * k);
      for (const [s, n] of SIDES) {
        p.add(`leg${n}`, -0.72 * k);
        p.add(`shin${n}`, 1 * k);
        p.add(`foot${n}`, -0.35 * k);
        p.add(`arm${n}`, (-1.15 + sin(t * 23 + s) * 0.12) * k, -s * 0.35 * k, 0);
        p.add(`fore${n}`, (-0.6 + sin(t * 31 * (s > 0 ? 1 : 0.8)) * 0.22) * k);
      }
      p.add('tail3', 0, sin(t * 14) * 0.4 * k);
      break;
    case 'grab': {
      // Reaches out, then swings it over his shoulder into the sack.
      const out = sin(Math.min(1, done / 0.5) * Math.PI);
      const over = sin(Math.max(0, (done - 0.4) / 0.6) * Math.PI);
      p.add('chest', 0.35 * out - 0.12 * over, -0.5 * over);
      p.add('armL', -1.5 * out, -0.2 * out);
      p.add('armR', -1.5 * out - 2.5 * over, 0.2 * out, -0.25 * over);
      p.add('foreR', 0.3 * out - 1.1 * over);
      p.add('sack', 0.25 * over);
      p.shift[1] += over * 1.5;
      break;
    }
    case 'smash': {
      // Winds up, and brings it down.
      const up = done < 0.35 ? done / 0.35 : Math.max(0, 1 - (done - 0.35) / 0.12);
      const down = done < 0.35 ? 0 : Math.max(0, 1 - Math.max(0, done - 0.47) / 0.53) * (1 - up);
      p.add('chest', -0.3 * up + 0.55 * down);
      for (const [, n] of SIDES) {
        p.add(`arm${n}`, -2.6 * up - 1 * down);
        p.add(`fore${n}`, -0.6 * up + 0.3 * down);
      }
      p.shift[1] += up * 3 - down * 3;
      break;
    }
    case 'press': {
      const out = sin(done * Math.PI);
      p.add('armR', -1.6 * out, 0.15 * out);
      p.add('foreR', 0.3 * out);
      p.add('chest', 0.1 * out, 0.2 * out);
      break;
    }
    case 'toss': {
      // Over the shoulder and away.
      const back = done < 0.35 ? done / 0.35 : Math.max(0, 1 - (done - 0.35) / 0.15);
      const thrown = done < 0.35 ? 0 : Math.max(0, 1 - (done - 0.35) / 0.65) * (1 - back);
      p.add('armR', -2.7 * back - 1.4 * thrown);
      p.add('foreR', -0.9 * back + 0.3 * thrown);
      p.add('armL', -0.7 * back);
      p.add('chest', -0.15 * back + 0.25 * thrown, -0.45 * back + 0.45 * thrown);
      p.add('legL', -0.4 * back);
      break;
    }
  }
}

/** Standing about: breathing, shifting weight, glancing around; or asleep, alarmed, caught. */
function idle(p: Pose, m: Move, t: number, cat: boolean): void {
  const breath = sin(t * 2.2);
  if (m.off) {
    p.add('chest', 0.42);
    p.add('head', 0.5, 0, 0.12);
    for (const [, n] of SIDES) p.add(`fore${n}`, 0.35);
    return;
  }
  if (m.asleep) {
    // Dozing on his feet, chin on his chest.
    p.add('chest', 0.16 + sin(t * 1.4) * 0.03);
    p.add('head', 0.42 + sin(t * 1.4) * 0.05, 0.12, 0.2);
    p.add('hips', 0, 0, 0.05);
    p.size.set('eyes', [1, 0.08, 1]);
    for (const [, n] of SIDES) p.add(`fore${n}`, 0.25);
    return;
  }
  p.add('chest', breath * 0.018, 0, sin(t * 0.8) * 0.02);
  p.shift[1] += breath * 0.25;
  if (m.mood === 'caught') {
    // Paws up. It's a fair cop.
    for (const [s, n] of SIDES) {
      p.add(`arm${n}`, -0.35, 0, s * 1.75);
      p.add(`fore${n}`, 0.2, 0, s * 1.15);
      p.add(`ear${n}`, -0.3, 0, -s * 0.5);
    }
    p.add('head', 0.1, sin(t * 2) * 0.1);
    return;
  }
  if (m.mood === 'gotcha') {
    // Got him: a pointing arm, and a laugh that shakes the belly.
    p.add('armL', -1.45, -0.15);
    p.add('foreL', 0.35);
    p.add('armR', 0.1, 0, -0.5);
    p.add('foreR', -1.1);
    p.add('chest', -0.12 + Math.abs(sin(t * 9)) * 0.07);
    p.add('head', -0.1);
    p.shift[1] += Math.abs(sin(t * 9)) * 1.1;
    return;
  }
  if (m.mood === 'won') {
    // Away clean: a leap and both fists up.
    const hop = Math.abs(sin(t * 6.5));
    p.shift[1] += hop * 7;
    for (const [s, n] of SIDES) {
      p.add(`arm${n}`, -0.35, 0, s * 1.75);
      p.add(`fore${n}`, 0.2, 0, s * (0.9 + hop * 0.4));
      p.add(`leg${n}`, -0.5 * hop, 0, s * 0.15);
      p.add(`shin${n}`, 0.9 * hop);
    }
    p.add('head', -0.2);
    return;
  }
  if (m.mood === 'proud') {
    // As on the title art: one fist up, the other on the sack.
    p.add('armL', -0.45, 0, 1.65);
    p.add('foreL', 0.2, 0, 1.2);
    p.add('armR', -0.35, 0.25, 0);
    p.add('foreR', -1.35);
    p.add('legL', 0, 0, 0.16);
    p.add('legR', 0, 0, -0.16);
    p.add('head', -0.05, sin(t * 0.7) * 0.18, 0.06);
    return;
  }
  const glance = sin(t * 0.55) * sin(t * 0.23 + 1);
  p.add('head', 0, glance * (m.mood === 'wary' ? 0.8 : 0.3), glance * 0.05);
  if (m.mood === 'angry') {
    p.add('chest', 0.14);
    for (const [s, n] of SIDES) {
      p.add(`arm${n}`, -0.35, 0, s * 0.3);
      p.add(`fore${n}`, -0.6);
    }
  }
  if (cat) {
    const flick = (t * 0.4) % 1 > 0.94 ? 0.3 : 0;
    p.add('earL', 0, 0, -flick);
    p.add('legL', -0.06, 0, 0.05);
    p.add('legR', 0.05, 0, -0.05);
  } else {
    p.add('legL', 0, 0, 0.06);
    p.add('legR', 0, 0, -0.06);
  }
}

/** The guard dog, on four legs. */
function dog(m: Move, t: number, p: Pose): void {
  const w = (m.phase ?? 0) * Math.PI * 2 * 0.9;
  const legs: [string, number][] = [
    ['FL', 0],
    ['BR', 0.35],
    ['FR', Math.PI],
    ['BL', Math.PI + 0.35],
  ];
  if (m.gait) {
    const k = m.gait === 'run' ? 0.95 : 0.6;
    for (const [n, off] of legs) {
      p.add(`leg${n}`, sin(w + off) * k);
      p.add(`shin${n}`, Math.max(0, Math.cos(w + off)) * k * 1.1);
    }
    p.shift[1] += Math.abs(sin(w)) * (m.gait === 'run' ? 3 : 1.2);
    p.add('hips', sin(w * 2) * 0.04, 0, sin(w) * 0.03);
    // Nose to the floor on patrol, up on the chase.
    if (m.gait === 'run') p.add('head', -0.1 - sin(w * 2) * 0.1);
    else p.add('head', 0.42 + sin(t * 9) * 0.03, sin(t * 2.4) * 0.3);
  } else if (m.asleep) {
    p.shift[1] -= 8;
    for (const [n] of legs) {
      p.add(`leg${n}`, n[0] === 'F' ? -1.2 : 1.2);
      p.add(`shin${n}`, n[0] === 'F' ? 0 : -0.4);
    }
    p.add('head', 0.5 + sin(t * 1.4) * 0.05);
    p.size.set('eyes', [1, 0.08, 1]);
    return;
  } else {
    // Nose down, sniffing about, or up and staring.
    const alert = !!m.mood;
    if (m.mood === 'angry' || m.mood === 'gotcha') {
      // Barking: the head snaps up and the front half hops.
      const bark = Math.max(0, sin(t * 11)) * (sin(t * 2.4) > -0.3 ? 1 : 0);
      p.add('head', -0.35 * bark);
      p.add('hips', -0.08 * bark);
      p.shift[1] += bark * 1.6;
    } else if (!m.mood && spell(t, 9, 4, 3)) {
      // Sits down for a moment.
      const k = spell(t, 9, 4, 3);
      p.add('hips', -0.5 * k);
      p.shift[1] -= 4 * k;
      for (const [n] of legs) {
        p.add(`leg${n}`, (n[0] === 'F' ? 0.5 : -0.75) * k);
        p.add(`shin${n}`, (n[0] === 'F' ? 0 : 1.1) * k);
      }
    }
    p.add('head', alert ? -0.12 : 0.22 + sin(t * 9) * 0.03, sin(t * 0.9) * (alert ? 0.15 : 0.45));
    p.shift[1] += sin(t * 2.4) * 0.25;
  }
  p.add('tail0', 0, sin(t * (m.mood === 'angry' ? 0 : 9)) * 0.45);
}
