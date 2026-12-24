// Draws the painted characters. Each one is a painting cut into pieces (tools/puppets): the tail, the legs, the
// arms and the body. The pieces are bent into the pose worked out in motion.ts, and the character is drawn into
// a picture of its own, which the heist then uses like any other.
import { Assets, Container, Mesh, MeshGeometry, type Renderer, RenderTexture, Texture } from 'pixi.js';
import { PUPPETS, type PuppetName } from './cast';
import type { Actor } from './draw/types';
import { type Act, bones, mix, type Pose, poseFor, scaleOf, shapeOf, smooth } from './motion';

/** The picture a puppet is drawn into: its size and the point between the feet, in game pixels. */
export const FIGURE = { w: 150, h: 128, x: 75, y: 112 };
const { max, min } = Math;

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

/** A character on the stage: its pieces, and what it was doing. */
class Puppet {
  root = new Container();
  picture = RenderTexture.create({ width: FIGURE.w, height: FIGURE.h, resolution: 2 });
  private parts: { geometry: MeshGeometry; at: number[]; w: number[][] }[] = [];
  private names: string[];
  private doing = '';
  private since = 0;
  private from?: Pose;
  private last?: Pose;
  private drawn = '';
  private seed: number;
  constructor(
    readonly name: PuppetName,
    seed: number,
  ) {
    const d = PUPPETS[name].data;
    this.names = d.bones;
    this.seed = seed;
    for (const l of d.layers) {
      const geometry = new MeshGeometry({
        positions: new Float32Array(l.at),
        uvs: new Float32Array(l.uv),
        indices: new Uint32Array(l.tris),
      });
      geometry.batchMode = 'no-batch';
      this.root.addChild(new Mesh({ geometry, texture: Texture.EMPTY }));
      this.parts.push({ geometry, at: l.at, w: l.w });
    }
  }
  /** Changes to another version of the painting. */
  wear(sheet: Texture): void {
    for (const m of this.root.children as Mesh[]) if (m.texture !== sheet) m.texture = sheet;
  }
  show(renderer: Renderer, a: Actor, act: Act, t: number, detail: number): Texture {
    const s = shapeOf(this.name);
    const id = `${act.gait ?? ''}|${act.mood ?? ''}|${act.asleep ? 'z' : ''}${act.off ? 'o' : ''}`;
    if (id !== this.doing) {
      this.from = this.last;
      this.since = t;
      this.doing = id;
    }
    let pose = poseFor(s, this.name, a, act, t, this.seed);
    const k = (t - this.since) / (act.gait === 'leap' ? 0.08 : 0.2);
    if (this.from && k >= 0 && k < 1) pose = mix(this.from, pose, smooth(k));
    this.last = pose;
    const all = bones(s, pose);
    const js = this.names.map((n) => all.get(n)!);
    for (const part of this.parts) {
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
  return p.show(renderer, a, act, time, detail);
}
/** Forgets everyone who isn't in this heist. */
export function clearPuppets(keep: Actor[] = []): void {
  for (const [a, p] of cast)
    if (!keep.includes(a)) {
      p.destroy();
      cast.delete(a);
    }
}
