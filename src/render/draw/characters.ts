// Leo, the guards, the rival and NightClaw.
import type { Graphics } from 'pixi.js';
import { PUPPETS, type PuppetName } from '../cast';
import { project, screenDir } from '../iso';
import type { Act, Mood } from '../motion';
import { FIGURE, puppet } from '../puppet';
import { DIRS, type Guard, type RivalId, RIVALS } from '../../core/game';
import { frameFor, prop, type PropName } from '../props';
import type { HeistView } from '../view';
import { type Actor } from './types';
import { glow } from './shapes';
import { COL } from './style';
import { mark } from './overlays';

interface FigureOpts extends Act {
  lift?: number;
  alpha?: number;
  tint?: number;
  look?: string; // another version of the painting
  scale?: number;
  aura?: number; // the color of a soft glow behind them, so they stand out from a dark floor
}

/** Draws a painted character, moving. Returns where its head is (null until the paintings load). */
function figure(
  view: HeistView,
  g: Graphics,
  name: PuppetName,
  a: Actor,
  o: FigureOpts,
): { x: number; top: number } | null {
  if (!view.renderer) return null;
  // The way they're heading on screen, or the way they face. Straight up or down keeps the last side.
  const f =
    a.dir === undefined ? faceSprite(view, a) : screenDir(view.proj, Math.cos(a.dir), Math.sin(a.dir));
  if (Math.abs(f.x) > 0.12) a.flip = f.x > 0;
  const gait = a.gait ?? o.gait;
  const scale = o.scale ?? 1;
  const tex = puppet(
    view.renderer,
    a,
    name,
    o.look ?? 'plain',
    { ...o, gait },
    view.time,
    view.detail * scale,
  );
  if (!tex) return null;
  const s = project(view.proj, a.x, a.y, o.lift ?? 0);
  const up = gait === 'leap' ? a.bob : 0;
  const alpha = (o.alpha ?? 1) * (1 - (o.hide ?? 0) * 0.5);
  const low = gait === 'crawl' || gait === 'leap';
  const wide = name === 'dog' ? 27 : low ? 23 : 17;
  if (gait === 'crawl') g.ellipse(s.x, s.y - 4, 26, 13).stroke({ width: 2, color: COL.duct, alpha: 0.9 });
  else {
    // A soft shadow, smaller the higher they are.
    const k = 1 - Math.min(0.7, up / 50);
    g.ellipse(s.x, s.y, wide * 1.25 * k, wide * 0.62 * k).fill({ color: 0x05061c, alpha: 0.2 * k });
    g.ellipse(s.x, s.y, wide * k, wide * 0.48 * k).fill({ color: 0x05061c, alpha: 0.32 * k });
  }
  const tall =
    PUPPETS[name].tall *
    scale *
    (gait === 'crawl' ? 0.66 : gait === 'sneak' ? 0.88 : 1) *
    (1 - (o.hide ?? 0) * 0.4);
  if (o.aura !== undefined) glow(g, s.x, s.y - up - tall * 0.5, 46, 50, o.aura, 0.4 * alpha);
  g.setFillStyle({ color: 0xffffff, alpha });
  g.texture(
    tex,
    o.tint ?? 0xffffff,
    s.x - FIGURE.x * scale,
    s.y - up - FIGURE.y * scale + 3,
    FIGURE.w * scale,
    FIGURE.h * scale,
  );
  g.setFillStyle({ color: 0xffffff, alpha: 1 });
  return { x: s.x, top: s.y - up - tall };
}
/** Characters are a little darker in the dark, so you can see who's in shadow. */
export function actorTint(view: HeistView, a: Actor, leo = false): number {
  const l = view.light[Math.floor(a.y)]?.[Math.floor(a.x)] ?? 1;
  return l === 0 ? (leo ? 0xdfe4ff : 0xb0b6de) : l === 1 ? 0xeeeef8 : 0xffffff;
}
/** Draws a baked 3D sprite at x,y (z px up, turned `turn` radians). False until the sprites load. */
export function sprite(
  view: HeistView,
  g: Graphics,
  name: PropName,
  x: number,
  y: number,
  z: number,
  turn: number,
  alpha = 1,
  tint = 0xffffff,
): boolean {
  const pr = prop(name);
  if (!pr) return false;
  const sp = project(view.proj, x, y, z);
  g.setFillStyle({ color: 0xffffff, alpha });
  g.texture(pr.frames[frameFor(turn, view.proj.angle)], tint, sp.x - pr.ax, sp.y - pr.ay, pr.w, pr.h);
  g.setFillStyle({ color: 0xffffff, alpha: 1 });
  return true;
}
/** How a guard is holding himself. */
function moodOf(guard: Guard, grinning: boolean): Mood {
  return grinning
    ? 'gotcha'
    : guard.mode === 'searching'
      ? 'angry'
      : guard.mode === 'suspicious'
        ? 'wary'
        : '';
}
/** A Robo-Guard (visor goes dark when powered down). */
export function drawRobo(
  view: HeistView,
  g: Graphics,
  a: Actor,
  guard: Guard,
  off: boolean,
  grinning: boolean,
): void {
  const r = figure(view, g, 'robot', a, {
    mood: moodOf(guard, grinning),
    off,
    tint: off ? 0x7a7e8c : actorTint(view, a),
  });
  if (!r) return;
  if (off) {
    const z = project(view.proj, a.x + 0.3, a.y - 0.3, 80);
    g.moveTo(z.x - 5, z.y)
      .lineTo(z.x + 5, z.y)
      .stroke({ width: 2, color: 0x9aa3b5 });
  } else mark(view, g, r.x, r.top, guard.mode === 'searching' || grinning ? '!' : '', 0xff3b30, 0xffd23f);
}
/** Floating Zs over a sleeping character. */
export function zzz(view: HeistView, g: Graphics, a: Actor, top?: number): void {
  const s = project(view.proj, a.x, a.y);
  for (let i = 0; i < 3; i++) {
    const t = (view.time * 0.8 + i / 3) % 1;
    const x = s.x + 10 + t * 14;
    const y = (top ?? s.y - 50) - 14 - t * 26;
    const z = 4 + i;
    g.moveTo(x - z, y - z)
      .lineTo(x + z, y - z)
      .lineTo(x - z, y + z)
      .lineTo(x + z, y + z)
      .stroke({ width: 2, color: 0xd8e4ff, alpha: 1 - t });
  }
}
/** Where a character's face is on screen. */
export function faceSprite(view: HeistView, a: Actor): { x: number; y: number } {
  const d = DIRS[a.facing];
  return screenDir(view.proj, d.x, d.y);
}
/** Leo Tuxedo. */
export function drawLeo(
  view: HeistView,
  g: Graphics,
  a: Actor,
  o: { inVent: boolean; lift: number; mood: Mood },
): void {
  const { inVent, lift } = o;
  figure(view, g, 'leo', a, {
    mood: o.mood,
    lift,
    alpha: inVent ? 0.55 : 1,
    gait: inVent ? 'crawl' : undefined,
    tint: actorTint(view, a, true),
    hide: view.leoHide,
    aura: 0x86a4ff,
  });
}
/** A rival thief, with a name tag and the prize if they have it. */
export function drawRival(view: HeistView, g: Graphics, a: Actor, id: RivalId, prize: boolean): void {
  const r = figure(view, g, id === 'paws' ? 'prof' : id, a, { tint: actorTint(view, a), scale: 0.97 });
  if (!r) return;
  if (prize)
    g.circle(r.x, r.top - 10, 7)
      .fill({ color: 0x3a2a4a })
      .stroke({ width: 2, color: COL.rival });
  const name = RIVALS[id].name;
  g.roundRect(r.x - name.length * 2.6, r.top - (prize ? 30 : 16), name.length * 5.2, 12, 4).fill({
    color: COL.rival,
    alpha: 0.85,
  });
}
/** NightClaw. */
export function drawNightClaw(view: HeistView, g: Graphics, a: Actor, guard: Guard, grinning: boolean): void {
  const r = figure(view, g, 'nightclaw', a, {
    mood: moodOf(guard, grinning),
    tint: actorTint(view, a),
  });
  if (!r) return;
  mark(
    view,
    g,
    r.x,
    r.top,
    grinning || guard.mode === 'searching' ? '!' : guard.mode === 'suspicious' ? '?' : '',
    0xb05cff,
    0xd9b8ff,
  );
}
/** A guard. Shows ? when suspicious and ! when searching. */
export function drawGuard(view: HeistView, g: Graphics, a: Actor, guard: Guard, grinning: boolean): void {
  const sniffer = guard.kind === 'sniffer';
  const r = figure(view, g, sniffer ? 'dog' : 'guard', a, {
    look: guard.kind === 'captain' || (guard.kind === 'sleepy' && guard.asleep) ? guard.kind : 'plain',
    asleep: guard.asleep,
    tint: actorTint(view, a),
    scale: guard.kind === 'captain' ? 1.12 : 1,
    aura: guard.asleep ? undefined : 0xff9a7a,
  });
  if (!r) return;
  if (sniffer && !guard.asleep) {
    // Sniffing the air in front of its nose.
    const dir = a.flip ? 1 : -1;
    const nx = r.x + dir * 24;
    const ny = r.top + 14;
    const t = (view.time * 1.5) % 1;
    for (const side of [-1, 1])
      g.moveTo(nx + dir * t * 10, ny + side * (4 + t * 6))
        .quadraticCurveTo(nx + dir * (6 + t * 10), ny, nx + dir * t * 10, ny - side * (4 + t * 6))
        .stroke({ width: 1.5, color: 0xd8e4ff, alpha: 1 - t });
  }
  if (guard.asleep) return zzz(view, g, a, r.top);
  mark(
    view,
    g,
    r.x,
    r.top,
    grinning || guard.mode === 'searching' ? '!' : guard.mode === 'suspicious' ? '?' : '',
    0xff3b30,
    0xffd23f,
  );
}
