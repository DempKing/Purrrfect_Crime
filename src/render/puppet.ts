// Draws the painted characters. Each one is a painting cut into pieces (tools/puppets): the tail, the legs, the
// arms and the body. The pieces are bent into the pose worked out in motion.ts, and the character is drawn into
// a picture of its own, which the heist then uses like any other.
//
// The flat pieces are treated as rounded: every point has a depth, so when somebody turns, or swings their
// shoulders, the near side slides one way and the far side the other. There are two bodies, one painted from the
// front and one from behind, and mirrored they cover all the ways somebody can head.
import { Assets, Container, Mesh, MeshGeometry, type Renderer, RenderTexture, Texture } from 'pixi.js';
import { PUPPETS, type PuppetName } from './cast';
import type { Actor } from './draw/types';
import { type Act, bones, type Heading, mix, type Pose, poseFor, scaleOf, shapeOf, smooth } from './motion';

/** The picture a puppet is drawn into: its size and the point between the feet, in game pixels. */
export const FIGURE = { w: 184, h: 134, x: 92, y: 116 };
const { abs, atan2, cos, exp, max, min, PI, sin } = Math;

const sheets = new Map<string, Texture>();
/** Loads the painted pieces of every character. */
export async function loadPuppets(): Promise<void> {
  await Promise.all(
    Object.values(PUPPETS).flatMap((p) =>
      Object.values(p.sheets).map(async (src) => {
        if (!sheets.has(src))
          sheets.set(src, await Assets.load({ src, parser: 'texture', data: { autoGenerateMipmaps: true } }));
      }),
    ),
  );
}

/** One piece of a painting. For each point: its depth, how far up the body it is, and how much it's head or sack. */
interface Part {
  name: string;
  mesh: Mesh;
  geometry: MeshGeometry;
  at: number[];
  w: number[][];
  depth: number[];
  high: number[];
  head: number[];
  load: number[];
}
/** What's in front of what: seen from the front, and from behind. */
const FRONT = ['tail', 'rear', 'back', 'front', 'arm0', 'body', 'arm1', 'near_back', 'near_front'];
const BEHIND = ['rear', 'back', 'front', 'arm0', 'tail', 'behind', 'arm1', 'near_back', 'near_front'];

/** A cape hides both arms from behind. */
const CAPED = ['back', 'front', 'arm0', 'arm1', 'tail', 'behind'];

/** The shortest way round from one angle to another. */
const between = (a: number, b: number) => atan2(sin(b - a), cos(b - a));

