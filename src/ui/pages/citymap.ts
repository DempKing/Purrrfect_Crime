// The city map, where the player buys the lair.
import { LAIR_PRICE, type Profile } from '../../meta/profile';
import { catnip, narratorFace, on, show } from './common';
import { plateUrl } from '../film';

// The city map: buying the lair

export function cityMap(p: Profile, onBuy: () => void): void {
  const el = show(
    `<div class="citymap">
      <div class="caption-box map-head"><div class="speaker"><div class="portrait-frame">${narratorFace()}</div><div><span class="speaker-name">The narrator</span><p>Every thief needs a headquarters, kid. There's an abandoned building on the edge of Old Town. It's a wreck, but it's cheap. Find it on the map.</p></div></div></div>
      <svg viewBox="0 0 600 380" class="map-svg">
        <image href="${plateUrl('citymap')}" width="600" height="380"/>
        <text x="110" y="21" class="district">OLD TOWN</text><text x="300" y="21" class="district">MUSEUM MILE</text><text x="490" y="21" class="district">THE HEIGHTS</text>
        <text x="110" y="362" class="district">HARBOR</text><text x="390" y="362" class="district">DOWNTOWN</text>
        <text x="300" y="313" class="street">RIVER STREET</text>
        <text x="157" y="116" class="place">Corner Gallery</text><text x="251" y="208" class="place">City Museum</text><text x="439" y="208" class="place">Moonlight Park</text>
        <g id="lair-building" class="for-sale" role="button" tabindex="0" aria-label="The abandoned building, for sale"><rect x="24" y="214" width="78" height="74" rx="3"/></g>
        <g class="marked" aria-hidden="true">
          <path d="M14 250 C10 214 40 202 66 205 C100 208 116 230 110 258 C104 290 64 300 36 292 C18 286 12 268 16 248" class="marker"/>
          <g class="tag"><rect x="122" y="231" width="142" height="40" rx="3"/><text x="132" y="247">Abandoned building</text><text x="132" y="262" class="price">For sale: ${LAIR_PRICE} Catnip</text></g></g>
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
