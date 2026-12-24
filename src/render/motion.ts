// How the painted characters move: works out where every joint of a painting goes for a moment of a walk, a
// pounce, a lock being picked. Feet are placed on the floor first and the legs bent to reach them,
// so a planted foot stays planted while the weight passes over it.
import type { Actor, Gait } from './draw/types';
import { TILE_W } from './iso';
import { PUPPETS, type PuppetData, type PuppetName } from './cast';

type Point = [number, number];
type LegName = 'front' | 'back' | 'near_front' | 'near_back';

/** What a character is doing right now. */
export interface Act {
  gait?: Gait;
  asleep?: boolean;
  off?: boolean; // a robot with its power cut
  hide?: number; // 0..1: how far into a crate
  mood?: Mood;
}
export type Mood = '' | 'wary' | 'angry' | 'gotcha' | 'caught' | 'won';

const { sin, cos, PI, max, min, abs, hypot, atan2 } = Math;
const RAD = PI / 180;
/** The side of a tile, measured on the floor in screen pixels. */
export const TILE = TILE_W / Math.SQRT2;

/** The way somebody is heading, seen from the camera. The paintings head left. */
export interface Heading {
  side: number; // how much of a step on the floor goes sideways on screen (0..1)
  near: number; // and how much comes toward the camera (1) or goes away from it (-1)
}
/** Straight across the screen. */
const ACROSS: Heading = { side: 1, near: 0 };
/** On screen the floor is half as deep as it is wide. */
const DEPTH = 0.5;

/** How somebody walks. Lengths are shares of the leg. */
interface Walk {
  duty: number; // the share of a stride that each foot is on the floor
  reach: number; // how far ahead the foot lands
  lift: number;
  push: number; // degrees the heel comes up behind
  strike: number; // degrees the toes are up as the heel lands
  low: number; // how far the hips sink
  bob: number;
  lean: number; // radians
  arms: number;
  twist: number; // how far the shoulders turn against the hips (radians)
  bounce: number; // how much what they carry swings
}
const WALK: Walk = {
  duty: 0.6,
  reach: 0.4,
  lift: 0.12,
  push: 42,
  strike: 14,
  low: 0.07,
  bob: 0.03,
  lean: 0.03,
  arms: 1,
  twist: 0.24,
  bounce: 0.03,
};
const RUN: Walk = {
  duty: 0.42,
  reach: 0.55,
  lift: 0.26,
  push: 62,
  strike: 8,
  low: 0.12,
  bob: 0.06,
  lean: 0.2,
  arms: 1.7,
  twist: 0.36,
  bounce: 0.06,
};
const SNEAK: Walk = {
  duty: 0.66,
  reach: 0.42,
  lift: 0.13,
  push: 34,
  strike: 4,
  low: 0.24,
  bob: 0.015,
  lean: 0.24,
  arms: 0.6,
  twist: 0.16,
  bounce: 0.015,
};
const CRAWL: Walk = {
  duty: 0.62,
  reach: 0.34,
  lift: 0.08,
  push: 40,
  strike: 0,
  low: 0.46,
  bob: 0.01,
  lean: 0.8,
  arms: 1,
  twist: 0.1,
  bounce: 0.01,
};
/** Four legs swing less. */
const TROT: Walk = {
  duty: 0.58,
  reach: 0.42,
  lift: 0.16,
  push: 30,
  strike: 0,
  low: 0.06,
  bob: 0.03,
  lean: 0,
  arms: 0,
  twist: 0.0,
  bounce: 0.0,
};

/** Every number that makes up a pose, so that one pose can be blended into the next. */
export interface Pose {
  dx: number;
  dy: number;
  lean: number;
  head: number;
  tail: number[];
  cape: number;
  arms: [number, number][]; // shoulder and elbow
  /** Where the ankle is, how far the heel is up (degrees), and how far ahead of the hips it is on the floor. */
  legs: [number, number, number, number][];
  twist: number; // the shoulders turning against the hips
  load: number; // the sack, swinging down or up
}
const blend = (a: number, b: number, k: number) => a + (b - a) * k;
export function mix(a: Pose, b: Pose, k: number): Pose {
  return {
    dx: blend(a.dx, b.dx, k),
    dy: blend(a.dy, b.dy, k),
    lean: blend(a.lean, b.lean, k),
    head: blend(a.head, b.head, k),
    cape: blend(a.cape, b.cape, k),
    tail: a.tail.map((v, i) => blend(v, b.tail[i], k)),
    arms: a.arms.map((v, i) => [blend(v[0], b.arms[i][0], k), blend(v[1], b.arms[i][1], k)]),
    legs: a.legs.map((v, i) => [
      blend(v[0], b.legs[i][0], k),
      blend(v[1], b.legs[i][1], k),
      blend(v[2], b.legs[i][2], k),
      blend(v[3], b.legs[i][3], k),
    ]),
    twist: blend(a.twist, b.twist, k),
    load: blend(a.load, b.load, k),
  };
}
export const smooth = (v: number) => {
  const t = max(0, min(1, v));
  return t * t * (3 - 2 * t);
};