/** A character on the stage: its pieces, and what it was doing. */
class Puppet {
  root = new Container();
  picture = RenderTexture.create({ width: FIGURE.w, height: FIGURE.h, resolution: 2 });
  private parts: Part[] = [];
  private names: string[];
  private doing = '';
  private since = 0;
  private from?: Pose;
  private last?: Pose;
  private drawn = '';
  private seed: number;
  private hipX: number;
  private way?: number; // the way they face on the floor, seen from the camera: 0 is right, a quarter turn is this way
  private when = 0;
  constructor(
    readonly name: PuppetName,
    seed: number,
  ) {
    const d = PUPPETS[name].data;
    this.names = d.bones;
    this.seed = seed;
    this.root.sortableChildren = true;
    const [hipX, hipY] = shapeOf(name).hips;
    const near = d.arms.length > 1 ? 'arm1' : '';
    for (const l of d.layers) {
      const geometry = new MeshGeometry({
        positions: new Float32Array(l.at),
        uvs: new Float32Array(l.uv),
        indices: new Uint32Array(l.tris),
      });
      geometry.batchMode = 'no-batch';
      const mesh = this.root.addChild(new Mesh({ geometry, texture: Texture.EMPTY }));
      const trunk = l.part === 'body' || l.part === 'behind';
      // The body is as round as it's wide, row by row.
      const rows = new Map<number, [number, number]>();
      for (let i = 0; i < l.at.length; i += 2) {
        const row = rows.get(l.at[i + 1]);
        rows.set(l.at[i + 1], [min(row?.[0] ?? 1e9, l.at[i]), max(row?.[1] ?? -1e9, l.at[i])]);
      }
      const part: Part = {
        name: l.part,
        mesh,
        geometry,
        at: l.at,
        w: l.w,
        depth: [],
        high: [],
        head: [],
        load: [],
      };
      const head = this.names.indexOf('head');
      for (let i = 0; i < l.w.length; i++) {
        const [x, y] = [l.at[i * 2], l.at[i * 2 + 1]];
        const [from, to] = rows.get(y)!;
        const half = max(8, (to - from) / 2);
        const u = (x - (from + to) / 2) / half;
        part.depth.push(
          trunk
            ? min(half, 80) * 0.6 * max(0, 1 - u * u)
            : l.part === near || l.part.startsWith('near')
              ? 22
              : l.part === 'arm0'
                ? -22
                : l.part === 'front'
                  ? 18
                  : l.part === 'back'
                    ? -18
                    : 0,
        );
        part.high.push(max(0, min(1, (hipY - y) / (hipY - d.head[1]))));
        const k = l.w[i].indexOf(head);
        part.head.push(k >= 0 && k % 2 === 0 ? l.w[i][k + 1] : 0);
        const sack = PUPPETS[name].load;
        part.load.push(sack && trunk ? exp(-((x - sack[0]) ** 2 + (y - sack[1]) ** 2) / sack[2] ** 2) : 0);
      }
      this.parts.push(part);
    }
    this.hipX = hipX;
  }
  /** Changes to another version of the painting. */
  wear(sheet: Texture): void {
    for (const m of this.root.children as Mesh[]) if (m.texture !== sheet) m.texture = sheet;
  }
  show(
    renderer: Renderer,
    a: Actor,
    dir: { x: number; y: number },
    act: Act,
    t: number,
    detail: number,
  ): Texture {
    const s = shapeOf(this.name);
    // Turn toward where they're heading, the head first.
    const want = atan2(dir.y * 2, dir.x);
    const dt = t - this.when;
    this.when = t;
    if (this.way === undefined || dt < 0 || dt > 0.5) this.way = want;
    this.way += between(this.way, want) * (1 - exp(-dt * 13));
    const left = between(this.way, want);
    const toward = sin(this.way);
    a.flip = cos(this.way) > 0;
    const behind = toward < -0.12;
    const go: Heading = { side: abs(cos(this.way)), near: toward };
    // The paintings are seen almost from the side. How much further round this is, from there:
    const round = atan2(abs(toward), go.side);
    const turned = (-8 * PI) / 180 + round * 0.35 + max(0, round - PI / 4) * 0.2;
    const look = max(-0.5, min(0.5, left * 0.6)) * (a.flip ? 1 : -1);
    const id = `${act.gait ?? ''}|${act.mood ?? ''}|${act.asleep ? 'z' : ''}${act.off ? 'o' : ''}`;
    if (id !== this.doing) {
      this.from = this.last;
      this.since = t;
      this.doing = id;
    }
    let pose = poseFor(s, this.name, a, act, t, this.seed, s.dog ? { side: 1 / 1.13, near: 0 } : go);
    // Turning on the spot takes a couple of small steps.
    if (!act.gait && abs(left) > 0.05)
      pose.legs = pose.legs.map((l, i) => {
        const up = max(0, sin(t * 26 + i * PI)) * min(1, abs(left)) * s.length * 0.09;
        return [l[0], l[1] - up, l[2] + up * 0.8, l[3]];
      });
    const k = (t - this.since) / (act.gait === 'leap' ? 0.08 : 0.2);
    if (this.from && k >= 0 && k < 1) pose = mix(this.from, pose, smooth(k));
    this.last = pose;
    const all = bones(s, pose, s.dog ? undefined : go);
    const js = this.names.map((n) => all.get(n)!);
    const order = behind ? (s.d.cape ? CAPED : BEHIND) : FRONT;
    // The floor runs downhill on screen toward the camera: four legs stand along it, and a body leans with it a bit.
    const slope = (s.dog ? 0.32 : 0.1) * toward * (s.dog ? 1.41 : 1);
    for (const part of this.parts) {
      const z = order.indexOf(part.name);
      part.mesh.visible = z >= 0;
      if (!part.mesh.visible) continue;
      part.mesh.zIndex = z;
      const leg = !s.dog && (part.name === 'front' || part.name === 'back');
      const buf = part.geometry.getBuffer('aPosition');
      const out = buf.data as Float32Array;
      for (let i = 0; i < part.w.length; i++) {
        const [px, py] = [part.at[i * 2], part.at[i * 2 + 1]];
        let x = 0;
        let y = 0;
        const w = part.w[i];
        for (let j = 0; j < w.length; j += 2) {
          const m = js[w[j]];
          x += (m[0] * px + m[2] * py + m[4]) * w[j + 1];
          y += (m[1] * px + m[3] * py + m[5]) * w[j + 1];
        }
        y += part.load[i] * pose.load;
        // Round the turn: the near side of the body goes one way and the far side the other.
        const head = part.head[i];
        const twist = pose.twist * (leg ? -0.35 : part.high[i] * (1 - head * 0.8)) + look * head;
        const angle = (behind ? -turned : turned) + twist;
        x =
          this.hipX +
          (x - this.hipX) * (leg ? 1 : cos(turned)) * (s.dog ? 0.88 : 1) +
          part.depth[i] * sin(angle);
        if (!leg) y -= (x - this.hipX) * slope;
        out[i * 2] = x;
        out[i * 2 + 1] = y;
      }
      buf.update();
    }
    const k2 = scaleOf(this.name);
    // The paintings face left.
    this.root.scale.set(a.flip ? -k2 : k2, k2);
    this.root.position.set(FIGURE.x + (a.flip ? 1 : -1) * s.hips[0] * k2, FIGURE.y - s.d.ground * k2);
    const res = max(1.5, min(4, detail));
    if (this.drawn !== String(res)) {
      this.drawn = String(res);
      this.picture.resize(FIGURE.w, FIGURE.h, res);
    }
    renderer.render({ container: this.root, target: this.picture, clear: true, clearColor: [0, 0, 0, 0] });
    return this.picture;
  }
  destroy(): void {
    this.picture.destroy(true);
    this.root.destroy({ children: true });
  }
}

const cast = new Map<Actor, Puppet>();
let count = 0;
/** Draws a character into its own picture and returns it (undefined until the paintings load). */
export function puppet(
  renderer: Renderer,
  a: Actor,
  name: PuppetName,
  look: string,
  dir: { x: number; y: number },
  act: Act,
  time: number,
  detail: number,
): Texture | undefined {
  let p = cast.get(a);
  if (!p || p.name !== name) {
    if (!sheets.size) return undefined;
    p?.destroy();
    cast.set(a, (p = new Puppet(name, count++ * 1.7)));
  }
  p.wear(sheets.get(PUPPETS[name].sheets[look] ?? PUPPETS[name].sheets.plain)!);
  return p.show(renderer, a, dir, act, time, detail);
}
/** Forgets everyone who isn't in this heist. */
export function clearPuppets(keep: Actor[] = []): void {
  for (const [a, p] of cast)
    if (!keep.includes(a)) {
      p.destroy();
      cast.delete(a);
    }
}
