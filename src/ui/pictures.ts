// The illustrations used in the menus (art/models/, scaled by tools/prep-art.mjs).
import type { Ability, RivalId } from '../core/game';
import type { GuardKind } from '../core/level';
import win_leo_clock from '../../art/sprites/pics/win_leo_clock.webp';
import win_leo_moon from '../../art/sprites/pics/win_leo_moon.webp';
import win_leo_pearl from '../../art/sprites/pics/win_leo_pearl.webp';
import win_leo_prism from '../../art/sprites/pics/win_leo_prism.webp';
import win_leo_seed from '../../art/sprites/pics/win_leo_seed.webp';
import win_luna_moon from '../../art/sprites/pics/win_luna_moon.webp';
import win_mittens_moon from '../../art/sprites/pics/win_mittens_moon.webp';
import win_sammy_moon from '../../art/sprites/pics/win_sammy_moon.webp';
import win_prof_moon from '../../art/sprites/pics/win_prof_moon.webp';
import narrator from '../../art/sprites/pics/narrator.webp';
import fence from '../../art/sprites/pics/fence.webp';
import anim_guard_idle from '../../art/sprites/pics/anim_guard_idle.webp';
import anim_dog_idle from '../../art/sprites/pics/anim_dog_idle.webp';
import anim_robot_idle from '../../art/sprites/pics/anim_robot_idle.webp';
import anim_nightclaw_idle from '../../art/sprites/pics/anim_nightclaw_idle.webp';
import cat_leo from '../../art/sprites/pics/cat_leo.webp';
import cat_luna from '../../art/sprites/pics/cat_luna.webp';
import cat_mittens from '../../art/sprites/pics/cat_mittens.webp';
import cat_sammy from '../../art/sprites/pics/cat_sammy.webp';
import cat_prof from '../../art/sprites/pics/cat_prof.webp';
import keyart from '../../art/sprites/pics/keyart.webp';
import legend_leo from '../../art/sprites/pics/legend_leo.webp';
import boss_nightclaw from '../../art/sprites/pics/boss_nightclaw.webp';
import city from '../../art/sprites/pics/city.webp';
import vault_room from '../../art/sprites/pics/vault_room.webp';
import card_mark from '../../art/sprites/pics/card_mark.webp';
import card_catnap from '../../art/sprites/pics/card_catnap.webp';
import card_strut from '../../art/sprites/pics/card_strut.webp';
import story_letter from '../../art/sprites/pics/story_letter.webp';
import story_tower from '../../art/sprites/pics/story_tower.webp';
import lm_aquarium from '../../art/sprites/pics/lm_aquarium.webp';
import lm_cafe from '../../art/sprites/pics/lm_cafe.webp';
import lm_fish from '../../art/sprites/pics/lm_fish.webp';
import lm_lab from '../../art/sprites/pics/lm_lab.webp';
import lm_lair_bell from '../../art/sprites/pics/lm_lair_bell.webp';
import lm_lair_gate from '../../art/sprites/pics/lm_lair_gate.webp';
import lm_lair_gears from '../../art/sprites/pics/lm_lair_gears.webp';
import lm_lair_hall from '../../art/sprites/pics/lm_lair_hall.webp';
import lm_lair_spire from '../../art/sprites/pics/lm_lair_spire.webp';
import lm_manor from '../../art/sprites/pics/lm_manor.webp';
import lm_museum from '../../art/sprites/pics/lm_museum.webp';
import lm_opera from '../../art/sprites/pics/lm_opera.webp';
import lm_toy from '../../art/sprites/pics/lm_toy.webp';
import lm_warehouse from '../../art/sprites/pics/lm_warehouse.webp';
import big_museum from '../../art/sprites/pics/big_museum.webp';
import big_fish from '../../art/sprites/pics/big_fish.webp';
import hideout_solo from '../../art/sprites/pics/hideout_solo.webp';
import hideout from '../../art/sprites/pics/hideout.webp';
import hideout_crew from '../../art/sprites/pics/hideout_crew.webp';
import g_decoy from '../../art/sprites/pics/g_decoy.webp';
import g_smoke from '../../art/sprites/pics/g_smoke.webp';
import g_emp from '../../art/sprites/pics/g_emp.webp';
import g_sardine from '../../art/sprites/pics/g_sardine.webp';
import g_treat from '../../art/sprites/pics/g_treat.webp';

