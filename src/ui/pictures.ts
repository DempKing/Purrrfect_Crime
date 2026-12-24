// The pictures used in the menus: the cast from their 3D models, and places rendered by tools/plates.
import { modelImage } from '../render/models/stage';
import { plateUrl } from './film';
import type { Ability, RivalId } from '../core/game';
import cat_leo from '../../art/sprites/pics/cat_leo.webp';
import cat_luna from '../../art/sprites/pics/cat_luna.webp';
import cat_mittens from '../../art/sprites/pics/cat_mittens.webp';
import cat_sammy from '../../art/sprites/pics/cat_sammy.webp';
import cat_prof from '../../art/sprites/pics/cat_prof.webp';
import boss_nightclaw from '../../art/sprites/pics/boss_nightclaw.webp';
import at_l0_corner_gallery from '../../art/plates/places/l0-corner-gallery.webp';
import at_l1_coin_museum from '../../art/plates/places/l1-coin-museum.webp';
import at_l2_clocktower from '../../art/plates/places/l2-clocktower.webp';
import at_l3_pawnbroker from '../../art/plates/places/l3-pawnbroker.webp';
import at_l4_opera_house from '../../art/plates/places/l4-opera-house.webp';
import at_l5_natural_history from '../../art/plates/places/l5-natural-history.webp';
import at_l6_egyptian_wing from '../../art/plates/places/l6-egyptian-wing.webp';
import at_l7_modern_art from '../../art/plates/places/l7-modern-art.webp';
import at_l8_gem_hall from '../../art/plates/places/l8-gem-hall.webp';
import at_l9_planetarium from '../../art/plates/places/l9-planetarium.webp';
import at_l10_mansion from '../../art/plates/places/l10-mansion.webp';
import at_l11_sky_garden from '../../art/plates/places/l11-sky-garden.webp';
import at_l12_glass_tower from '../../art/plates/places/l12-glass-tower.webp';
import at_l13_yacht_club from '../../art/plates/places/l13-yacht-club.webp';
import at_l14_observatory from '../../art/plates/places/l14-observatory.webp';
import at_l15_customs from '../../art/plates/places/l15-customs.webp';
import at_l16_lighthouse from '../../art/plates/places/l16-lighthouse.webp';
import at_l17_shipwreck from '../../art/plates/places/l17-shipwreck.webp';
import at_l18_fish_bank from '../../art/plates/places/l18-fish-bank.webp';
import at_l19_aquarium from '../../art/plates/places/l19-aquarium.webp';
import at_l20_grand_bank from '../../art/plates/places/l20-grand-bank.webp';
import at_l21_casino from '../../art/plates/places/l21-casino.webp';
import at_l22_mint from '../../art/plates/places/l22-mint.webp';
import at_l23_mischief from '../../art/plates/places/l23-mischief.webp';
import at_l24_treasury from '../../art/plates/places/l24-treasury.webp';
import at_nc_midnight_museum from '../../art/plates/places/nc-midnight-museum.webp';
import at_nc_lair from '../../art/plates/places/nc-lair.webp';
import g_decoy from '../../art/sprites/pics/g_decoy.webp';
import g_smoke from '../../art/sprites/pics/g_smoke.webp';
import g_emp from '../../art/sprites/pics/g_emp.webp';
import g_sardine from '../../art/sprites/pics/g_sardine.webp';
import g_treat from '../../art/sprites/pics/g_treat.webp';

export type Face = RivalId | 'leo' | 'nightclaw' | 'narrator' | 'fence';
/** Ready-made portraits, for a device that can't draw the 3D ones. */
const STILLS: Partial<Record<Face, string>> = {
  nightclaw: boss_nightclaw,
  leo: cat_leo,
  luna: cat_luna,
  mittens: cat_mittens,
  sammy: cat_sammy,
  paws: cat_prof,
};
/** A portrait of any of the cast: the same face as in the heists. */
export function portrait(who: Face): string {
  return modelImage(who === 'paws' ? 'prof' : who, 'face') ?? STILLS[who] ?? '';
}

/** The night city behind a heist. */
export const CITY_PICTURE = plateUrl('rooftop');

/** Icons for the gadgets and skills that have one. */
export const ABILITY_ICONS: Partial<Record<Ability, string>> = {
  'decoy-card': g_decoy,
  smoke: g_smoke,
  emp: g_emp,
  'cat-nap': g_sardine,
  'second-wind': g_treat,
};

/** Each heist's place at night (tools/plates/landmarks.py). */
const PLACES: Record<string, string> = {
  'l0-corner-gallery': at_l0_corner_gallery,
  'l1-coin-museum': at_l1_coin_museum,
  'l2-clocktower': at_l2_clocktower,
  'l3-pawnbroker': at_l3_pawnbroker,
  'l4-opera-house': at_l4_opera_house,
  'l5-natural-history': at_l5_natural_history,
  'l6-egyptian-wing': at_l6_egyptian_wing,
  'l7-modern-art': at_l7_modern_art,
  'l8-gem-hall': at_l8_gem_hall,
  'l9-planetarium': at_l9_planetarium,
  'l10-mansion': at_l10_mansion,
  'l11-sky-garden': at_l11_sky_garden,
  'l12-glass-tower': at_l12_glass_tower,
  'l13-yacht-club': at_l13_yacht_club,
  'l14-observatory': at_l14_observatory,
  'l15-customs': at_l15_customs,
  'l16-lighthouse': at_l16_lighthouse,
  'l17-shipwreck': at_l17_shipwreck,
  'l18-fish-bank': at_l18_fish_bank,
  'l19-aquarium': at_l19_aquarium,
  'l20-grand-bank': at_l20_grand_bank,
  'l21-casino': at_l21_casino,
  'l22-mint': at_l22_mint,
  'l23-mischief': at_l23_mischief,
  'l24-treasury': at_l24_treasury,
  'nc-midnight-museum': at_nc_midnight_museum,
  'nc-lair': at_nc_lair,
};
export function landmark(levelId: string): string {
  return PLACES[levelId] ?? at_l1_coin_museum;
}

/** The lair's room, from a bare attic to a proper hideout as it's fixed up (`condition` 0 to 1). */
export function hideoutPicture(condition: number): string {
  return plateUrl(condition > 0.66 ? 'den3' : condition > 0.3 ? 'den2' : 'den1');
}
