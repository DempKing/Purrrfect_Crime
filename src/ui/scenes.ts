// Who stands where, in each scene.
import type { RivalId } from '../core/game';
import type { LootCategory } from '../core/level';
import type { PropName } from '../render/models/propshop';
import {
  aloft,
  crouched,
  handing,
  looming,
  pocketed,
  poised,
  showing,
  strapped,
  suave,
  talking,
} from '../render/models/stances';
import { NIGHT, type Shot } from './film';

/** The title screen: Leo on the edge of a roof, and everyone else in the business behind him. */
export function titleShot(aspect: number, t = 0): Shot {
  const wide = aspect > 1.1;
  return {
    plate: 'rooftop',
    // On a squarer screen the menu takes more of the width: look further right, so nobody stands behind it.
    focus: wide ? [0.5 + Math.max(0, 1.78 - aspect) * 0.25 + Math.sin(t * 0.09) * 0.006, 0.5] : [0.57, 0.5],
    zoom: 1.02 + Math.sin(t * 0.13) * 0.012,
    light: NIGHT,
    shadow: { slant: [-0.35, 1.1], dark: 0.5 },
    cast: [
      { name: 'leo', at: [0.16, 0, 1.15], yaw: -0.12, move: { id: '', load: 0.7 }, tune: suave },
      { name: 'mittens', at: [-0.24, 0, 0.72], yaw: 0.3, move: { id: '', load: 0.4 }, tune: crouched },
      { name: 'luna', at: [0.86, 0, 0.55], yaw: -0.3, move: { id: '' }, tune: poised },
      { name: 'sammy', at: [1.27, 0, 0.12], yaw: -0.5, move: { id: '', load: 0.5 }, tune: pocketed },
      { name: 'prof', at: [-0.2, 0, -0.42], yaw: 0.2, move: { id: '' }, tune: strapped },
      { name: 'nightclaw', at: [0.56, 0.15, -0.72], yaw: 0.1, move: { id: '' }, tune: looming },
    ],
  };
}

/** What a prize looks like in somebody's paw, going by its name. */
export function propFor(prize: string, category?: LootCategory): PropName {
  const p = prize.toLowerCase();
  if (/clock|watch|astrolabe|music box|sextant|compass|telescope|automaton|clockwork/.test(p)) return 'watch';
  if (/pearl|egg|bell|globe/.test(p)) return 'pearl';
  if (/necklace|moon|collar|pendant|tiara|crown|meteorite|comet|star/.test(p)) return 'necklace';
  if (/diamond|sapphire|emerald|ruby|opal|topaz|quartz|jade|gem|siam|crystal|swan|prism/.test(p))
    return 'gem';
  if (category === 'painting') return 'canvas';
  return category === 'jewel' ? 'gem' : 'idol';
}

/** The rooftop photo after a heist: whoever got the prize, holding it up to the moon. */
export function prizeShot(who: RivalId | 'leo', prop: PropName): Shot {
  const name = who === 'paws' ? 'prof' : who;
  return {
    plate: 'rooftop',
    focus: [0.585, 0.5],
    zoom: 1.12,
    light: { ...NIGHT, exposure: 1.05 },
    shadow: { slant: [-0.3, 1], dark: 0.45 },
    cast: [
      {
        name,
        at: [0.36, 0, 0.55],
        yaw: -0.15,
        move: { id: '', load: 0.9 },
        tune: aloft,
        holds: {
          prop,
          bone: 'handL',
          at: [-0.8, HELD[prop], prop === 'necklace' ? 3.4 : 1.4],
          turn: [Math.PI, 0.3, 0],
        },
      },
    ],
  };
}
/** How far past the wrist each thing is held. */
const HELD: Record<PropName, number> = {
  watch: -10,
  necklace: 1,
  pearl: -9.2,
  gem: -9.5,
  idol: -10,
  canvas: -4.6,
  collar: -8,
};

const LAMP: Shot['light'] = {
  lamp: [0.4, 0.85, 0.15],
  color: [1.9, 1.35, 0.78],
  below: [0.1, 0.075, 0.08],
  above: [0.22, 0.22, 0.36],
  moon: [0.75, 0.62, 0.75],
  side: 1,
  moonlit: 0.4,
};

