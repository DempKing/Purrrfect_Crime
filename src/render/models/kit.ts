// Builds the 3D characters out of code: a set of bones, and soft shapes stuck to them that become one skinned
// mesh. Lengths are game pixels (a tile is 96 wide on screen); y is up and characters look along +z.
import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  Matrix4,
  Quaternion,
  Skeleton,
  Vector3,
} from 'three';

/** How many game pixels a model's unit is drawn at. */
export const GROW = 1.3;
/** A tile's side along the floor, in the model's units. */
export const TILE = (96 * Math.SQRT1_2) / GROW;

export type V3 = [number, number, number];
/** Which bone a point follows: one bone, or a mix of two (the second's share, 0..1). */
export type Weight = string | ((p: Vector3, t: number) => [string, string, number]);
/** A flat color, or one worked out from the point on the shape (-1..1 each way) and how far along it is. */
export type Paint = number | ((d: Vector3, t: number, p: Vector3) => number);

/** What a shape is made of, which decides how it takes the light. */
export const STUFF = { smooth: 0, fur: 1, cloth: 2, metal: 3, eye: 4 } as const;

export interface ShapeOpts {
  paint: Paint;
  bone: Weight;
  stuff?: keyof typeof STUFF; // smooth (leather, horn, glass) if not set
  gloss?: number; // 0..1: how polished (for an eye: 1 = a slit pupil, 0 = a round one)
  glow?: number; // 0..1: how much light it gives off itself (lamps)
  fur?: number | ((d: Vector3) => number); // how long its fur is, in the model's units
  detail?: number; // more or fewer triangles (1 = normal)
}

export class Kit {
  /** `fine` sets the triangles against the speed: a heist uses fewer than a portrait. */
  constructor(private fine = 1) {}
  readonly bones: { name: string; parent: string | null; at: Vector3 }[] = [];
  private index = new Map<string, number>();
  private pos: number[] = [];
  private normal: number[] = [];
  private color: number[] = [];
  private finish: number[] = [];
  private grain: number[] = [];
  private skinI: number[] = [];
  private skinW: number[] = [];
  private tris: number[] = [];

  /** Adds a bone, placed in the model's space (not its parent's). */
  bone(name: string, parent: string | null, at: V3): void {
    this.index.set(name, this.bones.length);
    this.bones.push({ name, parent, at: new Vector3(...at) });
  }

  hasBone(name: string): boolean {
    return this.index.has(name);
  }

