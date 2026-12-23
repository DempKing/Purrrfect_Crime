// The skeleton as the poses need to know it: where each joint is, and how to bend a limb so that its end
// lands on an exact spot (a foot on the floor, a paw on a lock).
import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import type { Kit } from './kit';
import type { Pose, R3 } from './pose';

/** An upper joint, a lower joint, and the foot, hand or paw at the end. */
export type Limb = [upper: string, lower: string, end: string];

const ONE = new Vector3(1, 1, 1);
const euler = new Euler();
const quat = new Quaternion();

export class Rig {
  private at = new Map<string, Vector3>();
  private parent = new Map<string, string | null>();

  constructor(bones: Kit['bones']) {
    for (const b of bones) {
      this.at.set(b.name, b.at);
      this.parent.set(b.name, b.parent);
    }
  }
  has(bone: string): boolean {
    return this.at.has(bone);
  }
  /** Where a joint is on a character standing still. */
  rest(bone: string): Vector3 {
    return this.at.get(bone)!;
  }
  /** A joint's place and direction in a pose. */
  private frame(p: Pose, bone: string): Matrix4 {
    const up = this.parent.get(bone);
    const m = up ? this.frame(p, up) : new Matrix4();
    const at = this.at.get(bone)!.clone();
    if (up) at.sub(this.at.get(up)!);
    else at.add(new Vector3(...p.shift));
    const t = p.turn.get(bone);
    if (t) quat.setFromEuler(euler.set(t[0], t[1], t[2], 'YXZ'));
    else quat.identity();
    return m.multiply(new Matrix4().compose(at, quat, ONE));
  }
  /** Where a joint has got to in a pose. */
  where(p: Pose, bone: string): Vector3 {
    return new Vector3().setFromMatrixPosition(this.frame(p, bone));
  }
  /**
   * Bends a limb so its end reaches `target`. `knee` is 1 if the middle joint points forward (a knee) and
   * -1 if it points back (an elbow). `k` goes part of the way from the pose it was in.
   */
  reach(p: Pose, limb: Limb, target: R3, knee: 1 | -1, k = 1): void {
    if (k <= 0) return;
    const [upper, lower, end] = limb;
    const was: R3[] = [upper, lower].map((b) => [...(p.turn.get(b) ?? [0, 0, 0])] as R3);
    const hip = this.at.get(upper)!;
    const a = new Vector3().subVectors(this.at.get(lower)!, hip);
    const b = new Vector3().subVectors(this.at.get(end)!, this.at.get(lower)!);
    const la = Math.hypot(a.y, a.z);
    const lb = Math.hypot(b.y, b.z);
    const goal = new Vector3(...target);
    const aim = goal.clone();
    p.turn.set(upper, [0, 0, 0]);
    p.turn.set(lower, [0, 0, 0]);
    const inv = this.frame(p, upper).invert();
    // Solved flat, side on; two more goes take up the little that the sideways tilt puts it out by.
    for (let go = 0; go < 3; go++) {
      const v = aim.clone().applyMatrix4(inv);
      const d = Math.max(Math.abs(la - lb) + 0.5, Math.min((la + lb) * 0.996, Math.hypot(v.y, v.z)));
      const dir = Math.atan2(-v.z, -v.y);
      const open = Math.acos(clamp((la * la + d * d - lb * lb) / (2 * la * d)));
      const bend = Math.PI - Math.acos(clamp((la * la + lb * lb - d * d) / (2 * la * lb)));
      const first = dir - knee * open;
      const x = first - Math.atan2(-a.z, -a.y);
      const z = Math.asin(clamp((v.x - a.x - b.x) / Math.max(d, 6)));
      p.turn.set(upper, [x, 0, z]);
      p.turn.set(lower, [first + knee * bend - Math.atan2(-b.z, -b.y) - x, 0, 0]);
      if (go < 2) aim.add(goal).sub(this.where(p, end));
    }
    if (k < 1)
      [upper, lower].forEach((n, i) => {
        const t = p.turn.get(n)!;
        t.forEach((v, j) => (t[j] = was[i][j] + (v - was[i][j]) * k));
      });
  }
}

function clamp(v: number): number {
  return Math.max(-1, Math.min(1, v));
}
