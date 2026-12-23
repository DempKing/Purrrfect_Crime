// Drawing stage 1: the floor and everything painted on it (light, cones, reach outlines, the path).
import type { Level, Tile } from '../../core/level';
import {
  camerasActive,
  key,
  KIND_SIGHT,
  PRINT_TURNS,
  ROBO_RANGE,
  roboOff,
  sensorsActive,
  SIGHT_RANGE,
  type State,
  tileNow,
} from '../../core/game';
import { project } from '../iso';
import { CREAK, PLATE } from '../surfaces';
import type { HeistView } from '../view';
import { type Actor, type Frame, NEIGHBORS, type Overlay } from './types';
import { COL, hatchVision } from './style';
import { diamond, diamondOutline, glow, poolOnTile } from './shapes';
import { facade, floorTile, gap, grate, planks, plate, wallShadow } from './walls';
import { belt, paint } from './furniture';
import { decoyCard, drawAlert, keycard, pawPrint, region, riskMark, viewCone } from './overlays';

/** The floor color for a tile when there's no texture for it. */
function floorColor(level: Level, s: State, x: number, y: number): number {
  const t = tileNow(level, s, x, y);
  const odd = (x + y) % 2 === 1;
  if (t === 'floor' && level.tiles[y][x] === 'tidal') return odd ? 0xa58a5e : 0x9a8056; // wet sand
  if (t === 'exit') return COL.exit;
  if (t === 'marble') return odd ? COL.marbleA : COL.marbleB;
  if (t === 'squeaky') return odd ? 0x7a5634 : 0x6e4c2d;
  return odd ? COL.carpetA : COL.carpetB;
}

/** Tiles tall enough to shade the floor beside them. */
const SHADOWING = new Set<Tile | undefined>([
  'wall',
  'panel',
  'fuse',
  'switch',
  'door',
  'keydoor',
  'vault',
  'stack',
]);

/** Draws one tile into the cached floor picture: its texture or color, then light and shade. */
function drawCachedTile(view: HeistView, fr: Frame, level: Level, s: State, x: number, y: number): void {
  const fb = fr.fb!;
  const t = tileNow(level, s, x, y);
  const sand = t === 'floor' && level.tiles[y][x] === 'tidal';

  // Texture first; plain color if there isn't one.
  const skin =
    sand || t === 'exit'
      ? null
      : t === 'squeaky'
        ? CREAK
        : t === 'plate'
          ? PLATE
          : t === 'marble'
            ? view.look.marble
            : view.look.floor;
  const skinned = !!skin && floorTile(view, fb, x, y, skin);
  if (!skinned) diamond(view, fb, x, y, 0.5, floorColor(level, s, x, y), 1, COL.floorLine);
  if (t === 'squeaky' && !skinned) planks(view, fb, x, y);
  if (t === 'plate' && !skinned) plate(view, fb, x, y);
  if (t === 'paint') paint(view, fb, x, y);

  // Light: dark tiles shaded, lit tiles (and spotlights) brightened.
  const spotlit =
    fr.spots.some((sp) => Math.hypot(x - sp.at.x, y - sp.at.y) <= sp.radius + 0.01) || fr.beam.has(key(x, y));
  const l = spotlit ? 2 : fr.light[y][x];
  if (l === 0) diamond(view, fb, x, y, 0.5, 0x080c36, 0.6);
  else if (l === 1) diamond(view, fb, x, y, 0.5, 0x23368c, 0.2);
  else diamond(view, fb, x, y, 0.5, spotlit ? 0xfff6d8 : COL.lampGlow, spotlit ? 0.3 : 0.1);
  // Each lamp's pool, brightest underneath it, on the tiles it reaches.
  if (l > 0)
    level.lamps.forEach((lamp, i) => {
      const reach = lamp.radius + 2.2;
      if (s.lampsOff.includes(i) || Math.hypot(x - lamp.at.x, y - lamp.at.y) > reach) return;
      poolOnTile(view, fb, x, y, lamp.at, reach, 0xffc56a, l === 2 ? 0.62 : 0.4);
    });
  // Walls ground themselves with a shadow at their foot.
  for (const n of NEIGHBORS)
    if (SHADOWING.has(level.tiles[y + n.y]?.[x + n.x])) wallShadow(view, fb, x, y, n.x, n.y);

  if (t === 'grate') grate(view, fb, x, y);
  // In the vents or rafters, the floor below goes dark.
  if (fr.inVent || fr.inRafters) diamond(view, fb, x, y, 0.5, 0x02030a, 0.45);
}

