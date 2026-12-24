// The scenes: a 3D background with the cast standing in it, drawn live. The title screen, the cutscenes and
// the rooftop photos all come from here. The backgrounds and their cameras are made by tools/plates.
import { PerspectiveCamera, Vector3 } from 'three';
import cameras from '../../art/plates/cameras.json';
import { type Actor, drawCast, INDOORS, type Lens, type Light, stageReady } from '../render/models/stage';
import alley from '../../art/plates/alley.webp';
import belfry from '../../art/plates/belfry.webp';
import citymap from '../../art/plates/citymap.webp';
import den1 from '../../art/plates/den1.webp';
import den2 from '../../art/plates/den2.webp';
import den3 from '../../art/plates/den3.webp';
import museum from '../../art/plates/museum.webp';
import parlor_sofa from '../../art/plates/parlor_sofa.webp';
import parlor_stool from '../../art/plates/parlor_stool.webp';
import parlor_window from '../../art/plates/parlor_window.webp';
import rooftop from '../../art/plates/rooftop.webp';

export type PlateName = keyof typeof cameras;
const PLATES: Record<PlateName, string> = {
  alley,
  belfry,
  citymap,
  den1,
  den2,
  den3,
  museum,
  parlor_sofa,
  parlor_stool,
  parlor_window,
  rooftop,
};

/** The background's own picture, for a page that only wants that. */
export const plateUrl = (name: PlateName): string => PLATES[name];

const loaded = new Map<PlateName, Promise<HTMLImageElement>>();
/** Loads a background, once. */
export function plate(name: PlateName): Promise<HTMLImageElement> {
  let p = loaded.get(name);
  if (!p) {
    p = (async () => {
      const img = new Image();
      img.src = PLATES[name];
      await img.decode();
      return img;
    })();
    loaded.set(name, p);
  }
  return p;
}

export interface Shot {
  plate: PlateName;
  /** What to keep in view: a point (0..1 each way) and how close (1 = as much of the picture as fits). */
  focus?: [x: number, y: number];
  zoom?: number;
  cast: Actor[];
  light: Partial<Light>;
  /** Painted on the background before the cast come on; `to` turns a place in the scene into a canvas point. */
  paint?: (ctx: CanvasRenderingContext2D, to: (at: [number, number, number]) => [number, number]) => void;
  /** Part of the background that stands in front of the cast: its outline, in 0..1 of the picture. */
  front?: [x: number, y: number][];
  /** How shadows fall, for each unit of height, and how dark they are. */
  shadow?: { slant: [number, number]; dark: number; floor?: number };
}

/** By moonlight, with a lamp somewhere low to the left. */
export const NIGHT: Partial<Light> = {
  lamp: [-0.78, 0.5, 0.5],
  color: [1.35, 0.98, 0.6],
  below: [0.07, 0.06, 0.1],
  above: [0.2, 0.26, 0.52],
  moon: [0.75, 0.95, 1.6],
  moonlit: 0.8,
  exposure: 0.95,
};

