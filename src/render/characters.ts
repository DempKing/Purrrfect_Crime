// Character and loot pictures (art/models/anim_*.webp, loot_*.webp), prepared by tools/prep-art.mjs.
// Each character has 3 frames: standing and two stride frames (animated in draw/characters.ts).
import { Assets, Texture } from 'pixi.js';
import type { LootCategory } from '../core/level';
import { lootIconUrl, lootSlug } from '../ui/lootIcons';
import { NAMED_LOOT_ART } from './lootArt.gen';
import data from '../../art/sprites/chars.json';
import leo_idle from '../../art/sprites/chars/leo_idle.webp';
import leo_a from '../../art/sprites/chars/leo_a.webp';
import leo_b from '../../art/sprites/chars/leo_b.webp';
import luna_idle from '../../art/sprites/chars/luna_idle.webp';
import luna_a from '../../art/sprites/chars/luna_a.webp';
import luna_b from '../../art/sprites/chars/luna_b.webp';
import mittens_idle from '../../art/sprites/chars/mittens_idle.webp';
import mittens_a from '../../art/sprites/chars/mittens_a.webp';
import mittens_b from '../../art/sprites/chars/mittens_b.webp';
import sammy_idle from '../../art/sprites/chars/sammy_idle.webp';
import sammy_a from '../../art/sprites/chars/sammy_a.webp';
import sammy_b from '../../art/sprites/chars/sammy_b.webp';
import prof_idle from '../../art/sprites/chars/prof_idle.webp';
import prof_a from '../../art/sprites/chars/prof_a.webp';
import prof_b from '../../art/sprites/chars/prof_b.webp';
import guard_idle from '../../art/sprites/chars/guard_idle.webp';
import guard_a from '../../art/sprites/chars/guard_a.webp';
import guard_b from '../../art/sprites/chars/guard_b.webp';
import dog_idle from '../../art/sprites/chars/dog_idle.webp';
import dog_a from '../../art/sprites/chars/dog_a.webp';
import dog_b from '../../art/sprites/chars/dog_b.webp';
import robot_idle from '../../art/sprites/chars/robot_idle.webp';
import robot_a from '../../art/sprites/chars/robot_a.webp';
import robot_b from '../../art/sprites/chars/robot_b.webp';
import nightclaw_idle from '../../art/sprites/chars/nightclaw_idle.webp';
import nightclaw_a from '../../art/sprites/chars/nightclaw_a.webp';
import nightclaw_b from '../../art/sprites/chars/nightclaw_b.webp';

/** Picture files for each character's frames. */
const CHAR_FILES = {
  leo: { idle: leo_idle, a: leo_a, b: leo_b },
  luna: { idle: luna_idle, a: luna_a, b: luna_b },
  mittens: { idle: mittens_idle, a: mittens_a, b: mittens_b },
  sammy: { idle: sammy_idle, a: sammy_a, b: sammy_b },
  prof: { idle: prof_idle, a: prof_a, b: prof_b },
  guard: { idle: guard_idle, a: guard_a, b: guard_b },
  dog: { idle: dog_idle, a: dog_a, b: dog_b },
  robot: { idle: robot_idle, a: robot_a, b: robot_b },
  nightclaw: { idle: nightclaw_idle, a: nightclaw_a, b: nightclaw_b },
};

export type CharName = keyof typeof CHAR_FILES;
export type CharFrameName = 'idle' | 'a' | 'b';

export interface CharFrame {
  tex: Texture;
  /** Size and the point between the feet, in game pixels. */
  w: number;
  h: number;
  ax: number;
  ay: number;
}

const frames = new Map<string, CharFrame>();
const loot = new Map<string, { tex: Texture; w: number; h: number }>();

/** A character drawing's address, for the menus (the planning board's mugshots). */
export function charImageUrl(name: CharName, frame: CharFrameName = 'idle'): string {
  return CHAR_FILES[name][frame];
}

/** One frame of a character (undefined until loaded). */
export function charFrame(name: CharName, frame: CharFrameName): CharFrame | undefined {
  return frames.get(`${name}_${frame}`);
}

/** A loot picture by name: texture and size. */
export function lootPicture(name: string): { tex: Texture; w: number; h: number } | undefined {
  const own = loot.get(`named:${lootSlug(name)}`);
  if (own) return own;
  const icon = icons.get(name);
  return icon && { tex: icon, w: 40, h: 40 };
}

/** The picture's address, for the menus: the painted one, or the drawn one. */
export function lootPictureUrl(name: string, category?: LootCategory): string {
  return NAMED_LOOT_ART[lootSlug(name)]?.url ?? lootIconUrl(name, category);
}

const icons = new Map<string, Texture>();

/** Loads the loot pictures a heist needs. */
export async function loadLootIcons(list: { name: string; category: LootCategory }[]): Promise<void> {
  await Promise.all(
    list
      .filter((l) => !NAMED_LOOT_ART[lootSlug(l.name)] && !icons.has(l.name))
      .map(async (l) => {
        const img = new Image();
        img.src = lootIconUrl(l.name, l.category);
        await img.decode();
        icons.set(l.name, Texture.from(img));
      }),
  );
}

/** Loads all character pictures. */
export async function loadCharacters(): Promise<void> {
  if (frames.size) return;
  const s = data.scale;
  const jobs: Promise<void>[] = [];
  for (const [name, files] of Object.entries(CHAR_FILES))
    for (const [frame, src] of Object.entries(files))
      jobs.push(
        Assets.load({ src, parser: 'texture' }).then((tex: Texture) => {
          const m = (
            data.chars as Record<string, Record<string, { w: number; h: number; ax: number; ay: number }>>
          )[name][frame];
          frames.set(`${name}_${frame}`, { tex, w: m.w / s, h: m.h / s, ax: m.ax / s, ay: m.ay / s });
        }),
      );
  for (const [key, art] of Object.entries(NAMED_LOOT_ART))
    jobs.push(
      Assets.load({ src: art.url, parser: 'texture' }).then((tex: Texture) => {
        loot.set(`named:${key}`, { tex, w: art.w / data.lootScale, h: art.h / data.lootScale });
      }),
    );
  await Promise.all(jobs);
}
