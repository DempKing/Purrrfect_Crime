// The frame loop: advances animations, then draws the heist.
import { leo, rival } from './actors';
import { fit, view } from './camera';
import { sound } from './common';
import { game } from './game';
import { placeLootMenu } from './loot';
import { advance } from './walks';
import { overlay, placeRiskNote, placeRivalArrow, workOnRisk } from './preview';

/** One frame. `dt` is the seconds since the last one. */
export function tick(dt: number): void {
  view.time += dt;
  view.proj.angle += (game.targetAngle - view.proj.angle) * (1 - Math.exp(-dt * 10));
  if (game.queue.length) {
    for (const tr of game.queue) {
      const a = tr.who === 'leo' ? leo : tr.who === -1 ? rival : game.guards[tr.who];
      advance(tr, a, dt, (n) => sound.play(n));
    }
    if (game.queue.every((tr) => !tr.legs.length)) {
      game.queue = [];
      game.busy = false;
      const done = game.afterAnim;
      game.afterAnim = null;
      done?.();
    }
  } else leo.bob = Math.sin(view.time * 3) * 0.8 + 0.8;
  for (const r of game.ripples) r.t += dt / 0.9;
  game.ripples = game.ripples.filter((r) => r.t < 1);
  if (!game.inHeist) return;
  fit(dt);
  placeRivalArrow();
  workOnRisk();
  placeLootMenu();
  placeRiskNote();
  view.draw(game.level, game.state, overlay(), leo, game.guards, game.ripples, rival);
}