interface Leg {
  name: LegName;
  hip: Point;
  knee: Point;
  ankle: Point;
  foot: number;
  sole: number[][];
  up: number; // the ankle's height over the floor when the foot is flat
  upper: number;
  lower: number;
  bend: number; // which way the knee goes
  after: number; // where in the stride it is, next to the first leg
}
/** Turns a point around another, then moves it. */
export type Joint = [number, number, number, number, number, number]; // a b c d tx ty
const turn = (at: Point, angle: number, to: Point = at): Joint => {
  const c = cos(angle);
  const s = sin(angle);
  return [c, s, -s, c, to[0] - (c * at[0] - s * at[1]), to[1] - (s * at[0] + c * at[1])];
};
const move = (m: Joint, p: Point): Point => [
  m[0] * p[0] + m[2] * p[1] + m[4],
  m[1] * p[0] + m[3] * p[1] + m[5],
];
/** The same, but first drawn out (or in) along a bone that points in some direction. */
const reach = (at: Point, bone: number, long: number, angle: number, to: Point): Joint => {
  const [c, s] = [cos(bone), sin(bone)];
  const k = long - 1;
  const [a, b, d] = [1 + k * c * c, k * c * s, 1 + k * s * s];
  const m = turn([0, 0], angle);
  const j: Joint = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * b + m[2] * d, m[1] * b + m[3] * d, 0, 0];
  const o = move(j, at);
  j[4] = to[0] - o[0];
  j[5] = to[1] - o[1];
  return j;
};
/** First `b`, then `a`. */
const chain = (a: Joint, b: Joint): Joint => {
  const o = move(a, [b[4], b[5]]);
  return [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    o[0],
    o[1],
  ];
};

/** How high the ankle is with the foot on the floor and its heel up by `heel` degrees. */
function ankleHeight(sole: number[][], drawn: number, heel: number): number {
  const c = cos((drawn - heel) * RAD);
  const s = sin((drawn - heel) * RAD);
  return max(...sole.map(([x, y]) => x * s + y * c));
}

/** A character's measurements, worked out once. */
export class Shape {
  legs: Leg[] = [];
  hips: Point;
  length = 0; // a leg's length
  stand = 0; // how far the hips move down (or up) from the painting to stand up straight
  dog: boolean;
  constructor(readonly d: PuppetData) {
    this.dog = 'near_front' in d.legs;
    const after: Record<LegName, number> = this.dog
      ? { front: 0, near_back: 0.08, near_front: 0.5, back: 0.58 }
      : { front: 0, back: 0.5, near_front: 0, near_back: 0 };
    for (const [name, l] of Object.entries(d.legs) as [LegName, PuppetData['legs'][string]][]) {
      const [hip, knee, ankle] = l.joints as [Point, Point, Point];
      this.legs.push({
        name,
        hip,
        knee,
        ankle,
        foot: l.foot,
        sole: l.sole,
        up: ankleHeight(l.sole, l.foot, 0),
        upper: hypot(knee[0] - hip[0], knee[1] - hip[1]),
        lower: hypot(ankle[0] - knee[0], ankle[1] - knee[1]),
        bend: name.endsWith('back') && this.dog ? -1 : 1,
        after: after[name],
      });
    }
    const n = this.legs.length;
    this.hips = [
      this.legs.reduce((s, l) => s + l.hip[0], 0) / n,
      this.legs.reduce((s, l) => s + l.hip[1], 0) / n,
    ];
    this.length = min(...this.legs.map((l) => l.upper + l.lower));
    this.stand = max(...this.legs.map((l) => d.ground - l.up - (l.upper + l.lower) * 0.995 - l.hip[1]));
  }
}
const shapes = new Map<PuppetName, Shape>();
export const shapeOf = (name: PuppetName) => {
  let s = shapes.get(name);
  if (!s) shapes.set(name, (s = new Shape(PUPPETS[name].data)));
  return s;
};