/** Every floor tile: the cached picture (only when it changed) plus the per-frame highlights. */
export function drawFloor(view: HeistView, fr: Frame, level: Level, s: State, ov: Overlay): void {
  const f = fr.f;
  if (fr.fb) facade(view, fr.fb, level);
  for (let y = 0; y < level.h; y++)
    for (let x = 0; x < level.w; x++) {
      const t = tileNow(level, s, x, y);
      if (t === 'wall' || t === 'pillar' || t === 'stack' || t === 'panel' || t === 'fuse') continue;
      const k = key(x, y);

      // Gaps and tightropes have no floor.
      if (t === 'gap' || t === 'wire') {
        gap(view, f, level, x, y);
        continue;
      }
      if (t === 'keycard') keycard(view, f, x, y);
      if (t === 'belt-e' || t === 'belt-w') belt(view, f, x, y, t === 'belt-e' ? 1 : -1);
      if (fr.fb) drawCachedTile(view, fr, level, s, x, y);

      // Fish market: a faint shimmer where sniffers can't smell.
      if ((level.def.fishy ?? []).some((m) => x >= m.x && x < m.x + m.w && y >= m.y && y < m.y + m.h))
        diamond(view, f, x, y, 0.5, 0x6fd6a0, 0.07 + Math.sin(view.time * 1.5 + x * 0.7 + y) * 0.03);
      // Motion sensor zones pulse while they're on.
      if (level.motion[y][x] && sensorsActive(s))
        diamondOutline(view, f, x, y, COL.motion, 1, 0.1, 0.35 + Math.sin(view.time * 3) * 0.1);
      // Tiles a gadget can be aimed at.
      if (ov.targets.has(k)) {
        diamond(view, f, x, y, 0.4, COL.target, 0.28 + Math.sin(view.time * 5) * 0.08);
        diamondOutline(view, f, x, y, COL.target, 1.5, 0.12, 0.8);
      }
      // Danger marks on reachable tiles.
      const r = ov.risky.get(k);
      if (r && (ov.reach1.has(k) || ov.reach2.has(k))) riskMark(view, f, x, y, r.kind);
    }
}

/** Each guard's and camera's view cone, cut off by walls (not shown from the vents or rafters). */
export function drawViewCones(view: HeistView, fr: Frame, level: Level, s: State, guards: Actor[]): void {
  if (fr.inVent || fr.inRafters) return;
  guards.forEach((a, i) => {
    const g = s.guards[i];
    if (!g || g.asleep || roboOff(s, g) || s.status !== 'playing') return;
    const range = g.kind === 'robo' ? ROBO_RANGE * s.perks.sight : SIGHT_RANGE.lit * KIND_SIGHT[g.kind];
    const alert = g.mode !== 'patrol';
    viewCone(
      view,
      fr.f,
      level,
      s,
      a.x,
      a.y,
      a.facing,
      range,
      alert ? COL.danger : COL.vision,
      alert ? 0.2 : 0.13,
    );
  });
  for (const c of s.cameras) {
    if (!camerasActive(s, c)) continue;
    const cx = c.at.x + 0.5;
    const cy = c.at.y + 0.5;
    viewCone(view, fr.f, level, s, cx, cy, c.sweep[c.idx], c.range, COL.camera, 0.13);
    // Where it will point after the guards' turn.
    const next = c.sweep[(c.idx + 1) % c.sweep.length];
    if (next !== c.sweep[c.idx]) viewCone(view, fr.f, level, s, cx, cy, next, c.range, COL.camera, 0);
  }
}

