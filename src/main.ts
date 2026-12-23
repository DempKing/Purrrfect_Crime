// Entry point: starts the graphics, wires up input and runs the frame loop.
// src/core = game rules, src/app = UI and turn flow, src/render = drawing, src/ui = screens.
import 'pixi.js/unsafe-eval';
import { showTitle } from './app/between';
import { app, view, world } from './app/camera';
import { $, applySettings, sound } from './app/common';
import { game } from './app/game';
import { bindGamepad } from './app/gamepadWiring';
import { bindButtons, bindKeyboard, bindPointer } from './app/input';
import { tick } from './app/loop';
import { installTestHook } from './app/testHook';
import { loadCharacters } from './render/characters';
import { buildModels } from './render/models/stage';
import { loadFlats } from './render/flats';
import { loadProps } from './render/props';
import { loadSurfaces } from './render/surfaces';
import { CITY_PICTURE } from './ui/pictures';
import * as screens from './ui/screens';

// Boot

/** Starts the game: the graphics, the art, the input, then the title screen and the frame loop. */
async function boot(): Promise<void> {
  await app.init({
    resizeTo: window,
    backgroundAlpha: 0, // the night city behind it is CSS (#stage)
    antialias: true,
    resolution: Math.min(2, window.devicePixelRatio || 1),
    autoDensity: true,
  });
  screens.setScreenSound((n) => sound.play(n));
  game.artReady = Promise.all([loadProps(), loadCharacters(), loadSurfaces(), loadFlats()]).then(
    () => {
      game.artLoaded = true;
      buildModels();
    },
    (e) => console.error('Sprites failed to load', e),
  );
  $('stage').style.setProperty('--city', `url(${CITY_PICTURE})`);
  $('stage').appendChild(app.canvas);
  world.addChild(view.root);
  app.stage.addChild(world);

  bindPointer();
  bindButtons();
  bindKeyboard();
  bindGamepad();
  installTestHook();

  applySettings();
  showTitle();

  // Real-time animation, capped so returning to the tab doesn't jump ahead.
  app.ticker.add((tk) => tick(Math.min(0.2, tk.deltaMS / 1000)));
}

boot().catch((e: unknown) => {
  // Without this, a device that can't start the graphics would just show a blank page.
  console.error(e);
  const box = document.getElementById('screens')!;
  box.classList.remove('hidden');
  box.innerHTML = `<div class="screen overlay"><div class="card big"><div class="kicker">Something went wrong</div>
    <h1>The game couldn't start.</h1><p>Your browser couldn't start the graphics. Try another browser, or turn on hardware acceleration.</p>
    <p class="small">${String((e as Error)?.message ?? e).replace(/[<>&]/g, '')}</p></div></div>`;
});