/** Puts a foot on the floor: `ahead` along the way they head, then how high it is and how far its heel is up. */
function place(
  s: Shape,
  l: Leg,
  go: Heading,
  home: number,
  ahead: number,
  up: number,
  heel: number,
): Pose['legs'][number] {
  // The legs are a little apart, one nearer the camera.
  const apart = s.length * (s.dog ? 0.02 : 0.07) * (l.name === 'front' || l.name.startsWith('near') ? 1 : -1);
  return [
    home - ahead * go.side + apart * go.near,
    s.d.ground - ankleHeight(l.sole, l.foot, heel) - up + (ahead * go.near + apart * abs(go.side)) * DEPTH,
    heel,
    ahead,
  ];
}

/** Standing still: breathing, the tail curling, the weight settling. */
function standing(s: Shape, t: number, at: number, act: Act, go: Heading): Pose {
  const breath = sin(t * 1.9 + at);
  const pose: Pose = {
    dx: 0,
    dy: s.stand + breath * s.length * 0.005 + s.length * 0.006,
    lean: (s.dog ? 0 : 0.06) + breath * 0.006,
    head: sin(t * 0.7 + at * 2) * 0.03 - breath * 0.008,
    cape: sin(t * 1.1 + at) * 0.03,
    tail: s.d.tail.slice(1).map((_, i) => sin(t * 1.25 + at - i * 0.75) * (0.05 + i * 0.045)),
    arms: s.d.arms.map((a, i) => [a.swing * 1.5 + breath * 0.015, breath * (i ? 0.02 : 0.03)]),
    legs: s.legs.map((l) =>
      s.dog
        ? place(s, l, go, l.hip[0], 6, 0, 0)
        : place(
            s,
            l,
            go,
            s.hips[0],
            (l.name === 'front' ? 0.15 : -0.17) * s.length * min(1, 0.2 + go.side * 1.2),
            0,
            0,
          ),
    ),
    twist: breath * 0.02,
    load: breath * 0.006 * s.length,
  };
  if (act.mood === 'wary') {
    pose.head += sin(t * 2.6 + at) * 0.05;
    pose.lean -= 0.05;
  } else if (act.mood === 'angry' || act.mood === 'gotcha') {
    pose.lean -= 0.11;
    pose.head += 0.05;
    if (pose.arms[0]) pose.arms[0] = [0.55, 0.35 + sin(t * 5) * 0.06];
  } else if (act.mood === 'caught') {
    pose.lean += 0.1;
    pose.head += 0.1;
    if (pose.arms[0]) pose.arms[0] = [1.35, 0.5 + sin(t * 3) * 0.05];
  } else if (act.mood === 'won') {
    pose.head += 0.12;
    if (pose.arms[0]) pose.arms[0] = [1.1, 0.7];
  }
  if (act.asleep) {
    const slow = sin(t * 1.2 + at);
    pose.lean = -0.07 + slow * 0.012;
    pose.head = -0.2 + slow * 0.03;
    pose.dy += s.length * 0.03;
  }
  if (act.off) {
    pose.lean = -0.16;
    pose.head = -0.26;
    pose.dy = s.stand + s.length * 0.1;
    pose.arms = pose.arms.map(() => [-0.12, -0.1]);
  }
  if (act.hide) {
    pose.dy += act.hide * s.length * 0.55;
    pose.lean -= act.hide * 0.35;
  }
  return pose;
}

/** How far ahead a foot lands, along the floor. (A tile across is a step to the side and one in depth.) */
const strideOf = (s: Shape, w: Walk) => w.reach * s.length * Math.SQRT2 * (s.dog ? 0.8 : 0.92);