  /**
   * A grid of points closed in one direction (u goes all the way around) and running from one end to the
   * other in v. Each end is a single point or is left open.
   */
  private surface(
    nu: number,
    nv: number,
    point: (u: number, v: number) => { p: Vector3; d: Vector3; g?: [number, number] },
    size: [around: number, long: number], // for the grain of fur and cloth
    o: ShapeOpts,
  ): void {
    const base = this.pos.length / 3;
    const first = this.tris.length;
    const pts: Vector3[] = [];
    const c = new Color();
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        // (The last column is the first one again, so that the grain can run right round.)
        const { p, d, g } = point((i % nu) / nu, j / nv);
        pts.push(p);
        this.pos.push(p.x, p.y, p.z);
        const paint = typeof o.paint === 'number' ? o.paint : o.paint(d, j / nv, p);
        c.setRGB(((paint >> 16) & 255) / 255, ((paint >> 8) & 255) / 255, (paint & 255) / 255);
        this.color.push(c.r, c.g, c.b);
        this.finish.push(o.gloss ?? 0, o.glow ?? 0, typeof o.fur === 'function' ? o.fur(d) : (o.fur ?? 0));
        const [gu, gv] = g ?? [(i / nu) * size[0], (j / nv) * size[1]];
        this.grain.push(gu, gv, STUFF[o.stuff ?? 'smooth']);
        const w: [string, string, number] =
          typeof o.bone === 'string' ? [o.bone, o.bone, 0] : o.bone(p, j / nv);
        this.skinI.push(this.id(w[0]), this.id(w[1]), 0, 0);
        this.skinW.push(1 - w[2], w[2], 0, 0);
      }
    const normals = pts.map(() => new Vector3());
    const e1 = new Vector3();
    const e2 = new Vector3();
    const tri = (a: number, b: number, d: number) => {
      this.tris.push(base + a, base + b, base + d);
      e1.subVectors(pts[b], pts[a]);
      e2.subVectors(pts[d], pts[a]);
      e1.cross(e2);
      normals[a].add(e1);
      normals[b].add(e1);
      normals[d].add(e1);
    };
    const row = nu + 1;
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        tri(j * row + i, j * row + i + 1, (j + 1) * row + i);
        tri(j * row + i + 1, (j + 1) * row + i + 1, (j + 1) * row + i);
      }
    for (let j = 0; j <= nv; j++) {
      const [a, b] = [normals[j * row], normals[j * row + nu]];
      a.add(b);
      b.copy(a);
    }
    // Every point of a closed end is the same point: give them the same normal, so it isn't creased.
    for (const j of [0, nv]) {
      const ring = normals.slice(j * row, j * row + row);
      if (pts[j * row].distanceTo(pts[j * row + (nu >> 1)]) > 0.01) continue;
      const sum = ring.reduce((a, n) => a.add(n), new Vector3());
      for (const n of ring) n.copy(sum);
    }
    // Shapes can be described in either direction: turn an inside-out one the right way round.
    let volume = 0;
    for (let i = first; i < this.tris.length; i += 3) {
      const [a, b, d] = [0, 1, 2].map((k) => pts[this.tris[i + k] - base]);
      volume += a.dot(e1.crossVectors(b, d));
    }
    if (volume < 0) {
      for (let i = first; i < this.tris.length; i += 3)
        [this.tris[i], this.tris[i + 1]] = [this.tris[i + 1], this.tris[i]];
      for (const n of normals) n.negate();
    }
    for (const n of normals) {
      n.normalize();
      this.normal.push(n.x, n.y, n.z);
    }
  }

  /** A ball, squashed to `r`, turned by `turn`, and pushed about by `sculpt` (which gets the unit ball). */
  ball(at: V3, r: V3, o: ShapeOpts & { sculpt?: (d: Vector3) => void; turn?: V3; facing?: boolean }): void {
    const k = (o.detail ?? 1) * this.fine;
    const size = Math.max(...r);
    const nu = Math.max(8, Math.round((10 + size * 1.3) * k));
    const nv = Math.max(6, Math.round((7 + size * 0.9) * k));
    const q = turned(o.turn);
    this.surface(
      nu,
      nv,
      (u, v) => {
        const a = -u * Math.PI * 2;
        const b = v * Math.PI;
        const d = new Vector3(Math.sin(b) * Math.sin(a), Math.cos(b), Math.sin(b) * Math.cos(a));
        // `facing` puts the pole at the front, so that the points gather there and the grain runs back from it.
        if (o.facing) d.set(d.x, -d.z, d.y);
        const p = d.clone();
        o.sculpt?.(p);
        p.set(p.x * r[0], p.y * r[1], p.z * r[2]).applyQuaternion(q);
        const g: [number, number] | undefined = o.stuff === 'eye' ? [d.x, d.y] : undefined;
        return { p: p.add(new Vector3(...at)), d, g };
      },
      [size * 6, size * 3],
      o,
    );
  }

  /** A soft tube through `pts` with a radius at each, rounded at both ends. `flat` squashes it sideways. */
  tube(pts: V3[], radii: number[], o: ShapeOpts & { flat?: number; round?: boolean }): void {
    const curve = new CatmullRomCurve3(pts.map((p) => new Vector3(...p)));
    const k = (o.detail ?? 1) * this.fine;
    const size = Math.max(...radii);
    const nu = Math.max(6, Math.round((7 + size * 1.1) * k));
    const body = Math.max(4, Math.round((pts.length - 1) * 4 * k));
    const caps = 3;
    const nv = body + caps * 2;
    const ends = [radii[0], radii[radii.length - 1]];
    // Carry one frame along the curve so the tube doesn't twist.
    const frames: { at: Vector3; x: Vector3; z: Vector3; t: number }[] = [];
    let x = new Vector3(1, 0, 0);
    for (let i = 0; i <= body; i++) {
      const t = i / body;
      const dir = curve.getTangent(t);
      if (Math.abs(x.dot(dir)) > 0.95) x = new Vector3(0, 0, 1);
      x = x.clone().addScaledVector(dir, -x.dot(dir)).normalize();
      frames.push({ at: curve.getPoint(t), x, z: new Vector3().crossVectors(dir, x), t });
    }
    this.surface(
      nu,
      nv,
      (u, v) => {
        const row = Math.round(v * nv);
        const i = Math.max(0, Math.min(body, row - caps));
        const f = frames[i];
        const over = row < caps ? caps - row : row > body + caps ? row - body - caps : 0;
        const s = f.t * (radii.length - 1);
        const n = Math.min(radii.length - 2, Math.floor(s));
        const smooth = (s - n) * (s - n) * (3 - 2 * (s - n));
        const r = radii[n] + (radii[n + 1] - radii[n]) * smooth;
        const b = (over / caps) * (Math.PI / 2);
        const rr = o.round === false ? (over === caps ? 0 : r) : r * Math.cos(b);
        const a = u * Math.PI * 2;
        const p = f.at
          .clone()
          .addScaledVector(f.x, Math.cos(a) * rr * (o.flat ?? 1))
          .addScaledVector(f.z, Math.sin(a) * rr);
        if (over && o.round !== false) {
          const dir = curve.getTangent(f.t).multiplyScalar(row < caps ? -1 : 1);
          p.addScaledVector(dir, Math.sin(b) * (row < caps ? ends[0] : ends[1]) * 0.9);
        }
        return { p, d: new Vector3(Math.cos(a), f.t, Math.sin(a)) };
      },
      [size * 6, curve.getLength()],
      typeof o.bone === 'string' && typeof o.paint === 'number'
        ? o
        : {
            ...o,
            // Along a tube, `t` is how far along the curve, not counting the rounded ends.
            bone:
              typeof o.bone === 'string'
                ? o.bone
                : (p, v) => (o.bone as (p: Vector3, t: number) => [string, string, number])(p, along(v)),
            paint:
              typeof o.paint === 'number'
                ? o.paint
                : (d, v, p) => (o.paint as (d: Vector3, t: number, p: Vector3) => number)(d, along(v), p),
          },
    );
    function along(v: number): number {
      return Math.max(0, Math.min(1, (v * nv - caps) / body));
    }
  }

  /** Stacked rings [y, half width, half depth, how far forward]: torsos, hats, skirts. */
  stack(
    at: V3,
    rings: [number, number, number, number?][],
    o: ShapeOpts & { turn?: V3; smooth?: number },
  ): void {
    const size = Math.max(...rings.map((r) => Math.max(r[1], r[2])));
    const nu = Math.max(10, Math.round((10 + size * 1.4) * (o.detail ?? 1) * this.fine));
    const q = turned(o.turn);
    // Rounded off between the rings, with enough rows for the colors to have clean edges.
    const steps = o.smooth ?? 1;
    const curve = new CatmullRomCurve3(
      rings.map((r) => new Vector3(r[1], r[0], r[2])),
      false,
      'centripetal',
    );
    const shift = (t: number) => {
      const s = t * (rings.length - 1);
      const i = Math.min(rings.length - 2, Math.floor(s));
      return (rings[i][3] ?? 0) + ((rings[i + 1][3] ?? 0) - (rings[i][3] ?? 0)) * (s - i);
    };
    const rows = (rings.length - 1) * steps + 1;
    const fine = Array.from({ length: rows }, (_, i): [number, number, number, number] => {
      const t = i / (rows - 1);
      const p = curve.getPoint(t);
      return [p.y, p.x, p.z, shift(t)];
    });
    const n = rows + 1;
    this.surface(
      nu,
      n,
      (u, v) => {
        const j = Math.round(v * n);
        const r = fine[Math.max(0, Math.min(rows - 1, j - 1))];
        const k = j === 0 || j === n ? 0 : 1;
        const a = u * Math.PI * 2;
        const p = new Vector3(Math.sin(a) * r[1] * k, r[0], Math.cos(a) * r[2] * k + r[3]);
        return {
          p: p.applyQuaternion(q).add(new Vector3(...at)),
          d: new Vector3(Math.sin(a), 0, Math.cos(a)),
        };
      },
      [size * 6, Math.abs(rings[rings.length - 1][0] - rings[0][0])],
      o,
    );
  }

  /** A ring (goggles, collars, belts), facing along +z before `turn`. */
  ring(at: V3, r: number, thick: number, o: ShapeOpts & { turn?: V3; squash?: number }): void {
    const q = turned(o.turn);
    const nu = 6;
    const nv = Math.max(this.fine > 1 ? 32 : 12, Math.round(r * 3 * this.fine));
    this.surface(
      nu,
      nv,
      (u, v) => {
        const a = v * Math.PI * 2;
        const b = u * Math.PI * 2;
        const rr = r + Math.cos(b) * thick;
        const p = new Vector3(Math.cos(a) * rr, Math.sin(a) * rr * (o.squash ?? 1), -Math.sin(b) * thick);
        return {
          p: p.applyQuaternion(q).add(new Vector3(...at)),
          d: new Vector3(Math.cos(a), Math.sin(a), 0),
        };
      },
      [thick * 6, r * 6],
      o,
    );
  }

  /** A thin sheet with two sides (capes, coat tails, ears). `at` gives the outer side; it's `thick` deep. */
  sheet(
    nu: number,
    nv: number,
    at: (u: number, v: number) => Vector3,
    thick: number,
    inward: (u: number, v: number) => Vector3,
    o: Omit<ShapeOpts, 'paint'> & { outer: Paint; inner: Paint },
  ): void {
    // Around the sheet: across the outside, then back along the inside.
    const n = nu * 2 + 2;
    const side = (u: number) => {
      const i = Math.round(u * n);
      return i <= nu ? { u: i / nu, out: true } : { u: (n - 1 - i) / nu, out: false };
    };
    const paint = (which: Paint, d: Vector3, t: number, p: Vector3) =>
      typeof which === 'number' ? which : which(d, t, p);
    this.surface(
      n,
      nv + 2,
      (u, v) => {
        const s = side(u);
        const row = Math.round(v * (nv + 2));
        const t = Math.max(0, Math.min(1, (row - 1) / nv));
        const end = row === 0 || row === nv + 2;
        const p = at(s.u, t).clone();
        p.addScaledVector(inward(s.u, t), s.out && !end ? 0 : end ? thick / 2 : thick);
        return { p, d: new Vector3(s.u * 2 - 1, t, s.out ? 1 : -1) };
      },
      [at(0, 0.5).distanceTo(at(0.5, 0.5)) * 4, at(0.5, 0).distanceTo(at(0.5, 1))],
      {
        ...o,
        paint: (d, _t, p) => paint(d.z > 0 ? o.outer : o.inner, d, d.y, p),
        bone:
          typeof o.bone === 'string'
            ? o.bone
            : (p, v) =>
                (o.bone as (p: Vector3, t: number) => [string, string, number])(
                  p,
                  Math.max(0, Math.min(1, (v * (nv + 2) - 1) / nv)),
                ),
      },
    );
  }

  /** One flat triangle, facing away from the middle of the model. */
  facet(
    a: Vector3,
    b: Vector3,
    c: Vector3,
    o: { paint: number; gloss: number; glow: number; bone: string },
  ): void {
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    const turned = n.dot(a) < 0;
    if (turned) n.negate();
    const base = this.pos.length / 3;
    // No two facets quite alike, so that they sparkle as they turn.
    const shade = 0.72 + 0.5 * Math.abs(Math.sin(a.x * 3.1 + b.y * 5.7 + c.z * 2.3));
    for (const p of turned ? [a, c, b] : [a, b, c]) {
      this.pos.push(p.x, p.y, p.z);
      this.normal.push(n.x, n.y, n.z);
      for (const s of [16, 8, 0]) this.color.push(Math.min(1, (((o.paint >> s) & 255) / 255) * shade));
      this.finish.push(o.gloss, o.glow, 0);
      this.grain.push(0, 0, STUFF.smooth);
      this.skinI.push(this.id(o.bone), this.id(o.bone), 0, 0);
      this.skinW.push(1, 0, 0, 0);
    }
    this.tris.push(base, base + 1, base + 2);
  }

  private id(name: string): number {
    const i = this.index.get(name);
    if (i === undefined) throw new Error(`No bone called ${name}`);
    return i;
  }

  /** The finished shape, ready to share between copies of the character. */
  geometry(): BufferGeometry {
    const g = new BufferGeometry();
    const f = (a: number[], n: number) => new BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.pos, 3));
    g.setAttribute('normal', f(this.normal, 3));
    g.setAttribute('color', f(this.color, 3));
    g.setAttribute('finish', f(this.finish, 3));
    g.setAttribute('grain', f(this.grain, 3));
    g.setAttribute('skinIndex', new BufferAttribute(new Uint16Array(this.skinI), 4));
    g.setAttribute('skinWeight', f(this.skinW, 4));
    g.setIndex(this.tris);
    return g;
  }

  /** A fresh set of bones in the resting pose. */
  skeleton(): { root: Bone; bones: Bone[]; skeleton: Skeleton; byName: Map<string, Bone> } {
    const byName = new Map<string, Bone>();
    const bones = this.bones.map((b) => {
      const bone = new Bone();
      bone.name = b.name;
      const parent = b.parent ? this.bones[this.id(b.parent)].at : new Vector3();
      bone.position.subVectors(b.at, parent);
      if (b.parent) byName.get(b.parent)!.add(bone);
      byName.set(b.name, bone);
      return bone;
    });
    const inverses = this.bones.map((b) => new Matrix4().makeTranslation(-b.at.x, -b.at.y, -b.at.z));
    return { root: bones[0], bones, skeleton: new Skeleton(bones, inverses), byName };
  }
}

function turned(t?: V3): Quaternion {
  const q = new Quaternion();
  if (!t) return q;
  const axis = (x: number, y: number, z: number, a: number) =>
    new Quaternion().setFromAxisAngle(new Vector3(x, y, z), a);
  return q
    .multiply(axis(0, 1, 0, t[1]))
    .multiply(axis(1, 0, 0, t[0]))
    .multiply(axis(0, 0, 1, t[2]));
}
/** 0..1 as x goes from a to b, eased. */
export function ease(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