/** In the vents or the rafters: the walkable layer drawn on the floor like a blueprint. */
export function drawLayerPlan(view: HeistView, fr: Frame, level: Level): void {
  const grid = fr.inVent ? level.ducts : fr.inRafters ? level.rafters : null;
  if (!grid) return;
  const color = fr.inVent ? COL.duct : COL.beam;
  for (let y = 0; y < level.h; y++)
    for (let x = 0; x < level.w; x++) {
      if (!grid[y][x]) continue;
      diamond(view, fr.f, x, y, 0.42, color, fr.inVent ? 0.18 : 0.2);
      diamondOutline(view, fr.f, x, y, color, 1.5, 0.08, 0.6);
    }
}

/** Marks on top of the floor: area outlines, decoys, paw prints, footprints, the path and the hovered tile. */
export function drawFloorMarks(view: HeistView, fr: Frame, s: State, ov: Overlay): void {
  const { f, p } = fr;

  // Area outlines: camera sight, guard sight, then reach (yellow = 2 AP, blue = 1 AP on top).
  region(view, f, ov.cameraVision, COL.camera, 1.8, 0.8, 0.12);
  region(view, f, ov.vision, COL.vision, 1.8, 0.85, 0.12, hatchVision);
  region(view, f, new Set([...ov.reach1, ...ov.reach2]), COL.reach2, 2.6, 0.95, 0);
  region(view, f, ov.reach1, COL.reach1, 2.6, 1, 0.13);

  for (const d of s.decoys) decoyCard(view, f, d);
  for (const pr of s.prints) pawPrint(view, f, pr, pr.turns / PRINT_TURNS);

  // Dots where the guards (and the rival) will step next turn.
  for (const fp of ov.footprints) {
    const sp = project(p, fp.x + 0.5, fp.y + 0.5);
    f.ellipse(sp.x, sp.y, 8, 4).fill({ color: COL.vision, alpha: 0.35 });
    f.ellipse(sp.x, sp.y, 4.5, 2.5).fill({ color: COL.step, alpha: 0.95 });
  }
  for (const fp of ov.rivalPath) {
    const sp = project(p, fp.x + 0.5, fp.y + 0.5);
    f.circle(sp.x - 3, sp.y, 3).fill({ color: COL.rival, alpha: 0.85 });
    f.circle(sp.x + 3, sp.y - 2, 3).fill({ color: COL.rival, alpha: 0.85 });
  }

  // The walk to the hovered tile, colored by danger, on a dark line so it reads on any floor.
  if (ov.path.length > 1) {
    ov.path.forEach((q, i) => {
      const c = project(p, q.x + 0.5, q.y + 0.5);
      if (i) f.lineTo(c.x, c.y);
      else f.moveTo(c.x, c.y);
    });
    f.stroke({ width: 9, color: 0x0a0c2a, alpha: 0.5, cap: 'round', join: 'round' });
  }
  for (let i = 1; i < ov.path.length; i++) {
    const a = project(p, ov.path[i - 1].x + 0.5, ov.path[i - 1].y + 0.5);
    const b = project(p, ov.path[i].x + 0.5, ov.path[i].y + 0.5);
    const d = ov.pathDanger.get(key(ov.path[i].x, ov.path[i].y)) ?? 0;
    const color = d === 2 ? COL.danger : d === 1 ? COL.warn : COL.path;
    f.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ width: 4, color, alpha: 0.95, cap: 'round' });
    f.ellipse(b.x, b.y, 7, 4).fill({ color });
  }

  for (const a of ov.alerts) drawAlert(view, f, a);

  // The hovered tile, in the color of the worst danger on the way there.
  if (ov.hover) {
    const worst = Math.max(0, ...ov.pathDanger.values());
    const color = worst === 2 ? COL.danger : worst === 1 ? COL.warn : COL.path;
    const c = project(p, ov.hover.x + 0.5, ov.hover.y + 0.5);
    glow(f, c.x, c.y, 62, 31, color, 0.4 + Math.sin(view.time * 5) * 0.1);
    diamondOutline(view, f, ov.hover.x, ov.hover.y, color, 3, 0.04, 1);
  }
}
