// The city map, where the player buys the lair.
import { LAIR_PRICE, type Profile } from '../../meta/profile';
import { landmark } from '../pictures';
import { catnip, face, on, show } from './common';

// The city map: buying the lair

export function cityMap(p: Profile, onBuy: () => void): void {
  // The street map: every block has one of the city's landmarks, painted.
  const at = (c: number, r: number) => [24 + c * 94, 30 + r * 92];
  const block = (c: number, r: number, level: string, kind = 'block') => {
    const [x, y] = at(c, r);
    return `<g class="${kind}"><rect x="${x}" y="${y}" width="78" height="74" rx="5"/><image href="${landmark(level)}" x="${x + 1}" y="${y - 7}" width="76" height="76"/></g>`;
  };
  const BLOCKS: [number, number, string][] = [
    [0, 0, 'l2-clocktower'],
    [2, 0, 'l5-natural-history'],
    [3, 0, 'l4-opera-house'],
    [4, 0, 'l10-mansion'],
    [5, 0, 'l14-observatory'],
    [0, 1, 'l3-pawnbroker'],
    [1, 1, 'l24-treasury'],
    [3, 1, 'l6-egyptian-wing'],
    [5, 1, 'l12-glass-tower'],
    [1, 2, 'l15-customs'],
    [2, 2, 'l18-fish-bank'],
    [3, 2, 'l22-mint'],
    [4, 2, 'l23-mischief'],
    [5, 2, 'l21-casino'],
  ];
  const el = show(
    `<div class="citymap">
      <div class="caption-box map-head"><div class="speaker"><div class="portrait-frame">${face('narrator')}</div><div><span class="speaker-name">The narrator</span><p>Every thief needs a headquarters, kid. There's an abandoned building on the edge of Old Town. It's a wreck, but it's cheap. Find it on the map.</p></div></div></div>
      <svg viewBox="0 0 600 380" class="map-svg">
        <rect width="600" height="380" class="map-paper"/>
        <path d="M0 330 C120 310 200 352 320 336 C430 322 520 348 600 330 L600 380 L0 380Z" class="river"/>
        ${BLOCKS.map((b) => block(...b)).join('')}
        <g class="park"><rect x="400" y="122" width="78" height="74"/><circle cx="425" cy="148" r="9"/><circle cx="452" cy="170" r="11"/><circle cx="440" cy="140" r="7"/></g>
        <text x="80" y="20" class="district">OLD TOWN</text><text x="300" y="20" class="district">MUSEUM MILE</text><text x="510" y="20" class="district">THE HEIGHTS</text>
        <text x="110" y="364" class="district">HARBOR</text><text x="470" y="364" class="district">DOWNTOWN</text>
        <text x="300" y="318" class="street">RIVER STREET</text>
        ${block(1, 0, 'l0-corner-gallery', 'landmark')}<text x="157" y="117" class="place">Corner Gallery</text>
        ${block(2, 1, 'l1-coin-museum', 'landmark')}<text x="251" y="209" class="place">City Museum</text>
        <g id="lair-building" class="for-sale" role="button" tabindex="0" aria-label="The abandoned building, for sale"><rect x="24" y="214" width="78" height="74"/>
          <text x="63" y="246">Abandoned</text><text x="63" y="260">building</text></g>
        <g class="marked" aria-hidden="true">
          <path d="M14 250 C10 214 40 202 66 205 C100 208 116 230 110 258 C104 290 64 300 36 292 C18 286 12 268 16 248" class="marker"/>
          <text x="140" y="300" class="scribble">for sale! ${LAIR_PRICE} Catnip</text><path d="M136 292 C122 286 112 280 106 272" class="marker thin"/></g>
        <path d="M560 40 L560 70 M552 48 L560 36 L568 48" class="compass"/><text x="560" y="84" class="street">N</text>
      </svg>
      <div id="buy-box" class="note-card buy-box hidden"><p>Buy the abandoned building for ${catnip(LAIR_PRICE)} Catnip? It will be your lair.</p>
        <div class="row-buttons"><button id="buy" class="primary">Buy it</button><button id="not-yet" class="quiet">Not yet</button></div></div>
      <p class="small">You have ${catnip(p.catnip)} Catnip.</p>
    </div>`,
    'overlay desk-bg',
  );
  const b = el.querySelector('#lair-building')!;
  const box = el.querySelector('#buy-box')!;
  const ask = () => box.classList.remove('hidden');
  b.addEventListener('click', ask);
  b.addEventListener('keydown', (e) => (e as KeyboardEvent).key === 'Enter' && ask());
  on(el, '#buy', onBuy);
  on(el, '#not-yet', () => box.classList.add('hidden'));
}
