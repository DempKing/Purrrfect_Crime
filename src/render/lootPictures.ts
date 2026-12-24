// Loot pictures (art/models/loot_*.webp), prepared by tools/prep-art.mjs.
import { Assets, Texture } from 'pixi.js';
import type { LootCategory } from '../core/level';
import { lootIconUrl, lootSlug } from '../ui/lootIcons';
import { NAMED_LOOT_ART } from './lootArt.gen';

/** Stored pixels per game pixel (LOOT_SCALE in tools/prep-art.mjs). */
const LOOT_SCALE = 4.5;
const loot = new Map<string, { tex: Texture; w: number; h: number }>();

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

/** Loads the loot pictures that every heist can use. */
export async function loadLoot(): Promise<void> {
  if (loot.size) return;
  await Promise.all(
    Object.entries(NAMED_LOOT_ART).map(([key, art]) =>
      Assets.load({ src: art.url, parser: 'texture' }).then((tex: Texture) => {
        loot.set(`named:${key}`, { tex, w: art.w / LOOT_SCALE, h: art.h / LOOT_SCALE });
      }),
    ),
  );
}