/** Draws one moment of a shot. The background has to have loaded. */
export function drawShot(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  shot: Shot,
  time: number,
): boolean {
  const ctx = canvas.getContext('2d')!;
  const cam = cameras[shot.plate] as Lens;
  const { width: w, height: h } = canvas;
  const scale = Math.max(w / cam.w, h / cam.h) * (shot.zoom ?? 1);
  const [vw, vh] = [w / scale, h / scale];
  const [fx, fy] = shot.focus ?? [0.5, 0.5];
  const keep = (at: number, size: number, all: number) =>
    Math.max(0, Math.min(all - size, at * all - size / 2));
  const view = { x: keep(fx, vw, cam.w), y: keep(fy, vh, cam.h), w: vw, h: vh };
  const k = img.naturalWidth / cam.w;
  ctx.globalAlpha = 1;
  ctx.drawImage(img, view.x * k, view.y * k, vw * k, vh * k, 0, 0, w, h);
  if (shot.paint) {
    const to = projector(cam);
    shot.paint(ctx, (at) => {
      const [x, y] = to(at);
      return [((x * cam.w - view.x) / vw) * w, ((y * cam.h - view.y) / vh) * h];
    });
  }
  const ok = drawCast(
    canvas,
    shot.cast.map((actor) => ({ who: keyOf(canvas, actor.name), actor })),
    cam,
    view,
    { ...INDOORS, ...shot.light },
    shot.shadow ?? { slant: [0.2, 0.35], dark: 0.55 },
    time,
  );
  if (shot.front) {
    ctx.save();
    ctx.beginPath();
    for (const [x, y] of shot.front)
      ctx.lineTo(((x * cam.w - view.x) / vw) * w, ((y * cam.h - view.y) / vh) * h);
    ctx.clip();
    ctx.drawImage(img, view.x * k, view.y * k, vw * k, vh * k, 0, 0, w, h);
    ctx.restore();
  }
  return ok;
}
/** Turns places in a scene into places in its picture (0..1 each way). */
function projector(cam: Lens): (at: [number, number, number]) => [number, number] {
  const c = new PerspectiveCamera(cam.fov, cam.w / cam.h, 0.1, 100);
  c.position.set(cam.at[0], cam.at[1], cam.at[2]);
  c.lookAt(cam.to[0], cam.to[1], cam.to[2]);
  c.updateMatrixWorld();
  return (at) => {
    const v = new Vector3(...at).project(c);
    return [v.x / 2 + 0.5, 0.5 - v.y / 2];
  };
}
/** Each canvas remembers how its own cast were standing, so that they move from pose to pose. */
const keys = new WeakMap<HTMLCanvasElement, Map<string, object>>();
function keyOf(canvas: HTMLCanvasElement, name: string): object {
  let m = keys.get(canvas);
  if (!m) keys.set(canvas, (m = new Map()));
  let k = m.get(name);
  if (!k) m.set(name, (k = {}));
  return k;
}

const calm = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('reduce-motion');

/**
 * Plays a scene on a canvas until it leaves the page. `at` gives the shot for each moment (in seconds).
 * On a slow device it draws fewer, smaller frames, and in the end holds still; with motion reduced, one still.
 */
export function playShot(canvas: HTMLCanvasElement, at: (time: number) => Shot): void {
  if (!stageReady()) canvas.classList.add('flat');
  const start = performance.now();
  let sharp = Math.min(devicePixelRatio || 1, 1.75);
  let slow = 0;
  let last = 0;
  let tick = 0;
  let hung = 0;
  let stopped = false;
  let busy = false;
  let images: Partial<Record<PlateName, HTMLImageElement>> = {};
  const draw = (time: number): void => {
    const shot = at(time);
    const img = images[shot.plate];
    if (!img) {
      if (busy) return;
      busy = true;
      void plate(shot.plate).then((i) => {
        images = { ...images, [shot.plate]: i };
        busy = false;
        if (still) draw(time);
      });
      return;
    }
    const w = Math.round(canvas.clientWidth * sharp);
    const h = Math.round(canvas.clientHeight * sharp);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    drawShot(canvas, img, shot, time);
    canvas.classList.add('shown');
  };
  const still = calm();
  if (still) {
    draw(2);
    const again = () => (canvas.isConnected ? draw(2) : removeEventListener('resize', again));
    addEventListener('resize', again);
    return;
  }
  const frame = (now: number) => {
    if (!canvas.isConnected || stopped) return;
    requestAnimationFrame(frame);
    if (slow > 24 && ++tick % 2) return;
    draw((now - start) / 1000);
    // Judged by the time from frame to frame, as most of the drawing happens after this function returns.
    const gap = now - last;
    // One long gap is a tab coming back; several in a row is a device that can't keep up.
    hung = last && gap > 1000 ? hung + 1 : 0;
    if (last && gap < 1000) slow += (gap / (slow > 24 ? 2 : 1) - slow) * 0.08;
    last = now;
    if ((slow > 34 || hung > 1) && sharp > 0.5) {
      sharp = Math.max(0.5, sharp * 0.8);
      slow = 20;
    }
    // Far too slow even at its smallest: hold the picture still, so the buttons over it stay quick.
    if (hung > 3 || slow > 150) stopped = true;
  };
  requestAnimationFrame(frame);
}