/** One foot's place in a stride: `u` goes from 0 as it lands to 1 as it lands again. */
function step(s: Shape, l: Leg, w: Walk, u: number, go: Heading): Pose['legs'][number] {
  const far = strideOf(s, w);
  const home = l.hip[0] + (s.dog ? 0 : (s.hips[0] - l.hip[0]) * 0.6);
  let x: number;
  let up = 0;
  let heel: number;
  if (u < w.duty) {
    const k = u / w.duty;
    x = -far + 2 * far * k;
    heel = k < 0.18 ? -w.strike * (1 - k / 0.18) : k > 0.6 ? w.push * ((k - 0.6) / 0.4) ** 1.6 : 0;
  } else {
    const k = (u - w.duty) / (1 - w.duty);
    x = far - 2 * far * smooth(k);
    up = sin(PI * k ** 0.85) * w.lift * s.length;
    heel = blend(w.push * (1 - smooth(k * 1.3) * 0.75), -w.strike, smooth((k - 0.45) / 0.55));
  }
  return place(s, l, go, home, -x, up, heel);
}
function walking(s: Shape, w: Walk, u: number, go: Heading): Pose {
  const beat = -cos(2 * PI * u);
  const twice = cos(4 * PI * u);
  return {
    dx: 0,
    dy: s.stand + s.length * (w.low + w.bob * twice),
    lean: -w.lean + sin(4 * PI * u) * 0.012,
    head: w.lean * 0.75 - sin(4 * PI * u + 0.6) * 0.02,
    cape: -0.05 + sin(4 * PI * u - 1) * 0.045,
    tail: s.d.tail.slice(1).map((_, i) => sin(2 * PI * u - i * 0.8) * (0.06 + i * 0.05)),
    // The painting has the arms as far out as they swing.
    arms: s.d.arms.map((a, i) => [
      1.3 * a.swing * (0.75 + beat) * w.arms,
      i ? 0 : 0.08 * (1 - beat) * w.arms,
    ]),
    legs: s.legs.map((l) => step(s, l, w, (u + l.after) % 1, go)),
    twist: w.twist * cos(2 * PI * u),
    load: w.bounce * s.length * sin(4 * PI * u + 0.9),
  };
}
/** A pounce: crouch, spring, stretch out, land. */
function leaping(s: Shape, k: number, go: Heading): Pose {
  const p = standing(s, 0, 0, {}, go);
  const crouch =
    smooth(k / 0.2) * (1 - smooth((k - 0.2) / 0.1)) +
    smooth((k - 0.8) / 0.06) * (1 - smooth((k - 0.88) / 0.12));
  const air = smooth((k - 0.2) / 0.12) * (1 - smooth((k - 0.72) / 0.12));
  p.dy += crouch * s.length * 0.34 - air * s.length * 0.08;
  p.lean = -crouch * 0.3 - air * (0.42 - 0.5 * smooth((k - 0.3) / 0.5));
  p.head = crouch * 0.2 + air * 0.2;
  p.arms = p.arms.map((a, i) => (i ? [a[0] + air * 0.5, 0] : [a[0] + air * 1, air * 0.3]));
  p.tail = p.tail.map((v, i) => v + air * 0.12 * (i + 1) * 0.5);
  p.legs = p.legs.map((l, i) => {
    const ahead = s.legs[i].name.includes('front') ? 1 : -1;
    const far = air * ahead * s.length * (ahead > 0 ? 0.55 : 0.62);
    return [
      l[0] - far * max(0.4, go.side * 1.41),
      l[1] - air * s.length * (ahead > 0 ? 0.32 : 0.14) + far * go.near * DEPTH,
      l[2] + air * (ahead > 0 ? 5 : 60) + crouch * 12,
      l[3] + far,
    ];
  });
  return p;
}
function climbing(s: Shape, t: number, go: Heading): Pose {
  const p = standing(s, t, 0, {}, go);
  const b = sin(t * 7);
  p.lean = -0.12 + b * 0.03;
  p.head = 0.16;
  p.dy += s.length * 0.08;
  p.arms = p.arms.map((_, i) => [(i ? -1 : 1) * 1.1 + b * 0.35, 0.4]);
  p.legs = p.legs.map((l, i) => [
    l[0] - s.length * 0.2,
    l[1] - (0.12 + max(0, i ? b : -b) * 0.3) * s.length,
    14,
    l[3] + s.length * 0.2,
  ]);
  return p;
}

