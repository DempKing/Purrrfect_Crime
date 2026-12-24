// The lock picking minigame: a pick sweeps around the lock and the player stops it in the gold notch.
// One round is one go at a lock (one action point): a hit sets a pin, a miss slips and makes noise.
import { capturePadButton } from './gamepad';

/** The kinds of lock, and how each plays: spin speed (degrees a second) and notch width (degrees). */
export const LOCK_FEEL = {
  'pick-door': { name: 'Door lock', speed: 150, notch: 46, reverse: false },
  'pick-case': { name: 'Display case lock', speed: 210, notch: 40, reverse: false },
  'crack-safe': { name: 'Safe dial', speed: 290, notch: 36, reverse: false },
  'turn-dials': { name: 'Vault dial', speed: 380, notch: 32, reverse: true },
} as const;
export type LockKind = keyof typeof LOCK_FEEL;

export interface LockpickRound {
  kind: LockKind;
  pinsDone: number; // pins already set on this lock
  pinsNeeded: number;
  speedMult: number; // Leo's Dexterity slows the pick (1 = normal)
  noiseTiles: number; // how far a slip is heard, shown to the player
  confirmKeys: string[]; // keys that stop the pick (lower-case KeyboardEvent.key)
  confirmButtons: number[]; // controller buttons that stop the pick
  cancelButtons: number[]; // controller buttons that back out
  reduceMotion: boolean;
  sound: (name: 'tick' | 'pin' | 'slip') => void;
}

export type LockpickResult = 'hit' | 'slip' | 'cancel';

let openNow = false;

/** For the browser tests: when set, every round ends at once with this result. */
export const lockpickTest = { auto: null as LockpickResult | null };

/** Is the minigame on screen? (Other input should leave it alone.) */
export function lockpickOpen(): boolean {
  return openNow;
}

/** Smallest distance between two angles, in degrees. */
const angleGap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

