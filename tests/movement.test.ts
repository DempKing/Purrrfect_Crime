import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advance, along, type Segment, tracks } from '../src/app/walks';
import type { Actor } from '../src/render/draw/types';
import { buildCat } from '../src/render/models/cats';
import { TILE } from '../src/render/models/kit';
import { buildGuard } from '../src/render/models/guards';
import { Pose, poseFor } from '../src/render/models/pose';
import { Rig } from '../src/render/models/rig';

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

test('a planted foot stays where it is while the body passes over it', () => {
  for (const name of ['leo', 'luna', 'nightclaw', 'watch', 'captain', 'robo'] as const) {
    const kit = name === 'watch' || name === 'captain' || name === 'robo' ? buildGuard(name) : buildCat(name);
    const rig = new Rig(kit.bones);
    for (const gait of ['walk', 'run', 'sneak'] as const) {
      if (gait === 'sneak' && name !== 'leo') continue; // only Leo sneaks
      const spots: number[] = [];
      const low = rig.rest('footL').y + 0.15;
      let slid = 0;
      for (let phase = 0; phase < 3; phase += 0.02) {
        const p = new Pose();
        poseFor(name, rig, { id: gait, gait, phase }, 1, p);
        const f = rig.where(p, 'footL');
        if (f.y < low) spots.push(f.z + phase * TILE);
        else {
          if (spots.length > 2) slid = Math.max(slid, Math.max(...spots) - Math.min(...spots));
          spots.length = 0;
        }
      }
      assert.ok(slid > 0 && slid < 5, `${name} ${gait}: slides ${slid.toFixed(1)}`);
    }
  }
});
