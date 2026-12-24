import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advance, along, type Segment, tracks } from '../src/app/walks';
import type { Actor } from '../src/render/draw/types';
import { PUPPETS, type PuppetName } from '../src/render/cast';
import { bones, type Heading, poseFor, scaleOf, shapeOf, TILE } from '../src/render/motion';

const step = (who: Segment['who'], x: number, y: number, tx: number, ty: number): Segment => ({
  who,
  from: { x, y },
  to: { x: tx, y: ty },
  facing: 0,
  dur: 0.3,
  gait: 'walk',
});
const actor = (): Actor => ({ x: 0.5, y: 0.5, facing: 0, bob: 0 });

test('a walk starts and stops gently, rounds its corner and ends on the tile', () => {
  const [tr] = tracks([step('leo', 0, 0, 1, 0), step('leo', 1, 0, 2, 0), step('leo', 2, 0, 2, 1)]);
  const a = actor();
  const speeds: number[] = [];
  let cut = Infinity;
  for (let i = 0; i < 400 && tr.legs.length; i++) {
    const was = { ...a };
    advance(tr, a, 1 / 60, () => {});
    speeds.push(Math.hypot(a.x - was.x, a.y - was.y));
    cut = Math.min(cut, Math.hypot(a.x - 2.5, a.y - 0.5));
  }
  assert.deepEqual([a.x, a.y, a.gait], [2.5, 1.5, undefined]);
  const top = Math.max(...speeds);
  assert.ok(speeds[0] < top * 0.2, 'gathers speed');
  assert.ok(speeds[speeds.length - 2] < top * 0.3, 'slows down');
  assert.ok(cut > 0.05 && cut < 0.3, `cuts the corner a little (${cut})`);
});

test('nobody jumps from place to place on a walk with corners', () => {
  const segs = [step(0, 0, 0, 1, 1), step(0, 1, 1, 1, 2), step(0, 1, 2, 0, 2), step(0, 0, 2, 1, 2)];
  const [tr] = tracks(segs);
  const { ends } = tr.legs[0];
  let last = along(segs, ends, 0);
  for (let s = 0.02; s < ends[3]; s += 0.02) {
    const p = along(segs, ends, s);
    assert.ok(Math.hypot(p.x - last.x, p.y - last.y) < 0.03, `at ${s}`);
    last = p;
  }
});

test('guards move at the same time, each to the right tile', () => {
  const all = tracks([step(0, 0, 0, 1, 0), step(0, 1, 0, 2, 0), step(1, 5, 5, 5, 6), step(1, 5, 6, 5, 6)]);
  assert.equal(all.length, 2);
  const [a, b] = [actor(), { ...actor(), x: 5.5, y: 5.5 }];
  for (let i = 0; i < 30; i++) [a, b].forEach((x, k) => advance(all[k], x, 1 / 60, () => {}));
  assert.ok(a.x > 0.6 && b.y > 5.6, 'both under way');
  for (let i = 0; i < 200; i++) [a, b].forEach((x, k) => advance(all[k], x, 1 / 60, () => {}));
  assert.deepEqual([a.x, a.y, b.x, b.y], [2.5, 0.5, 5.5, 6.5]);
});

const NAMES = Object.keys(PUPPETS) as PuppetName[];
const ACROSS: Heading = { side: 1, near: 0 };
/** Along the tiles, toward the camera or away from it. */
const DIAGONALS: Heading[] = [1, -1].map((v) => ({ side: Math.SQRT1_2, near: v * Math.SQRT1_2 }));
/** The lowest point of each foot in a pose, in the painting's pixels. */
function feet(name: PuppetName, a: Actor, gait: Actor['gait'], go = ACROSS, t = 1) {
  const s = shapeOf(name);
  const at = bones(s, poseFor(s, name, a, { gait }, t, 0, go), go);
  return s.legs.map((l) => {
    const m = at.get(`${l.name}_foot`)!;
    const points = l.sole.map(([x, y]) => {
      const [px, py] = [l.ankle[0] + x, l.ankle[1] + y];
      return [m[0] * px + m[2] * py + m[4], m[1] * px + m[3] * py + m[5]];
    });
    const y = Math.max(...points.map((p) => p[1]));
    return { x: m[0] * l.ankle[0] + m[2] * l.ankle[1] + m[4], y };
  });
}

test('everyone stands and walks on the floor, not through it or over it', () => {
  for (const name of NAMES) {
    const ground = PUPPETS[name].data.ground;
    const k = scaleOf(name);
    for (const f of feet(name, actor(), undefined))
      assert.ok(Math.abs(f.y - ground) * k < 2.5, `${name} stands ${((f.y - ground) * k).toFixed(1)} off`);
    for (const gait of ['walk', 'run'] as const)
      for (let phase = 0; phase < 3; phase += 0.03) {
        const low = Math.max(...feet(name, { ...actor(), gait, phase }, gait).map((f) => f.y));
        assert.ok((low - ground) * k < 3, `${name} ${gait}: ${((low - ground) * k).toFixed(1)} px under`);
        if (gait === 'walk')
          assert.ok((ground - low) * k < 3, `${name}: ${((ground - low) * k).toFixed(1)} up`);
      }
  }
});

test('a planted foot stays where it is while the body passes over it, whichever way they walk', () => {
  for (const name of NAMES)
    for (const go of name === 'dog' ? [ACROSS] : [ACROSS, ...DIAGONALS]) {
      const k = scaleOf(name);
      const s = shapeOf(name);
      s.legs.forEach((l, i) => {
        let planted: { x: number; y: number }[] = [];
        let steps = 0;
        let slid = 0;
        for (let phase = 0; phase < 4; phase += 0.01) {
          const a = { ...actor(), gait: 'walk' as const, phase };
          const heel = poseFor(s, name, a, { gait: 'walk' }, 1, 0, go).legs[i][2];
          const f = feet(name, a, 'walk', go)[i];
          // How far they've come across the floor, as it looks on screen. (The paintings walk to the left.)
          if (heel === 0)
            planted.push({
              x: f.x * k - phase * TILE * go.side,
              y: f.y * k + (phase * TILE * go.near) / 2,
            });
          else {
            if (planted.length > 4) {
              for (const v of ['x', 'y'] as const) {
                const all = planted.map((p) => p[v]);
                slid = Math.max(slid, Math.max(...all) - Math.min(...all));
              }
              steps++;
            }
            planted = [];
          }
        }
        assert.ok(steps > 1, `${name} takes steps`);
        assert.ok(
          slid < 2.5,
          `${name} ${go.near.toFixed(1)}: the ${l.name} foot slides ${slid.toFixed(1)} px`,
        );
      });
    }
});