/** Leo on the rooftop with the night's prize: which picture, by what the prize is. */
export function rooftopPicture(prize: string): string {
  const p = prize.toLowerCase();
  if (/clock|watch|astrolabe|music box|sextant|compass|telescope|automaton|clockwork/.test(p))
    return win_leo_clock;
  if (/moon|meteorite|comet|star|night|planet/.test(p)) return win_leo_moon;
  if (/pearl|egg|bell/.test(p)) return win_leo_pearl;
  if (
    /diamond|sapphire|emerald|ruby|opal|topaz|quartz|jade|crown|tiara|gem|siam|crystal|fabergé|swan/.test(p)
  )
    return win_leo_prism;
  return win_leo_seed;
}

/** Rooftop pictures of each rival with the prize. */
const RIVAL_ROOFTOP: Record<RivalId, string> = {
  luna: win_luna_moon,
  mittens: win_mittens_moon,
  sammy: win_sammy_moon,
  paws: win_prof_moon,
};
/** A rival on the rooftop with the prize Leo didn't get. */
export function rivalRooftop(id: RivalId): string {
  return RIVAL_ROOFTOP[id];
}

export type Face = RivalId | 'leo' | 'nightclaw' | 'narrator' | 'fence';
const PORTRAITS: Record<Face, string> = {
  nightclaw: boss_nightclaw,
  leo: cat_leo,
  luna: cat_luna,
  mittens: cat_mittens,
  sammy: cat_sammy,
  paws: cat_prof,
  narrator,
  fence,
};
/** A painted portrait of any of the cast. */
export function portrait(who: Face): string {
  return PORTRAITS[who];
}
/** The planning board's mugshots, by the kind of guard. */
const MUGSHOTS: Partial<Record<GuardKind, string>> = {
  sniffer: anim_dog_idle,
  robo: anim_robot_idle,
  nightclaw: anim_nightclaw_idle,
};
export function mugshot(kind: GuardKind): string {
  return MUGSHOTS[kind] ?? anim_guard_idle;
}

export const LEGEND_PICTURE = legend_leo;
export const KEY_ART = keyart;
/** The paintings the story is told with. */
export const STORY = {
  city,
  vault: vault_room,
  claws: card_mark,
  nap: card_catnap,
  bowtie: card_strut,
  leo: cat_leo,
  nightclaw: boss_nightclaw,
  narrator,
  attic: hideout_solo,
  letter: story_letter,
};
/** The night city behind a heist. */
export const CITY_PICTURE = story_tower;

/** Icons for the gadgets and skills that have one. */
export const ABILITY_ICONS: Partial<Record<Ability, string>> = {
  'decoy-card': g_decoy,
  smoke: g_smoke,
  emp: g_emp,
  'cat-nap': g_sardine,
  'second-wind': g_treat,
};

/** The landmark on each heist's card. */
const LANDMARKS: Record<string, string> = {
  'l0-corner-gallery': lm_cafe,
  'l1-coin-museum': lm_museum,
  'l2-clocktower': lm_lair_gears,
  'l3-pawnbroker': lm_manor,
  'l4-opera-house': lm_opera,
  'l5-natural-history': big_museum,
  'l6-egyptian-wing': lm_lair_hall,
  'l7-modern-art': lm_toy,
  'l8-gem-hall': lm_museum,
  'l9-planetarium': lm_lab,
  'l10-mansion': lm_manor,
  'l11-sky-garden': lm_opera,
  'l12-glass-tower': lm_aquarium,
  'l13-yacht-club': lm_fish,
  'l14-observatory': lm_lab,
  'l15-customs': lm_warehouse,
  'l16-lighthouse': lm_lair_spire,
  'l17-shipwreck': lm_fish,
  'l18-fish-bank': big_fish,
  'l19-aquarium': lm_aquarium,
  'l20-grand-bank': lm_museum,
  'l21-casino': lm_opera,
  'l22-mint': lm_lair_gears,
  'l23-mischief': lm_toy,
  'l24-treasury': lm_lair_bell,
  'nc-midnight-museum': lm_lair_gate,
  'nc-lair': lm_lair_spire,
};
export function landmark(levelId: string): string {
  return LANDMARKS[levelId] ?? lm_museum;
}

/** The lair's room, from a bare attic to a proper hideout as it's fixed up (`condition` 0 to 1). */
export function hideoutPicture(condition: number): string {
  return condition > 0.66 ? hideout_crew : condition > 0.3 ? hideout : hideout_solo;
}