/** A conversation: whose line it is, and when they started it. */
export type Scene = (time: number, line: number, since: number) => Shot;

/** Under the street lamp, where the narrator buys Leo's first haul. */
export const alleyScene: Scene = (_t, line, since) => ({
  plate: 'alley',
  focus: [0.5, 0.5],
  zoom: 1.04,
  light: LAMP,
  shadow: { slant: [-0.25, 0.25], dark: 0.6 },
  cast: [
    {
      name: 'narrator',
      at: [0.36, 0, 0.25],
      yaw: -0.5,
      move: { id: '' },
      tune: line === 2 ? handing(since) : talking(since),
    },
    { name: 'leo', at: [-0.42, 0, 0.42], yaw: 0.85, move: { id: '', load: line < 2 ? 1 : 0.1 } },
  ],
});

/** Leo's new home, as he finds it. */
export const atticScene: Scene = (_t, _line, since) => ({
  plate: 'den1',
  focus: [0.5, 0.62],
  zoom: 1.35,
  light: {
    lamp: [-0.5, 0.75, 0.1],
    color: [1.55, 1.1, 0.68],
    below: [0.08, 0.07, 0.09],
    above: [0.22, 0.25, 0.42],
    moon: [0.6, 0.78, 1.4],
    moonlit: 0.7,
  },
  shadow: { slant: [0.1, 0.5], dark: 0.55 },
  cast: [
    { name: 'narrator', at: [-0.55, 0, 0.35], yaw: 0.55, move: { id: '' }, tune: talking(since) },
    { name: 'leo', at: [0.5, 0, 0.45], yaw: -0.5 + 0.5 * Math.sin(since * 0.4), move: { id: '', load: 0.1 } },
  ],
});

const DIAL: Shot['light'] = {
  lamp: [0.7, 0.45, 0.45],
  color: [1.25, 0.82, 0.48],
  below: [0.08, 0.08, 0.12],
  above: [0.26, 0.32, 0.55],
  moon: [0.95, 1.15, 1.85],
  side: -1,
  moonlit: 0.8,
};

/** Behind the great clock: the end of NightClaw's challenge. */
export const belfryScene: Scene = (_t, line, since) => {
  // He has his back to Leo until the tap on the shoulder.
  const turned = line > 0 || since > 2.2;
  const gone = line === 4 ? Math.max(0, Math.min(1, (since - 4.5) / 2.2)) : 0;
  return {
    plate: 'belfry',
    focus: [line === 1 || line === 3 ? 0.44 : 0.5, 0.5],
    zoom: line === 1 || line === 3 ? 1.4 : 1.05,
    light: DIAL,
    shadow: { slant: [0, 0.9], dark: 0.55 },
    cast: [
      {
        name: 'nightclaw',
        at: [-0.42 - gone * 1.6, 0, 0.05 - gone * 0.9],
        yaw: gone > 0 && gone < 1 ? -2 : turned ? 0.65 : 2.7,
        move: gone > 0 && gone < 1 ? { id: 'go', gait: 'walk', phase: gone * 2.6 } : { id: '' },
        tune: gone > 0 ? undefined : line === 0 ? looming : talking(since),
      },
      {
        name: 'leo',
        at: [0.5, 0, 0.35],
        yaw: -0.85,
        move: { id: '', load: 0.4 },
        tune: line >= 2 ? showing : undefined,
        holds:
          line >= 2
            ? { prop: 'collar', bone: 'handR', at: [0.8, -8, 1], turn: [1.2, 0, 0], size: 0.85 }
            : undefined,
      },
    ],
  };
};

/** The certificate's portrait. */
export function legendShot(): Shot {
  return {
    plate: 'belfry',
    focus: [0.56, 0.45],
    zoom: 1.25,
    light: { ...DIAL, side: 1 },
    shadow: { slant: [0, 0.9], dark: 0.5 },
    cast: [{ name: 'leo', at: [0.32, 0, 0.7], yaw: -0.1, move: { id: '', load: 0.5 }, tune: suave }],
  };
}