/** The pose for this moment. */
export function poseFor(
  s: Shape,
  name: PuppetName,
  a: Actor,
  act: Act,
  t: number,
  at: number,
  go: Heading = ACROSS,
): Pose {
  const gait = act.gait;
  if (gait === 'leap') return leaping(s, a.leapT ?? 0.5, go);
  if (gait === 'climb') return climbing(s, t, go);
  if (gait) {
    const w = s.dog
      ? TROT
      : gait === 'run'
        ? RUN
        : gait === 'sneak'
          ? SNEAK
          : gait === 'crawl'
            ? CRAWL
            : WALK;
    // As far along the stride as the ground covered, so that the feet don't slide.
    const cycle = ((2 * strideOf(s, w)) / w.duty) * scaleOf(name);
    const u = ((a.phase ?? 0) * TILE) / cycle + 0.3;
    return walking(s, w, a.gait ? u % 1 : 0.3, go);
  }
  const p = standing(s, t, at, act, go);
  const busy = min(1, a.work ?? 0);
  if (busy > 0 && p.arms[0]) {
    // Leaning in, with a paw on it.
    const k = smooth(busy * 1.6);
    const quick = a.job === 'pick' || !a.job ? sin(t * 8) * 0.07 : sin(min(1, 1 - busy) * PI) * 0.35;
    p.lean -= 0.16 * k;
    p.head -= 0.06 * k;
    p.dy += s.length * 0.07 * k;
    p.arms[0] = [blend(p.arms[0][0], 0.72 + quick, k), blend(p.arms[0][1], 0.35 - quick * 0.7, k)];
  }
  return p;
}

/** How big a character's painting is drawn: game pixels per painting pixel. */
export const scaleOf = (name: PuppetName) => PUPPETS[name].tall / PUPPETS[name].data.ground;

/** Where every bone of the painting goes in a pose. */
export function bones(s: Shape, p: Pose, go: Heading = ACROSS): Map<string, Joint> {
  const out = new Map<string, Joint>();
  const hips: Point = [s.hips[0] + p.dx, s.hips[1] + p.dy];
  const body = turn(s.hips, p.lean, hips);
  out.set('body', body);
  out.set('head', chain(body, turn(s.d.head as Point, p.head)));
  if (s.d.cape) out.set('cape', chain(body, turn(s.d.cape as Point, p.cape)));
  s.d.arms.forEach((a, i) => {
    const [shoulder, elbow] = a.joints as Point[];
    const upper = chain(body, turn(shoulder, p.arms[i][0]));
    out.set(`arm${i}a`, upper);
    out.set(`arm${i}b`, chain(upper, turn(elbow, p.arms[i][1])));
  });
  let tail = s.dog ? body : turn(s.hips, p.lean * 0.5, hips);
  for (let i = 0; i < s.d.tail.length - 1; i++) {
    tail = chain(tail, turn(s.d.tail[i] as Point, p.tail[i]));
    out.set(`tail${i}`, tail);
  }
  const pelvis = s.dog ? body : turn(s.hips, p.lean * 0.35, hips);
  s.legs.forEach((l, i) => {
    const hip = move(pelvis, l.hip);
    const [ax, ay, heel, ahead] = p.legs[i];
    // Two bones reaching for the ankle: the law of cosines gives the knee.
    // A leg that comes toward the camera looks longer, and one that goes away from it shorter.
    const want = hypot(ax - hip[0], ay - hip[1]);
    const tall = ay - hip[1] - ahead * go.near * DEPTH;
    const seen = s.dog ? 1 : max(0.78, min(1.12, want / hypot(ahead, tall)));
    const [upper, lower] = [l.upper * seen, l.lower * seen];
    const d = max(abs(upper - lower) + 2, min(upper + lower - 0.5, want));
    const dir = atan2(ay - hip[1], ax - hip[0]);
    const open = Math.acos(max(-1, min(1, (upper ** 2 + d ** 2 - lower ** 2) / (2 * upper * d))));
    const thigh = dir + open * l.bend;
    const knee: Point = [hip[0] + cos(thigh) * upper, hip[1] + sin(thigh) * upper];
    const end: Point = [hip[0] + cos(dir) * d, hip[1] + sin(dir) * d];
    const shin = atan2(end[1] - knee[1], end[0] - knee[0]);
    const [was, wasLow] = [
      atan2(l.knee[1] - l.hip[1], l.knee[0] - l.hip[0]),
      atan2(l.ankle[1] - l.knee[1], l.ankle[0] - l.knee[0]),
    ];
    out.set(`${l.name}_thigh`, reach(l.hip, was, seen, thigh - was, hip));
    out.set(`${l.name}_shin`, reach(l.knee, wasLow, seen, shin - wasLow, knee));
    out.set(`${l.name}_foot`, turn(l.ankle, -(heel - l.foot) * RAD, end));
  });
  return out;
}
