// How the 3D characters move: works out every joint for a moment of a walk, a crawl, a lock being picked.
// Feet are placed on the floor first and the legs bent to reach them, so a planted foot stays planted while
// the weight passes over it. Turning a joint by +x swings what hangs from it backward (and tips what stands
// on it forward); +y turns it to its left.
import type { Bone } from 'three';
import type { Gait } from '../draw/types';
import type { ModelName } from './stage';
import { TILE } from './kit';
import type { Limb, Rig } from './rig';

/** What a character is doing right now. */
export interface Move {
  id: string; // changes when the pose should blend to a different one
  gait?: Gait;
  phase?: number; // tiles walked so far
  trip?: number; // tiles this whole walk is, so that it ends with both feet down
  leapT?: number; // 0..1 through a pounce
  work?: number; // 0..1: busy with a lock, a safe or a case
  duck?: number; // 0..1: how far into a crate
  asleep?: boolean;
  off?: boolean; // a robot with its power cut
  load?: number; // 0..1: how full the sack is (not set: the usual sack)
  vain?: boolean; // turns to face the camera when he has nothing to do
  mood?: '' | 'wary' | 'angry' | 'gotcha' | 'caught' | 'won' | 'proud';
  job?: Job; // what the work is
  since?: number; // seconds since the mood last changed, for the start of surprise
  pivot?: number; // steps taken so far while turning on the spot
  turning?: number; // 0..1: how fast they're turning on the spot
}
/** Kinds of work with the paws: a lock, taking something, breaking glass, a switch, a throw. */
export type Job = 'pick' | 'grab' | 'smash' | 'press' | 'toss';

