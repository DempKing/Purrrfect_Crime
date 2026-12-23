// How characters travel from tile to tile: they gather speed, round their corners and slow to a stop, and
// everyone who has somewhere to go sets off together.
import type { Actor, Gait } from '../render/view';
import type { Sfx } from '../audio';
import type { Point } from '../core/level';

/** One step of somebody's move, from the rules. */
export interface Segment {
  who: 'leo' | number; // a guard's number, or -1 for the rival
  sfx?: Sfx; // played as the step starts
  from: Point;
  to: Point;
  facing: number;
  dur: number; // seconds to cover one tile (or for the whole of a leap)
  leap?: boolean; // a Pounce: a high arc instead of a walk
  gait?: Gait;
}
/** A stretch of steps taken in one go, a turn on the spot, or a leap. */
interface Leg {
  segs: Segment[];
  ends: number[]; // how far along each step ends, in tiles
  begun: number; // how many steps have started
  long: number; // seconds in all
  soft: number; // seconds spent getting up to speed, and the same slowing down
  t: number;
}
/** Everything one character does this turn. */
export interface Track {
  who: Segment['who'];
  wait: number; // seconds before they set off
  legs: Leg[];
}

/** How far from a corner they start to turn, in tiles. */
const ROUND = 0.36;
/** The share of a leap spent crouching before it, and by when they're down. */
const SPRING = 0.24;
const LAND = 0.82;
const LEAP_HEIGHT = 30;

const span = (s: Segment) => Math.hypot(s.to.x - s.from.x, s.to.y - s.from.y);

/** Sorts a turn's steps into a track for each character. */
export function tracks(segments: Segment[]): Track[] {
  const out: Track[] = [];
  for (const s of segments) {
    let tr = out.find((o) => o.who === s.who);
    if (!tr) out.push((tr = { who: s.who, wait: 0, legs: [] }));
    const leg = tr.legs[tr.legs.length - 1];
    const last = leg?.segs[leg.segs.length - 1];
    // Steps that follow on from each other are one walk.
    if (last && !last.leap && !s.leap && span(s) > 0 && span(last) > 0) leg.segs.push(s);
    else tr.legs.push({ segs: [s], ends: [], begun: 0, long: 0, soft: 0, t: 0 });
  }
  out.forEach((tr, i) => {
    // Not quite in step with each other.
    tr.wait = i * 0.2 * tr.legs[0].segs[0].dur;
    for (const leg of tr.legs) {
      let at = 0;
      leg.ends = leg.segs.map((s) => (at += span(s)));
      const cruise = leg.segs.reduce((sum, s) => sum + s.dur * span(s), 0);
      const first = leg.segs[0];
      if (first.leap || !cruise) leg.long = first.dur;
      else {
        leg.soft = Math.min(cruise, first.dur * 0.65);
        leg.long = cruise + leg.soft;
      }
    }
  });
  return out;
}

/** How far along a walk somebody is: speeding up, steady, slowing down. */
function covered(leg: Leg): number {
  const total = leg.ends[leg.ends.length - 1];
  const top = total / (leg.long - leg.soft);
  const t = Math.min(leg.t, leg.long);
  if (t < leg.soft) return (top * t * t) / (2 * leg.soft);
  if (t > leg.long - leg.soft) return total - (top * (leg.long - t) ** 2) / (2 * leg.soft);
  return top * (t - leg.soft / 2);
}

/** The spot `s` tiles along a walk, and the way it's heading there, with the corners rounded off. */
export function along(segs: Segment[], ends: number[], s: number): { x: number; y: number; dir: number } {
  let i = ends.findIndex((e) => s < e);
  if (i < 0) i = segs.length - 1;
  const start = i ? ends[i - 1] : 0;
  const dir = (g: Segment) => ({ x: (g.to.x - g.from.x) / span(g), y: (g.to.y - g.from.y) / span(g) });
  // The corner it's near, if any: the one behind or the one ahead.
  const c = i > 0 && s - start < ROUND ? i : i < segs.length - 1 && ends[i] - s < ROUND ? i + 1 : 0;
  const d = dir(segs[i]);
  if (c) {
    const a = dir(segs[c - 1]);
    const b = dir(segs[c]);
    // (Turning right back the way he came has no curve to follow.)
    if (a.x * b.x + a.y * b.y > -0.9) {
      const at = segs[c].from;
      const u = (s - (ends[c - 1] - ROUND)) / (2 * ROUND);
      const [p, q] = [-ROUND * (1 - u) ** 2, ROUND * u ** 2];
      return {
        x: at.x + a.x * p + b.x * q,
        y: at.y + a.y * p + b.y * q,
        dir: Math.atan2(a.y * (1 - u) + b.y * u, a.x * (1 - u) + b.x * u),
      };
    }
  }
  const g = segs[i];
  return { x: g.from.x + d.x * (s - start), y: g.from.y + d.y * (s - start), dir: Math.atan2(d.y, d.x) };
}

/** Moves a character on by `dt` seconds. The track has no legs left once they have arrived. */
export function advance(tr: Track, a: Actor, dt: number, sound: (s: Sfx) => void): void {
  if (tr.wait > 0) {
    tr.wait -= dt;
    return;
  }
  const leg = tr.legs[0];
  if (!leg) return;
  leg.t += dt;
  const begin = (n: number) => {
    for (; leg.begun < n; leg.begun++) {
      const s = leg.segs[leg.begun];
      if (s.sfx) sound(s.sfx);
      a.facing = s.facing;
    }
  };
  const first = leg.segs[0];
  const total = leg.ends[leg.ends.length - 1];
  if (first.leap) {
    begin(1);
    const k = Math.min(1, leg.t / leg.long);
    const u = Math.max(0, Math.min(1, (k - SPRING) / (LAND - SPRING)));
    a.x = first.from.x + 0.5 + (first.to.x - first.from.x) * u;
    a.y = first.from.y + 0.5 + (first.to.y - first.from.y) * u;
    a.bob = 4 * u * (1 - u) * LEAP_HEIGHT;
    a.gait = 'leap';
    a.leapT = k;
  } else if (total > 0) {
    const s = covered(leg);
    const p = along(leg.segs, leg.ends, s);
    let n = leg.ends.findIndex((e) => s < e);
    if (n < 0) n = leg.segs.length - 1;
    begin(n + 1);
    a.x = p.x + 0.5;
    a.y = p.y + 0.5;
    a.dir = p.dir;
    // The stride follows the distance covered, so feet don't slide.
    a.phase = s;
    a.trip = total;
    a.gait = leg.segs[n].gait ?? 'walk';
  } else {
    // Turning on the spot.
    begin(1);
    a.gait = undefined;
    a.dir = undefined;
  }
  if (leg.t < leg.long) return;
  const end = leg.segs[leg.segs.length - 1];
  a.x = end.to.x + 0.5;
  a.y = end.to.y + 0.5;
  a.bob = 0;
  a.gait = undefined;
  a.dir = undefined;
  tr.legs.shift();
}