/** Plays one round. Resolves once the result has been shown (or the player backs out). */
export function playLockpick(r: LockpickRound): Promise<LockpickResult> {
  if (lockpickTest.auto) return Promise.resolve(lockpickTest.auto);
  const feel = LOCK_FEEL[r.kind];
  const speed = feel.speed * r.speedMult;
  const dir = feel.reverse && r.pinsDone % 2 === 1 ? -1 : 1; // the vault turns the other way every other pin

  // The overlay: a title, the dial, a status line and two buttons.
  const box = document.createElement('div');
  box.className = 'overlay lockpick';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', feel.name);
  box.innerHTML = `<div class="sheet lockpick-card">
      <h2>${feel.name}</h2>
      <canvas width="840" height="840" aria-label="Stop the pick inside the gold notch"></canvas>
      <p class="lockpick-status" role="status" aria-live="polite">Pin ${r.pinsDone + 1} of ${r.pinsNeeded}</p>
      <div class="row-buttons"><button class="primary lp-pick" type="button">Pick!</button><button class="lp-cancel" type="button">Cancel</button></div>
      <p class="small">Stop the pick in the gold notch. A slip is heard ${r.noiseTiles} tiles away.</p>
    </div>`;
  document.body.appendChild(box);
  openNow = true;
  const canvas = box.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const status = box.querySelector<HTMLElement>('.lockpick-status')!;

  // Round state.
  let angle = Math.random() * 360; // where the pick points (0 = up, clockwise)
  let shownAngle = angle; // where it was last drawn: what the player is looking at
  const target = (angle + 120 + Math.random() * 120) % 360; // center of the notch, well away from the pick
  let result: LockpickResult | null = null;
  let resultT = 0; // seconds since the result, for the flash and closing
  let last = performance.now();
  let tickAcc = 0;

  return new Promise((resolve) => {
    const finish = () => {
      openNow = false;
      capturePadButton(null);
      removeEventListener('keydown', onKey, true);
      box.remove();
      resolve(result ?? 'cancel');
    };

    /** The player stops the pick. Judged on what was on screen at the press, or where the pick is now. */
    const attempt = () => {
      if (result) return;
      const sincePaint = Math.min(0.05, (performance.now() - last) / 1000);
      const live = (angle + speed * dir * sincePaint + 360) % 360;
      const hitAt = [shownAngle, live].find((a) => angleGap(a, target) <= feel.notch / 2);
      angle = hitAt ?? shownAngle; // freeze the pick where it was judged
      result = hitAt !== undefined ? 'hit' : 'slip';
      if (result === 'hit') {
        status.textContent =
          r.pinsDone + 1 >= r.pinsNeeded ? 'Click! It’s open.' : `Pin ${r.pinsDone + 1} set`;
        status.className = 'lockpick-status ok';
        r.sound('pin');
      } else {
        status.textContent = 'CLANK!';
        status.className = 'lockpick-status bad';
        r.sound('slip');
        if (!r.reduceMotion) box.querySelector('.lockpick-card')!.classList.add('shake');
      }
      draw();
    };
    const cancel = () => {
      if (result) return;
      result = 'cancel';
      finish();
    };

    // Input: press (not release) on the dial or the button, the confirm keys, the controller.
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      attempt();
    });
    box.querySelector('.lp-pick')!.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      attempt();
    });
    box.querySelector('.lp-cancel')!.addEventListener('click', cancel);
    const onKey = (e: KeyboardEvent) => {
      e.stopImmediatePropagation(); // the heist doesn't see keys while the lock is open
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        e.preventDefault();
        cancel();
      } else if (k === ' ' || k === 'enter' || r.confirmKeys.includes(k)) {
        e.preventDefault();
        attempt();
      }
    };
    addEventListener('keydown', onKey, true);
    // Wait a moment before listening to the controller, so the press that opened the lock isn't counted.
    setTimeout(() => {
      if (openNow && !result)
        capturePadButton((b) => {
          if (r.confirmButtons.includes(b)) attempt();
          else if (r.cancelButtons.includes(b)) cancel();
        });
    }, 200);

    // Drawing: the canvas is 840px square, laid out from its center.
    const C = 420;
    const R = 330;
    const rad = (deg: number) => ((deg - 90) * Math.PI) / 180;
    const face = lockFace(C, R);
    function draw() {
      shownAngle = angle;
      ctx.clearRect(0, 0, 840, 840);

      // Noise rings after a slip.
      if (result === 'slip')
        for (let i = 0; i < 2; i++) {
          const t = Math.min(1, resultT / 0.6 - i * 0.3);
          if (t <= 0) continue;
          ctx.beginPath();
          ctx.arc(C, C, R + 10 + t * 70, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(224, 49, 75, ${1 - t})`;
          ctx.lineWidth = 10;
          ctx.stroke();
        }

      // The face never changes, so it's painted once.
      ctx.drawImage(face, 0, 0);

      // The notch: a lit slot cut into the ring (green on a hit).
      const a0 = rad(target - feel.notch / 2);
      const a1 = rad(target + feel.notch / 2);
      const lit = result === 'hit' ? '#7fe0a4' : '#ffdf8e';
      ctx.beginPath();
      ctx.arc(C, C, R - 32, a0, a1);
      ctx.strokeStyle = '#140d06';
      ctx.lineWidth = 56;
      ctx.stroke();
      ctx.save();
      ctx.shadowColor = lit;
      ctx.shadowBlur = 26;
      ctx.beginPath();
      ctx.arc(C, C, R - 32, a0 + 0.012, a1 - 0.012);
      ctx.strokeStyle = lit;
      ctx.lineWidth = 42 + (result === 'hit' ? Math.min(1, resultT / 0.3) * 16 : 0);
      ctx.stroke();
      ctx.restore();

      // The pick: a steel bar from the keyhole to the rim, with a hooked tip.
      ctx.save();
      ctx.translate(C, C);
      ctx.rotate(rad(angle));
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const steel = ctx.createLinearGradient(0, -8, 0, 8);
      steel.addColorStop(0, '#f6f8fb');
      steel.addColorStop(0.45, '#aab2be');
      steel.addColorStop(1, '#5a616d');
      ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 8;
      ctx.strokeStyle = result === 'hit' ? '#7fe0a4' : result === 'slip' ? '#e0314b' : steel;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(R - 24, 0);
      ctx.lineTo(R - 18, -22);
      ctx.stroke();
      ctx.restore();

      // Pins below the keyhole: green once set (this round's included, on a hit).
      const done = r.pinsDone + (result === 'hit' ? 1 : 0);
      const w = 44;
      const gap = 14;
      const total = r.pinsNeeded * w + (r.pinsNeeded - 1) * gap;
      for (let i = 0; i < r.pinsNeeded; i++) {
        const x = C - total / 2 + i * (w + gap);
        ctx.fillStyle = 'rgba(10, 7, 4, 0.8)';
        ctx.beginPath();
        ctx.roundRect(x - 3, C + 147, w + 6, 44, 6);
        ctx.fill();
        const pin = ctx.createLinearGradient(x, 0, x + w, 0);
        const [edge, shine] = i < done ? ['#2f8a58', '#a5f0c2'] : ['#2a2620', '#5c554a'];
        pin.addColorStop(0, edge);
        pin.addColorStop(0.35, shine);
        pin.addColorStop(1, edge);
        ctx.fillStyle = pin;
        ctx.beginPath();
        ctx.roundRect(x, C + 150, w, 38, 4);
        ctx.fill();
      }
    }

    // Frame loop: the pick spins until the player stops it; the result shows briefly, then the lock closes.
    const frame = (now: number) => {
      if (!openNow) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!result) {
        const step = speed * dt * dir;
        angle = (angle + step + 360) % 360;
        tickAcc += Math.abs(step);
        if (tickAcc >= 30) {
          tickAcc -= 30;
          r.sound('tick');
        }
      } else {
        resultT += dt;
        if (resultT >= (result === 'hit' ? 0.45 : 0.7)) return finish();
      }
      draw();
      requestAnimationFrame(frame);
    };
    draw();
    requestAnimationFrame(frame);
  });
}

/** The front of the lock: a steel bezel, a brushed brass ring with engraved ticks, and the keyhole. */
function lockFace(C: number, R: number): HTMLCanvasElement {
  const el = document.createElement('canvas');
  el.width = el.height = C * 2;
  const g = el.getContext('2d')!;
  const disc = (r: number, fill: string | CanvasGradient) => {
    g.beginPath();
    g.arc(C, C, r, 0, Math.PI * 2);
    g.fillStyle = fill;
    g.fill();
  };
  /** Metal turned on a lathe: light catches it in bands that sweep around the middle. */
  const turned = (light: string, mid: string, dark: string) => {
    const c = g.createConicGradient(-2.4, C, C);
    [light, mid, dark, mid, light, dark, mid, dark, mid, light].forEach((color, i) =>
      c.addColorStop(i / 9, color),
    );
    return c;
  };
  const down = (top: string, bottom: string, r: number) => {
    const l = g.createLinearGradient(0, C - r, 0, C + r);
    l.addColorStop(0, top);
    l.addColorStop(1, bottom);
    return l;
  };
  g.save();
  g.shadowColor = 'rgba(0, 0, 0, 0.7)';
  g.shadowBlur = 40;
  g.shadowOffsetY = 14;
  disc(R + 20, '#0b0a0c');
  g.restore();
  disc(R + 20, down('#d9dde3', '#2c2f36', R + 20));
  disc(R + 12, down('#33363d', '#8f959f', R + 12));
  disc(R + 2, '#120c06');
  disc(R, turned('#e6c987', '#b48d4b', '#80602c'));

  // The fine rings the brush left.
  for (let r = 118; r < R - 2; r += 3) {
    g.beginPath();
    g.arc(C, C, r, 0, Math.PI * 2);
    g.strokeStyle = r % 2 ? 'rgba(255, 240, 200, 0.07)' : 'rgba(40, 24, 6, 0.1)';
    g.lineWidth = 1.5;
    g.stroke();
  }
  // Engraved ticks every 10 degrees, longer every 30: a dark cut with a bright lower lip.
  for (let d = 0; d < 360; d += 10) {
    const a = (d * Math.PI) / 180;
    const r0 = R - (d % 30 === 0 ? 48 : 30);
    for (const [shift, color] of [
      [1.6, 'rgba(255, 236, 190, 0.5)'],
      [0, 'rgba(34, 20, 6, 0.85)'],
    ] as const) {
      g.beginPath();
      g.moveTo(C + Math.cos(a) * r0, C + Math.sin(a) * r0 + shift);
      g.lineTo(C + Math.cos(a) * (R - 12), C + Math.sin(a) * (R - 12) + shift);
      g.strokeStyle = color;
      g.lineWidth = d % 30 === 0 ? 4.5 : 2.2;
      g.stroke();
    }
  }
  // A groove, then the plug with its keyhole.
  disc(122, down('#2a1b08', '#f0d79a', 122));
  disc(116, '#150d05');
  disc(112, turned('#c9a764', '#8f6d36', '#5b421d'));
  g.fillStyle = 'rgba(255, 232, 180, 0.45)';
  g.beginPath();
  g.arc(C, C - 19, 37, 0, Math.PI * 2);
  g.rect(C - 18, C + 6, 36, 70);
  g.fill();
  g.fillStyle = '#060505';
  g.beginPath();
  g.arc(C, C - 22, 36, 0, Math.PI * 2);
  g.rect(C - 17, C, 34, 72);
  g.fill();
  return el;
}
