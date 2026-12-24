// Shared helpers for the screens: escaping, money formatting, the screen container, small pictures.
import type { LootCategory } from '../../core/level';
import { portrait } from '../pictures';

/** The container all screens are drawn in. */
const root = () => document.getElementById('screens')!;
/** Escapes text for HTML. */
export const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
/** Formats a number as dollars. */
export const money = (n: number) => `$${n.toLocaleString('en-US')}`;
/** Formats Catnip (the currency) with its icon. */
export const catnip = (n: number) => `<span class="nip">${n.toLocaleString('en-US')}</span>`;
/** A small random-looking tilt, always the same for the same seed. */
export const tilt = (seed: string, max = 1.6) => {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
  return (((h >>> 0) % 1000) / 1000 - 0.5) * 2 * max;
};
/** Display names for loot categories. */
export const CATEGORY_NAMES: Record<LootCategory, string> = {
  jewel: 'Jewels',
  painting: 'Paintings',
  artifact: 'Artifacts',
  curiosity: 'Curiosities',
};
/** The narrator's portrait. */
export const narratorFace = () => `<img class="portrait" src="${portrait('narrator')}" alt="">`;
/** Leo's calling card: white, with his red bow tie. */
export const CARD_SVG = `<svg viewBox="0 0 120 76" class="card-svg" aria-hidden="true">
  <rect x="2" y="2" width="116" height="72" rx="6" fill="#f7f4ec" stroke="#c9bfa4" stroke-width="1"/>
  <path d="M57 32.5 C50 28 43 23.5 37 24 Q34.5 33 37 42 C43 42.5 50 38 57 33.5Z M63 32.5 C70 28 77 23.5 83 24 Q85.5 33 83 42 C77 42.5 70 38 63 33.5Z" fill="#a81a24"/>
  <path d="M57 32 Q48 30 41 27 M57 34 Q48 36 41 39 M63 32 Q72 30 79 27 M63 34 Q72 36 79 39" fill="none" stroke="#6d0d15" stroke-width="0.9" stroke-linecap="round"/>
  <rect x="56.5" y="29" width="7" height="8" rx="2.2" fill="#8a121b"/>
  <text x="60" y="64" text-anchor="middle" font-family="Georgia, serif" font-size="10" fill="#1b1b22">— L. T. —</text>
</svg>`;
/** Plays a screen sound (set by the game with setScreenSound). */
export let sfx: (name: 'tick' | 'coin' | 'levelup' | 'click' | 'take' | 'sell') => void = () => {};
/** Gives the screens a way to play sounds. */
export function setScreenSound(fn: typeof sfx): void {
  sfx = fn;
}
/** Shows a screen with this HTML, replacing any other. */
export function show(html: string, cls = ''): HTMLElement {
  const r = root();
  r.innerHTML = `<div class="screen ${cls}">${html}</div>`;
  r.classList.remove('hidden');
  return r.firstElementChild as HTMLElement;
}
/** Hides all screens. */
export function hideScreens(): void {
  const r = root();
  r.innerHTML = '';
  r.classList.add('hidden');
}
/** Adds a click handler to every element matching `sel`. */
export function on(el: HTMLElement, sel: string, fn: (e: Event) => void): void {
  el.querySelectorAll<HTMLElement>(sel).forEach((b) => b.addEventListener('click', fn));
}