export type R3 = [number, number, number];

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
  copy(): Pose {
    const o = new Pose();
    for (const [n, v] of this.turn) o.turn.set(n, [...v]);
    for (const [n, v] of this.size) o.size.set(n, [...v]);
    o.shift = [...this.shift];
    return o;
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
/** Puts a pose on a skeleton. */
export function applyPose(p: Pose, bones: Map<string, Bone>, rest: Map<string, R3>): void {
  for (const [name, b] of bones) {
    const t = p.turn.get(name);
    b.rotation.set(t?.[0] ?? 0, t?.[1] ?? 0, t?.[2] ?? 0, 'YXZ');
    const s = p.size.get(name);
    b.scale.set(s?.[0] ?? 1, s?.[1] ?? 1, s?.[2] ?? 1);
  }
  const shut = (p.size.get('eyes')?.[1] ?? 1) < 0.4;
  bones.get('lids')?.scale.setScalar(shut ? 1 : 0.001);
  if (shut) bones.get('eyes')?.scale.setScalar(0.001);
  const hips = bones.get('hips')!;
  const r = rest.get('hips')!;
  hips.position.set(r[0] + p.shift[0], r[1] + p.shift[1], r[2] + p.shift[2]);
}

const { sin, cos, PI, max, min, abs } = Math;
/** From the ankle to the ball of the foot, where it bends as it pushes off. */
const BALL = 5.5;
const SIDES = [
  [1, 'L'],
  [-1, 'R'],
] as const;
type Side = 'L' | 'R';

/** 0..1 as x goes from a to b, eased at both ends. */
function ease(a: number, b: number, x: number): number {
  const t = max(0, min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** Where a foot is (from under the hip) and how far its toes point down. */
interface Foot {
  x: number;
  y: number;
  z: number;
  pitch: number;
}

/** How somebody walks. Lengths are in the model's units, angles in radians. */
interface Gait3 {
  cycle: number; // tiles covered by a left and a right step
  duty: number; // the share of it that each foot is on the floor
  lift: number; // how high the foot comes through
  push: number; // how far the heel comes up behind
  strike: number; // how far the toes are up as the heel lands
  low: number; // how far the hips sink
  bob: number;
  sway: number; // the weight going from foot to foot
  hips: number; // the hips turning with the stride
  twist: number; // the shoulders turning against it
  roll: number; // the hips dropping on the free side
  lean: number;
  arms: number; // how far the arms swing
  elbow: number; // how bent they are
  narrow: number; // 1 = feet under the hips, 0 = one line
}
const WALK: Gait3 = {
  cycle: 0.92,
  duty: 0.61,
  lift: 2.6,
  push: 0.62,
  strike: 0.3,
  low: 1.7,
  bob: 0.65,
  sway: 1,
  hips: 0.13,
  twist: 0.12,
  roll: 0.045,
  lean: 0.05,
  arms: 0.36,
  elbow: 0.3,
  narrow: 0.62,
};
const RUN: Gait3 = {
  cycle: 1.42,
  duty: 0.37,
  lift: 7,
  push: 0.95,
  strike: 0.08,
  low: 3.2,
  bob: 1.5,
  sway: 0.5,
  hips: 0.2,
  twist: 0.2,
  roll: 0.04,
  lean: 0.24,
  arms: 0.72,
  elbow: 1.35,
  narrow: 0.4,
};
const SNEAK: Gait3 = {
  cycle: 0.86,
  duty: 0.68,
  lift: 5,
  push: 0.5,
  strike: -0.12,
  low: 6.2,
  bob: 0.35,
  sway: 1.3,
  hips: 0.12,
  twist: 0.08,
  roll: 0.02,
  lean: 0.34,
  arms: 0.16,
  elbow: 0.95,
  narrow: 0.55,
};
/** What sets each one's walk apart. Small differences: the same bodies, carried differently. */
const STYLE: Partial<Record<ModelName, Partial<Gait3>>> = {
  luna: { narrow: 0.15, hips: 0.2, roll: 0.075, sway: 1.3, arms: 0.26, lean: 0 },
  mittens: { bob: 0.95, arms: 0.44, lift: 3.2 },
  sammy: { lean: 0.15, arms: 0.2, low: 2.6, bob: 0.4 },
  prof: { cycle: 0.76, sway: 1.7, roll: 0.03, arms: 0.28, narrow: 0.95 },
  nightclaw: { cycle: 1.12, narrow: 0.25, bob: 0.35, lean: 0.1, arms: 0.2, low: 2.6, hips: 0.17 },
  watch: { cycle: 0.84, sway: 1.6, narrow: 0.9, arms: 0.28, hips: 0.09, twist: 0.08 },
  sleepy: {
    cycle: 0.62,
    lift: 1,
    push: 0.3,
    strike: 0.08,
    low: 2.4,
    sway: 1.9,
    arms: 0.1,
    lean: 0.12,
    narrow: 1,
  },
  captain: { cycle: 0.98, lean: -0.03, arms: 0.4, elbow: 0.2, sway: 0.8, narrow: 0.75 },
  robo: {
    cycle: 0.8,
    push: 0.2,
    strike: 0.05,
    twist: 0,
    hips: 0.05,
    roll: 0.02,
    lean: 0,
    arms: 0.2,
    narrow: 1,
    sway: 1.8,
  },
};
const HEAVY: ModelName[] = ['watch', 'sleepy', 'captain', 'robo'];

/** How far through the stride (0..1, left heel landing at 0) after so many tiles of a walk. */
function strideAt(m: Move, cycle: number): number {
  const phase = m.phase ?? 0;
  if (!m.trip) return phase / cycle;
  // Stretch or shorten the steps a little, so that a whole number of them ends the walk.
  return (phase / m.trip) * max(0.5, Math.round((m.trip / cycle) * 2) / 2);
}

/** Works out the pose for a model at a moment. */
export function poseFor(name: ModelName, rig: Rig, m: Move, t: number, p: Pose): void {
  if (name === 'sniffer') return dog(rig, m, t, p);
  if (name === 'nap') return nap(m, t, p);
  const heavy = HEAVY.includes(name);
  const style = STYLE[name] ?? {};
  const feet: Record<Side, Foot> = { L: flat(rig, 'L'), R: flat(rig, 'R') };
  let planted = true; // false in the air
  if (heavy) p.add('head', -0.1); // so their eyes show under the cap from above

  switch (m.gait) {
    case 'walk':
      stride(p, rig, { ...WALK, ...style }, m, feet);
      manner(name, p, t);
      break;
    case 'run':
      // Running evens out the differences: everyone leans and drives.
      stride(p, rig, { ...RUN, cycle: RUN.cycle * (heavy ? 0.88 : 1), narrow: heavy ? 0.8 : 0.4 }, m, feet);
      break;
    case 'sneak': {
      const w = stride(p, rig, SNEAK, m, feet);
      // Paws carried low in front, head level, ears turning to listen.
      for (const [s, n] of SIDES) {
        p.add(`arm${n}`, -0.5, 0, s * 0.06);
        p.add(`ear${n}`, -0.12 + 0.08 * sin(t * 1.1 + s));
      }
      p.add('head', 0, sin(w * PI) * 0.12);
      break;
    }
    case 'crawl':
      crawl(p, rig, strideAt(m, 0.5), feet);
      break;
    case 'leap':
      planted = false;
      leap(p, rig, m.leapT ?? 0.5);
      break;
    case 'climb':
      planted = false;
      climb(p, rig, t);
      break;
    default:
      stand(name, p, rig, m, t, feet);
  }

  if (m.work && m.work > 0 && !m.gait) work(p, rig, m.job ?? 'pick', m.work, t, feet);
  if (!m.gait && m.since !== undefined && m.since < 0.9 && (m.mood === 'wary' || m.mood === 'angry')) {
    // A start: the head comes up and the weight goes back, fast, then settles.
    const k = ease(0, 0.09, m.since) * (1 - ease(0.2, 0.9, m.since));
    p.shift[1] -= 1.6 * k;
    p.shift[2] -= 2 * k;
    p.add('chest', -0.16 * k);
    p.add('head', -0.06 * k);
    for (const [s, n] of SIDES) {
      p.add(`arm${n}`, -0.35 * k, 0, s * 0.16 * k);
      p.add(`fore${n}`, -0.6 * k);
      p.add(`ear${n}`, 0.12 * k);
    }
  }
  if (m.duck) {
    p.shift[1] -= m.duck * 15;
    p.add('hips', 0.3 * m.duck);
    p.add('chest', 0.45 * m.duck);
    for (const [, n] of SIDES) p.add(`ear${n}`, -0.5 * m.duck);
  }
  if (planted) for (const [, n] of SIDES) plant(p, rig, n, feet[n]);
  if ((name === 'watch' || (name === 'captain' && m.gait)) && !m.asleep) levelTorch(p);
  extras(p, m, t);
}

/** Keeps the torch pointing at the floor ahead, however the arm is held. */
function levelTorch(p: Pose): void {
  const up = ['hips', 'chest', 'armR', 'foreR'].reduce((sum, b) => sum + (p.turn.get(b)?.[0] ?? 0), 0);
  p.turn.set('handR', [0.16 - up, 0, 0]);
}

/** The rest of them: a slow tail, the sack's size, blinking. (How things trail behind is in follow.ts.) */
function extras(p: Pose, m: Move, t: number): void {
  for (let i = 0; i < 4; i++)
    p.add(`tail${i}`, sin(t * 0.7 + i * 0.5) * 0.03, sin(t * 0.9 - i * 0.7) * 0.07 * (1 + i * 0.4));
  if (m.load !== undefined) {
    const k = 0.5 + min(1, m.load) * 0.68;
    p.size.set('sack', [k, k, k]);
  }
  // A blink every few seconds, never quite on the beat.
  if (!m.asleep && !m.off && !p.size.has('eyes')) {
    const every = 3.7 + sin(Math.floor(t / 3.7) * 12.9) * 0.9;
    const at = t % every;
    if (at < 0.16) p.size.set('eyes', [1, 1 - 0.9 * sin((at / 0.16) * PI), 1]);
  }
}

/** A foot at rest under its hip. */
function flat(rig: Rig, n: Side): Foot {
  const r = rig.rest(`foot${n}`);
  return { x: r.x, y: 0, z: 0, pitch: 0 };
}
/** Bends a leg so that its foot is where it should be, whatever the hips are doing. */
function plant(p: Pose, rig: Rig, n: Side, f: Foot): void {
  const r = rig.rest(`foot${n}`);
  const leg: Limb = [`leg${n}`, `shin${n}`, `foot${n}`];
  rig.reach(p, leg, [f.x, r.y + f.y, r.z + f.z], 1);
  const over = ['hips', leg[0], leg[1]].reduce((sum, b) => sum + (p.turn.get(b)?.[0] ?? 0), 0);
  p.turn.set(leg[2], [f.pitch - over, 0, 0]);
}
/** Puts a paw on a spot, part of the way (k). */
export function hand(p: Pose, rig: Rig, n: Side, to: R3, k: number): void {
  rig.reach(p, [`arm${n}`, `fore${n}`, `hand${n}`], to, -1, k);
}

/** One foot's place at `u` (0..1) through its own step: on the floor, then swinging through. */
function footAt(u: number, g: Gait3, long: number): Omit<Foot, 'x'> {
  const heel = (h: number) => ({ y: BALL * sin(h), z: BALL * (1 - cos(h)) });
  if (u < g.duty) {
    // On the floor it goes back exactly as fast as the body goes forward. The heel comes up at the end.
    const s = u / g.duty;
    const up = ease(0.52, 1.1, s) * g.push;
    const off = heel(up);
    const toes = g.strike * (1 - ease(0, 0.2, s));
    return { z: long * (0.5 - s) + off.z, y: off.y, pitch: up - toes };
  }
  const q = (u - g.duty) / (1 - g.duty);
  const up = ease(0.52, 1.1, 1) * g.push;
  const from = heel(up);
  // It leaves and lands moving with the floor, so there's no jerk at either end.
  const v = (-long / g.duty) * (1 - g.duty) * 0.55;
  const h = q * q * (3 - 2 * q);
  const z0 = -long / 2 + from.z;
  const z = z0 + (long / 2 - z0) * h + v * (q * (1 - q) * (1 - q)) + v * (q * q * (q - 1));
  return {
    z,
    y: from.y * (1 - ease(0, 0.6, q)) + g.lift * sin(PI * min(1, q * 1.08) ** 0.85),
    pitch: up * (1 - ease(0.05, 0.6, q)) - g.strike * ease(0.45, 0.95, q),
  };
}

/** A walk, a run or a creep. Returns how far through the stride they are. */
function stride(p: Pose, rig: Rig, g: Gait3, m: Move, feet: Record<Side, Foot>): number {
  const w = strideAt(m, g.cycle);
  const leg = rig.rest('legL').y - rig.rest('footL').y;
  const long = min(g.cycle * g.duty * TILE, leg * 1.5);
  const a = w * PI * 2;
  const running = g.duty < 0.5;
  // Walking, the body is highest over a straight leg; running, it is lowest over a bent one.
  p.shift[1] -= g.low + g.bob * cos(2 * (running ? a - g.duty * PI : a));
  p.shift[0] += g.sway * sin(a);
  const turn = -g.hips * cos(a);
  const against = g.twist * cos(a - 0.25) - turn;
  const roll = g.roll * sin(a);
  p.add('hips', g.lean * 0.45, turn, roll);
  p.add('chest', g.lean * 0.55, against, -roll * 1.4);
  // The head stays level and looks where they're going, whatever the body does.
  p.add('head', -g.lean * 0.85, -turn - against, roll * 0.4);
  for (const [s, n] of SIDES) {
    const u = (((w + (s > 0 ? 0 : 0.5)) % 1) + 1) % 1;
    const f = footAt(u, g, long);
    feet[n] = { ...f, x: feet[n].x * g.narrow };
    // Arms swing against the legs; the forearm follows a moment after the shoulder.
    const back = cos(a - 0.2) * s;
    const late = cos(a - 0.75) * s;
    p.add(`arm${n}`, back * g.arms + 0.04, 0, s * 0.03);
    p.add(`fore${n}`, -g.elbow - max(-0.6, -late) * g.arms * 0.45);
  }
  return w;
}

/** What somebody does with their hands and head as they walk. */
function manner(name: ModelName, p: Pose, t: number): void {
  switch (name) {
    case 'watch':
      // The torch stays up and level, sweeping slowly; he looks where it points.
      p.turn.set('armR', [-0.42, sin(t * 0.9) * 0.16, -0.05]);
      p.turn.set('foreR', [-0.85, 0, 0]);
      p.add('head', 0, sin(t * 0.9 - 0.3) * 0.2);
      break;
    case 'sleepy':
      p.add('head', 0.2, 0, 0.05 * sin(t * 0.8));
      p.size.set('eyes', [1, 0.5, 1]);
      break;
    case 'captain':
      p.add('chest', -0.05);
      break;
    case 'nightclaw':
      p.add('armR', -0.12, 0, -0.1);
      p.add('foreR', -0.35);
      break;
  }
}

/** On all fours along a duct: opposite hand and knee together. */
function crawl(p: Pose, rig: Rig, w: number, feet: Record<Side, Foot>): void {
  const a = w * PI * 2;
  const hipY = rig.rest('hips').y;
  const low = hipY * 0.56;
  p.shift = [0.8 * sin(a), low - hipY + 0.4 * cos(2 * a), -11];
  p.add('hips', 1.22, 0.07 * cos(a), 0.05 * sin(a));
  p.add('chest', 0.24, -0.09 * cos(a), -0.05 * sin(a));
  p.add('head', -1.22, 0.05 * cos(a));
  const g = { ...WALK, duty: 0.64, push: 0.3, strike: 0, lift: 2 };
  const long = 0.5 * g.duty * TILE;
  for (const [s, n] of SIDES) {
    const u = (((w + (s > 0 ? 0 : 0.5)) % 1) + 1) % 1;
    const f = footAt(u, g, long);
    feet[n] = { x: feet[n].x * 1.15, y: f.y, z: f.z - 19, pitch: 0.95 };
    const h = footAt((u + 0.5) % 1, g, long);
    const from = rig.where(p, `arm${n}`);
    hand(p, rig, n, [from.x * 0.9, 3 + h.y, from.z + h.z + 1], 1);
    p.add(`hand${n}`, -1.1);
    p.add(`ear${n}`, -0.25);
  }
}

/** Poses to pass through at set moments, eased from one to the next. */
function through(p: Pose, k: number, keys: [number, (q: Pose) => void][]): void {
  let i = 0;
  while (i < keys.length - 2 && k > keys[i + 1][0]) i++;
  const q = new Pose();
  keys[i][1](q);
  const r = new Pose();
  keys[i + 1][1](r);
  q.blend(r, ease(keys[i][0], keys[i + 1][0], k));
  for (const [b, v] of q.turn) p.add(b, ...v);
  p.shift = p.shift.map((v, j) => v + q.shift[j]) as R3;
}

/** A pounce: gather, spring, tuck, reach for the floor, and take the landing in the knees. */
function leap(p: Pose, rig: Rig, k: number): void {
  const crouch = (deep: number) => (q: Pose) => {
    q.shift = [0, -10 * deep, -1.5 * deep];
    q.add('hips', 0.5 * deep);
    q.add('chest', 0.4 * deep);
    q.add('head', -0.75 * deep);
    for (const [s, n] of SIDES) {
      q.add(`arm${n}`, 0.75 * deep, 0, s * 0.12);
      q.add(`fore${n}`, -0.35);
      q.add(`ear${n}`, -0.2 * deep);
      plant(q, rig, n, flat(rig, n));
    }
  };
  const air =
    (hips: number, legs: [number, number], shins: [number, number], arms: number, elbow: number) =>
    (q: Pose) => {
      q.add('hips', hips);
      q.add('chest', 0.12);
      q.add('head', -hips * 0.8);
      SIDES.forEach(([s, n], i) => {
        q.add(`leg${n}`, legs[i] - hips * 0.4);
        q.add(`shin${n}`, shins[i]);
        q.add(`foot${n}`, 0.45);
        q.add(`arm${n}`, arms + i * 0.18, 0, s * 0.14);
        q.add(`fore${n}`, elbow);
        q.add(`ear${n}`, -0.3);
      });
    };
  through(p, k, [
    [0, crouch(0.05)],
    [0.17, crouch(1)],
    [0.3, air(0.62, [0.5, 0.15], [0.15, 0.7], -1.7, -0.3)],
    [0.52, air(0.5, [-0.75, -0.35], [1.5, 1.35], -1.25, -0.6)],
    [0.78, air(0.12, [-0.75, -0.55], [0.45, 0.4], -0.75, -0.45)],
    [0.88, crouch(0.9)],
    [1, crouch(0.15)],
  ]);
}

/** Up a ladder: a hand and the opposite foot at a time. */
function climb(p: Pose, rig: Rig, t: number): void {
  const w = t * 1.7;
  const a = w * PI * 2;
  p.shift = [0.9 * sin(a), 0, -2];
  p.add('hips', 0.06, 0, 0.05 * sin(a));
  p.add('chest', 0.04, 0, -0.08 * sin(a));
  p.add('head', -0.3);
  const top = rig.rest('armL').y;
  for (const [s, n] of SIDES) {
    // Hold and pull down, then let go and reach up.
    const rung = (u: number) => {
      const q = ((u % 1) + 1) % 1;
      return q < 0.65 ? 0.5 - q / 0.65 : -0.5 + ease(0.65, 1, q);
    };
    const free = (u: number) => sin(PI * max(0, ((((u % 1) + 1) % 1) - 0.65) / 0.35));
    const u = w + (s > 0 ? 0 : 0.5);
    hand(p, rig, n, [s * 6, top + 6 + rung(u) * 11, 9 - free(u) * 2.5], 1);
    plant(p, rig, n, { x: s * 4.5, y: 7 + rung(u + 0.5) * 9, z: 6 - free(u + 0.5) * 3, pitch: 0.1 });
  }
}

/** A few seconds of something to do, every so often: 0 outside it, rising to 1 and back inside. */
function spell(t: number, every: number, from: number, long: number, soft = 0.6): number {
  const u = (((t % every) + every) % every) - from;
  if (u < 0 || u > long) return 0;
  return ease(0, soft, min(u, long - u));
}
/** A slow look about: held one way, then the other, rather than swinging to and fro. */
function gaze(t: number, every: number): number {
  const at = (n: number) => sin(n * 7.3) * 0.7 + sin(n * 3.1) * 0.3;
  const n = Math.floor(t / every);
  return at(n) + (at(n + 1) - at(n)) * ease(0, 0.16, t / every - n);
}

/** Standing: weight on one leg and then the other, breathing, looking about; or asleep, alarmed, caught. */
function stand(name: ModelName, p: Pose, rig: Rig, m: Move, t: number, feet: Record<Side, Foot>): void {
  const breath = sin(t * 1.7);
  const wide = name === 'robo' ? 1 : 1.15;
  for (const [s, n] of SIDES) {
    feet[n].x *= wide;
    feet[n].z = s * 1.3;
    p.add(`arm${n}`, 0.03, 0, s * 0.05);
    p.add(`fore${n}`, -0.22);
  }
  if (m.off) {
    // Powered down: everything hangs.
    p.shift[1] -= 1.5;
    p.add('chest', 0.32);
    p.add('head', 0.42, 0, 0.05);
    for (const [, n] of SIDES) p.add(`fore${n}`, 0.18);
    return;
  }
  if (m.asleep) {
    const slow = sin(t * 1.1);
    p.shift[1] -= 1.6;
    p.add('chest', 0.16 + slow * 0.025);
    p.add('head', 0.42 + slow * 0.03, 0.08, 0.13);
    p.size.set('eyes', [1, 0.08, 1]);
    for (const [, n] of SIDES) p.add(`fore${n}`, 0.12);
    return;
  }
  // Turning on the spot, the feet pick up in turn rather than swivelling.
  const pivot = (m.pivot ?? 0) * PI;
  const step = min(1, m.turning ?? 0) * 2.6;
  feet.L.y = max(0, sin(pivot)) * step;
  feet.R.y = max(0, -sin(pivot)) * step;

  const tense = !!m.mood && m.mood !== 'proud' && m.mood !== 'won';
  const weight = name === 'robo' ? 0 : tense ? 0.25 : gaze(t * 0.9 + 3, 4.6);
  p.shift[0] += weight * 2;
  p.shift[1] -= 0.5 + breath * 0.12;
  p.add('hips', 0, 0, weight * 0.045);
  p.add('chest', breath * 0.014, 0, -weight * 0.06);
  for (const [s, n] of SIDES) p.add(`arm${n}`, 0, 0, s * (breath * 0.012 + 0.012));
  const top = rig.rest('armL').y;

  switch (m.mood) {
    case 'caught': {
      // Paws up to the shoulders, weight back. It's a fair cop.
      p.shift[2] -= 1;
      p.add('chest', -0.05);
      p.add('head', 0.12, sin(t * 0.7) * 0.07);
      const k = ease(0, 0.45, m.since ?? 1);
      for (const [s, n] of SIDES) {
        hand(p, rig, n, [s * 14.5, top + 5 + breath * 0.2, 7], k);
        p.add(`hand${n}`, -1.2 * k);
        p.add(`ear${n}`, -0.25 * k, 0, -s * 0.25 * k);
      }
      return;
    }
    case 'gotcha':
      // A firm point, the other fist on his hip.
      p.add('hips', 0.04);
      p.add('chest', 0.06, -0.12);
      p.add('head', -0.03, 0.1);
      hand(p, rig, 'L', [6, top - 1, 21], ease(0, 0.3, m.since ?? 1));
      if (name !== 'watch') hand(p, rig, 'R', [-11, rig.rest('hips').y + 4, 2], 1);
      return;
    case 'won': {
      // A fist drawn in, and a look back over the shoulder.
      const k = ease(0.1, 0.5, m.since ?? 1);
      p.add('head', -0.1 * k, 0.25 * k * sin(t * 0.8));
      p.add('chest', -0.07 * k);
      hand(p, rig, 'L', [8, top + 7 + sin(t * 2.2) * 0.8, 10], k);
      hand(p, rig, 'R', [-5.5, top - 9, 6.5], k);
      return;
    }
    case 'proud':
      // One hand on the strap of his bag, the other easy at his side.
      p.add('chest', -0.04, 0.05);
      p.add('head', -0.05, gaze(t, 3.8) * 0.3, 0.03);
      hand(p, rig, 'R', [-5.5, top - 9 + breath * 0.15, 6.5], 1);
      return;
    case 'angry':
      // Searching: knees soft, leaning in, looking hard one way and then the other.
      p.shift[1] -= 1.6;
      p.add('hips', 0.06);
      p.add('chest', 0.12, gaze(t, 1.3) * 0.22);
      p.add('head', -0.1, gaze(t, 1.3) * 0.6);
      for (const [s, n] of SIDES) {
        p.add(`arm${n}`, -0.18, 0, s * 0.1);
        p.add(`fore${n}`, -0.5);
      }
      return;
    case 'wary':
      p.add('chest', 0.04, gaze(t, 1.7) * 0.12);
      p.add('head', -0.03, gaze(t, 1.7) * 0.55);
      if (name === 'watch') torchUp(p);
      return;
  }
  p.add('head', 0, gaze(t, 3.1) * 0.35, gaze(t, 3.1) * 0.03);
  p.add('earL', 0, 0, -0.16 * spell(t, 5.3, 2, 0.3, 0.12));
  pastime(name, p, rig, t);
}
function torchUp(p: Pose): void {
  p.add('armR', -0.4);
  p.add('foreR', -0.6);
}

/** Small things each one does while they wait. */
function pastime(name: ModelName, p: Pose, rig: Rig, t: number): void {
  const top = rig.rest('armL').y;
  const hip = rig.rest('hips').y;
  switch (name) {
    case 'leo': {
      // Straightens his bow tie.
      const k = spell(t, 14, 6, 2.2);
      hand(p, rig, 'R', [-2.5 + sin(t * 5) * 0.4 * k, top + 1.5, 10.5], k);
      p.add('head', -0.08 * k, 0, 0.04 * k);
      break;
    }
    case 'watch':
      torchUp(p);
      p.add('armR', 0, gaze(t, 2.6) * 0.25);
      break;
    case 'sleepy': {
      // Nods, and catches himself.
      const u = (t % 5) / 5;
      p.size.set('eyes', [1, 0.5 - 0.3 * ease(0.2, 0.75, u) * (1 - ease(0.8, 0.86, u)), 1]);
      p.add('head', 0.1 + 0.32 * ease(0.2, 0.78, u) * (1 - ease(0.8, 0.9, u)));
      p.add('chest', 0.08);
      break;
    }
    case 'captain':
      // Hands behind his back.
      for (const [s, n] of SIDES) hand(p, rig, n, [s * 3, hip + 5, -12], 1);
      p.add('chest', -0.05);
      break;
    case 'nightclaw': {
      // Raises the claw and looks it over.
      const k = spell(t, 9, 4, 2.6);
      hand(p, rig, 'R', [-9, top - 3, 12], k);
      p.add('head', 0.1 * k, -0.3 * k);
      break;
    }
    case 'mittens':
      p.add('foreR', -0.35);
      break;
    case 'prof': {
      const k = spell(t, 11, 5, 1.9);
      hand(p, rig, 'L', [6, rig.rest('eyes').y + 5, 11], k);
      break;
    }
  }
}

/** Something done with the paws. `left` runs from 1 (just started) to 0; it stays above 1 while a lock is open. */
function work(p: Pose, rig: Rig, job: Job, left: number, t: number, feet: Record<Side, Foot>): void {
  const done = 1 - min(1, left);
  const top = rig.rest('armL').y;
  const hip = rig.rest('hips').y;
  switch (job) {
    case 'pick': {
      // Down at the lock's height, one paw holding and the other feeling for the pin. Fine movements, with pauses.
      const k = ease(0, 0.4, left);
      p.shift[1] -= 8 * k;
      p.shift[2] -= 2 * k;
      p.add('hips', 0.28 * k);
      p.add('chest', 0.24 * k);
      p.add('head', -0.12 * k, 0, (0.09 + sin(t * 0.7) * 0.03) * k);
      feet.L.z = 6 * k;
      feet.R.z = -7 * k;
      feet.R.y = BALL * sin(0.6 * k);
      feet.R.pitch = 0.6 * k;
      const feel = sin(t * 7) * sin(t * 1.3) * 0.5 + sin(t * 2.1) * 0.35;
      hand(p, rig, 'L', [3.2, hip + 4, 15], k);
      hand(p, rig, 'R', [-2.4 + feel * 0.7, hip + 5.4 + feel * 0.5, 15.5], k);
      break;
    }
    case 'grab': {
      // Reaches, closes on it, brings it in and passes it back to the sack.
      const out = ease(0, 0.28, done) * (1 - ease(0.42, 0.68, done));
      const back = ease(0.5, 0.78, done) * (1 - ease(0.84, 1, done));
      p.shift[2] += 2 * out;
      p.shift[1] -= 1.5 * out;
      p.add('hips', 0.1 * out);
      p.add('chest', 0.24 * out, -0.35 * back);
      p.add('head', 0, -0.25 * back);
      hand(p, rig, 'L', [4, top - 7, 18], out);
      hand(p, rig, 'R', [-3, top - 6, 19], out);
      hand(p, rig, 'R', [-9, top + 3, -4], back);
      break;
    }
    case 'smash': {
      // One short hard blow with the elbow behind it, and a look away from the glass.
      const up = ease(0, 0.3, done) * (1 - ease(0.32, 0.42, done));
      const hit = ease(0.32, 0.42, done) * (1 - ease(0.55, 1, done));
      p.shift[2] += -1.5 * up + 3 * hit;
      p.shift[1] -= 1 * up + 2 * hit;
      p.add('chest', -0.06 * up + 0.24 * hit, -0.45 * up + 0.35 * hit);
      p.add('head', 0.08 * hit, 0.3 * up - 0.6 * hit);
      hand(p, rig, 'R', [-9, top + 6, -1], up);
      hand(p, rig, 'R', [-2, top - 7, 18], hit);
      hand(p, rig, 'L', [6, top + 6, 9], hit * 0.8);
      break;
    }
    case 'press': {
      const out = ease(0, 0.35, done) * (1 - ease(0.6, 1, done));
      p.shift[2] += 1.5 * out;
      p.add('chest', 0.06 * out, 0.16 * out);
      hand(p, rig, 'R', [-4, top + 1, 19], out);
      break;
    }
    case 'toss': {
      // Underarm, low and quiet, following through.
      const back = ease(0, 0.3, done) * (1 - ease(0.34, 0.5, done));
      const out = ease(0.34, 0.5, done) * (1 - ease(0.65, 1, done));
      p.shift[1] -= 2.5 * back + 0.5 * out;
      p.shift[2] += -1 * back + 2 * out;
      p.add('chest', 0.14 * back, -0.3 * back + 0.25 * out);
      hand(p, rig, 'R', [-12, hip + 6, -11], back);
      hand(p, rig, 'R', [-6, top + 2, 19], out);
      feet.L.z = 5 * max(back, out);
      break;
    }
  }
}

/** The guard dog, on four legs. */
function dog(rig: Rig, m: Move, t: number, p: Pose): void {
  type Leg = 'FL' | 'FR' | 'BL' | 'BR';
  const legs: Leg[] = ['FL', 'FR', 'BL', 'BR'];
  const at: Record<Leg, Omit<Foot, 'x'>> = {
    FL: { y: 0, z: 0, pitch: 0 },
    FR: { y: 0, z: 0, pitch: 0 },
    BL: { y: 0, z: 0, pitch: 0 },
    BR: { y: 0, z: 0, pitch: 0 },
  };
  if (m.gait) {
    const run = m.gait === 'run';
    // A walk puts the feet down one by one, back then front; a run drives off both hind legs.
    const when: Record<Leg, number> = run
      ? { BL: 0, BR: 0.12, FL: 0.48, FR: 0.6 }
      : { BL: 0, FL: 0.25, BR: 0.5, FR: 0.75 };
    const g: Gait3 = run
      ? { ...RUN, cycle: 1.45, duty: 0.3, lift: 5.5, push: 0.5 }
      : { ...WALK, cycle: 0.72, duty: 0.63, lift: 2.4, push: 0.35, strike: 0.05 };
    const w = strideAt(m, g.cycle);
    const a = w * PI * 2;
    const long = min(g.duty * g.cycle * TILE, 27);
    for (const n of legs) at[n] = footAt((((w - when[n]) % 1) + 1) % 1, g, long);
    if (run) {
      p.shift[1] -= 1.8 - 1.8 * sin(a - 0.9);
      p.add('hips', 0.12 * sin(a + 0.5));
      p.add('head', -0.05 - 0.09 * sin(a + 0.2));
    } else {
      p.shift[1] -= 1 + 0.3 * cos(2 * a);
      p.shift[0] += 0.7 * sin(a);
      p.add('hips', 0, 0.04 * cos(a), 0.03 * sin(a));
      // Nose to the floor on patrol, casting slowly from side to side.
      p.add('head', 0.36 + 0.03 * sin(2 * a), sin(t * 1.2) * 0.22);
    }
  } else if (m.asleep) {
    // Curled down on his belly.
    p.shift[1] -= 12;
    for (const n of legs) at[n] = { y: 0, z: n[0] === 'F' ? 9 : 7, pitch: 0 };
    p.add('head', 0.42 + sin(t * 1.1) * 0.03, 0.15);
    p.size.set('eyes', [1, 0.08, 1]);
  } else {
    const step = min(1, m.turning ?? 0) * 2;
    legs.forEach((n, i) => (at[n].y = max(0, sin((m.pivot ?? 0) * PI + i * 1.6)) * step));
    p.shift[1] -= 0.6 + sin(t * 2) * 0.15;
    if (m.mood === 'angry' || m.mood === 'gotcha') {
      // Barking: two short ones, then a stare.
      const u = t % 1.7;
      const bark = [0, 0.38].reduce((v, s) => v + max(0, 1 - abs(u - s - 0.09) / 0.09), 0);
      p.shift[2] += 1.2 + bark * 0.6;
      p.add('hips', 0.05 - bark * 0.03);
      p.add('head', -0.06 - bark * 0.16);
    } else if (m.mood) p.add('head', -0.1, gaze(t, 1.6) * 0.3);
    else {
      const sit = spell(t, 12, 5, 4.5, 0.9);
      p.add('hips', -0.42 * sit);
      p.shift[1] -= 4.5 * sit;
      p.shift[2] -= 1 * sit;
      for (const n of ['BL', 'BR'] as const) at[n].z = 5 * sit;
      p.add('head', 0.2 + 0.2 * sit, gaze(t, 2.2) * 0.4);
    }
  }
  for (const n of legs) {
    const r = rig.rest(`paw${n}`);
    // Front legs fold at the elbow, back legs at the knee.
    rig.reach(
      p,
      [`leg${n}`, `shin${n}`, `paw${n}`],
      [r.x, r.y + at[n].y, r.z + at[n].z],
      n[0] === 'F' ? -1 : 1,
    );
    const over = ['hips', `leg${n}`, `shin${n}`].reduce((sum, b) => sum + (p.turn.get(b)?.[0] ?? 0), 0);
    p.turn.set(`paw${n}`, [at[n].pitch - over, 0, 0]);
  }
  p.add('tail0', m.gait === 'run' ? -0.5 : 0, sin(t * (m.mood ? 1.5 : 4)) * (m.mood ? 0.08 : 0.25));
  if (!m.asleep && t % 4.1 < 0.14) p.size.set('eyes', [1, 0.15, 1]);
}

/** Leo at home, curled up on his cushion: breathing, and now and then an ear. */
function nap(m: Move, t: number, p: Pose): void {
  const breath = sin(t * 1.5);
  p.size.set('body', [1 + breath * 0.012, 1 + breath * 0.03, 1 + breath * 0.012]);
  p.add('head', 0, breath * 0.008, 0.1);
  if (m.asleep) p.size.set('eyes', [1, 0.08, 1]);
  p.add('tail0', 0, 0.05 * sin(t * 0.6));
}
