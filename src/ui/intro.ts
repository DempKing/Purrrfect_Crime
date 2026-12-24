// The opening cinematic for a new game: the evening news on NightClaw's latest heist, with Leo asleep in front of
// the TV. The owner goes to bed, Leo straightens his bow tie, and he's out on the rooftops. Each shot is a
// painting that the camera moves over, with its own light. Drawn on a canvas; the words (news captions, the
// goodnight bubble) are HTML on top.
import { capturePadButton } from './gamepad';
import { STORY } from './pictures';

export interface IntroHooks {
  sound: (name: 'whoosh' | 'door' | 'creak' | 'pounce') => void;
  /** The music's moments: the news comes on, the TV goes off, the fade to black, or the intro ends early. */
  music: (moment: 'news' | 'tv-off' | 'fade' | 'end') => void;
}

const W = 1280;
const H = 720;
const SHARP = 1.5; // canvas pixels per unit
const END = 30.6; // seconds, when the screen is fully black

// The script, in seconds.
const T = {
  vault: 5.5,
  claws: 9.7,
  nap: 13.9,
  tvOff: 15.5,
  goodnight: 17.1,
  goodnightEnd: 19.2,
  doorShut: 21.2,
  bowtie: 22.3,
  snap: 24.1,
  roof: 25.6,
  land: 26.1,
  fade: 29.3,
};

/** What the news anchor says, and when each line starts. The last line is cut off by the TV going off. */
const NEWS = [
  { at: 1.6, text: 'Good evening. Our top story tonight: a daring theft at the Grand Exhibition Hall.' },
  {
    at: 5.7,
    text: 'The Midnight Music Box, one of the rarest treasures in the world, vanished last night from behind three locked doors.',
  },
  {
    at: 9.9,
    text: 'There were no alarms and no footprints. The thief left just one thing behind: a calling card, signed by NightClaw.',
  },
  { at: 14.1, text: 'Police are asking anyone who saw something unusual to come forward and—' },
];
// Small timing helpers.
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
/** 0 before a, 1 after b, a straight ramp between. */
const ramp = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const ease = (v: number) => v * v * (3 - 2 * v);
const lerp = (a: number, b: number, v: number) => a + (b - a) * v;

/** Plays the intro. `atBlack` runs once the screen is black (start the tutorial there), then it fades away. */
export function playIntro(hooks: IntroHooks, atBlack: () => void): Promise<void> {
  const box = document.createElement('div');
  box.className = 'intro';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Intro');
  box.innerHTML = `<div class="intro-stage">
      <canvas width="${W * SHARP}" height="${H * SHARP}" aria-hidden="true"></canvas>
      <div class="intro-bubble hidden">Goodnight, Leo. Sleep tight.</div>
      <div class="intro-news hidden">
        <div class="intro-chyron"><b>BREAKING</b><span>Midnight Music Box stolen</span></div>
        <p class="intro-caption"></p>
      </div>
      <button class="intro-skip" type="button">Skip ▸▸</button>
      <p class="sr-only" role="status" aria-live="polite"></p>
    </div>`;
  document.body.appendChild(box);
  const ctx = box.querySelector('canvas')!.getContext('2d')!;
  const bubble = box.querySelector<HTMLElement>('.intro-bubble')!;
  const news = box.querySelector<HTMLElement>('.intro-news')!;
  const caption = box.querySelector<HTMLElement>('.intro-caption')!;
  const status = box.querySelector<HTMLElement>('[role=status]')!;

  // Music and one-off sounds, each played once when its moment passes.
  const cues: [number, () => void][] = [
    [NEWS[0].at, () => hooks.music('news')],
    [T.tvOff, () => hooks.music('tv-off')],
    [T.doorShut, () => hooks.sound('door')],
    [T.snap, () => hooks.sound('whoosh')],
    [T.roof - 0.5, () => hooks.sound('creak')],
    [T.land, () => hooks.sound('pounce')],
    [T.fade, () => hooks.music('fade')],
  ];
  let cueIdx = 0;

  const start = performance.now();
  let t = 0;
  let ended = false;

  return new Promise((resolve) => {
    /** Black screen: hand over to the game, then fade the cover away. */
    const finish = () => {
      if (ended) return;
      ended = true;
      if (t < T.fade) hooks.music('end'); // skipped: stop whatever is playing
      capturePadButton(null);
      removeEventListener('keydown', onKey, true);
      box.classList.add('black');
      atBlack();
      // Two frames so the game draws under the cover before it fades.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          box.classList.add('leaving');
          setTimeout(() => {
            box.remove();
            resolve();
          }, 950);
        }),
      );
    };

    // Skipping: the button, Esc / Enter / Space, or any controller button.
    box.querySelector('.intro-skip')!.addEventListener('click', finish);
    const onKey = (e: KeyboardEvent) => {
      e.stopImmediatePropagation(); // the screens underneath don't see keys during the intro
      if (e.repeat) return;
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        finish();
      }
    };
    addEventListener('keydown', onKey, true);
    // Wait a moment, so the press that started the new game doesn't skip it.
    setTimeout(() => !ended && capturePadButton(() => finish()), 400);

    const frame = (now: number) => {
      if (ended) return;
      t = (now - start) / 1000;
      while (cueIdx < cues.length && t >= cues[cueIdx][0]) cues[cueIdx++][1]();
      draw();
      words();
      if (t >= END) return finish();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });

  /** The HTML on top of the picture: news captions and the goodnight bubble. */
  function words() {
    const tvOn = t < T.tvOff;
    news.classList.toggle('hidden', !tvOn || t < NEWS[0].at);
    // The current line types itself out.
    const line = [...NEWS].reverse().find((l) => t >= l.at);
    if (line && tvOn) {
      const shown = line.text.slice(0, Math.floor((t - line.at) * 42));
      if (caption.textContent !== shown) caption.textContent = shown;
      if (status.textContent !== line.text) status.textContent = `News: ${line.text}`;
    }
    // The goodnight comes from the doorway.
    const sayIt = t >= T.goodnight && t < T.goodnightEnd;
    bubble.classList.toggle('hidden', !sayIt);
    if (sayIt && !status.textContent!.startsWith('Owner'))
      status.textContent = 'Owner: Goodnight, Leo. Sleep tight.';
  }

  /** One frame of the picture. */
  function draw() {
    ctx.setTransform(SHARP, 0, 0, SHARP, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#04050e';
    ctx.fillRect(0, 0, W, H);
    for (const [i, shot] of SHOTS.entries()) {
      const next = SHOTS[i + 1]?.from ?? END + 1;
      const fade = shot.fade ?? 0.5;
      if (t < shot.from || t > next + (SHOTS[i + 1]?.fade ?? 0.5)) continue;
      ctx.save();
      ctx.globalAlpha = ease(ramp(t, shot.from, shot.from + fade));
      shot.draw(ctx, t, ramp(t, shot.from, next + 0.5));
      ctx.restore();
    }
    // Vignette and cinema bars.
    const vig = ctx.createRadialGradient(W / 2, H / 2, 320, W / 2, H / 2, 860);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(2, 3, 14, 0.7)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, 34);
    ctx.fillRect(0, H - 34, W, 34);
    // Fade in from black at the start, out to black at the end.
    const black = Math.max(1 - ramp(t, 0, 1.4), ramp(t, T.fade, END - 0.1));
    if (black > 0) {
      ctx.fillStyle = `rgba(0, 0, 0, ${black})`;
      ctx.fillRect(0, 0, W, H);
    }
  }
}

// The paintings, loaded as soon as the title screen is up so that they're ready.
const paintings = new Map<string, HTMLImageElement>();
/** Gets the paintings ready to draw. */
export function loadIntro(): void {
  for (const src of [STORY.city, STORY.vault, STORY.claws, STORY.nap, STORY.bowtie, STORY.leo]) painting(src);
}
function painting(src: string): HTMLImageElement {
  let img = paintings.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    paintings.set(src, img);
  }
  return img;
}
type Ctx = CanvasRenderingContext2D;
/** A camera move: the spot in the painting (0..1) that's in the middle of the frame, and how close. */
type Look = [x: number, y: number, zoom: number];
/** Fills the frame with a painting, seen from between two views. */
function pan(ctx: Ctx, src: string, a: Look, b: Look, k: number): void {
  const img = painting(src);
  if (!img.complete || !img.width) return;
  const e = lerp(k, ease(k), 0.6);
  const z = Math.max(W / img.width, H / img.height) * lerp(a[2], b[2], e);
  const [w, h] = [img.width * z, img.height * z];
  // Never past the painting's edge.
  const x = Math.min(0, Math.max(W - w, W / 2 - lerp(a[0], b[0], e) * w));
  const y = Math.min(0, Math.max(H - h, H / 2 - lerp(a[1], b[1], e) * h));
  ctx.drawImage(img, x, y, w, h);
}
/** A soft pool of light. */
function light(ctx: Ctx, x: number, y: number, r: number, color: string, strength: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${color}, ${Math.max(0, strength)})`);
  g.addColorStop(1, `rgba(${color}, 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
/** Dust drifting through the light. */
function motes(ctx: Ctx, t: number, color: string, count: number, up: number): void {
  for (let i = 0; i < count; i++) {
    const seed = (i * 97.31) % 1;
    const x = ((((i * 211.7 + t * (6 + seed * 16)) % (W + 40)) + W + 40) % (W + 40)) - 20;
    const y = ((((i * 137.3 - t * up * (0.5 + seed)) % (H + 40)) + H + 40) % (H + 40)) - 20;
    const glow = 0.16 + 0.24 * (0.5 + 0.5 * Math.sin(t * (0.7 + seed) + i));
    ctx.fillStyle = `rgba(${color}, ${glow})`;
    ctx.beginPath();
    ctx.arc(x, y, 0.9 + ((i * 7) % 5) * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
}
/** The look of a picture on a TV: fine lines and a slow bright band. */
function tvLines(ctx: Ctx, t: number): void {
  ctx.fillStyle = 'rgba(6, 10, 40, 0.09)';
  for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1.6);
  const band = ((t * 130) % (H + 300)) - 150;
  const g = ctx.createLinearGradient(0, band - 110, 0, band + 110);
  g.addColorStop(0, 'rgba(140, 170, 255, 0)');
  g.addColorStop(0.5, 'rgba(140, 170, 255, 0.05)');
  g.addColorStop(1, 'rgba(140, 170, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

interface Shot {
  from: number;
  fade?: number; // seconds to fade in over the shot before
  draw: (ctx: Ctx, t: number, k: number) => void;
}
const SHOTS: Shot[] = [
  {
    // The news: the city at midnight.
    from: 0,
    draw(ctx, t, k) {
      pan(ctx, STORY.city, [0.7, 0.3, 1.18], [0.38, 0.36, 1.42], k);
      tvLines(ctx, t);
    },
  },
  {
    // The empty hall the music box was taken from.
    from: T.vault,
    draw(ctx, t, k) {
      pan(ctx, STORY.vault, [0.5, 0.52, 1.02], [0.5, 0.5, 1.55], k);
      ctx.globalCompositeOperation = 'lighter';
      light(ctx, W / 2, H * 0.48, 230, '255, 190, 110', 0.13 + Math.sin(t * 1.7) * 0.03);
      motes(ctx, t, '255, 214, 150', 34, 8);
      ctx.globalCompositeOperation = 'source-over';
      tvLines(ctx, t);
    },
  },
  {
    // What the thief left: claw marks.
    from: T.claws,
    draw(ctx, t, k) {
      pan(ctx, STORY.claws, [0.5, 0.42, 1.02], [0.5, 0.48, 1.3], k);
      // A glint runs along the claw marks.
      ctx.globalCompositeOperation = 'lighter';
      const s = ((t - T.claws) * 0.42) % 1;
      const on = Math.sin(s * Math.PI);
      light(ctx, lerp(820, 480, s), lerp(140, 600, s), 170, '200, 180, 255', 0.34 * on);
      motes(ctx, t, '176, 140, 255', 26, 14);
      ctx.globalCompositeOperation = 'source-over';
      tvLines(ctx, t);
    },
  },
  {
    // In front of the TV, somebody is fast asleep.
    from: T.nap,
    fade: 0.25,
    draw(ctx, t, k) {
      ctx.fillStyle = '#1a1b20';
      ctx.fillRect(0, 0, W, H);
      const img = painting(STORY.nap);
      if (img.complete && img.width) {
        const size = lerp(690, 760, ease(k));
        const breath = 1 + Math.sin(t * 1.7) * 0.004;
        ctx.save();
        ctx.translate(W / 2, H * 0.97);
        ctx.scale(1, breath);
        ctx.drawImage(img, -size / 2, -size * 0.97, size, size);
        ctx.restore();
        // The painting's edges melt into the dark room.
        for (const side of [-1, 1]) {
          const x = W / 2 + (side * size) / 2;
          const g = ctx.createLinearGradient(x + side * 2, 0, x - side * 130, 0);
          g.addColorStop(0, '#1a1b20');
          g.addColorStop(1, 'rgba(26, 27, 32, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(Math.min(x + side * 2, x - side * 130), 0, 132, H);
        }
      }
      // The TV's flicker, then only the light from the hall, until the door shuts.
      const tv = t < T.tvOff;
      const dark = tv ? 0.34 : lerp(0.62, 0.86, ease(ramp(t, T.doorShut - 0.5, T.doorShut)));
      ctx.fillStyle = `rgba(5, 7, 30, ${dark})`;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      if (tv) {
        const flicker = 0.4 + Math.sin(t * 11) * 0.07 + Math.sin(t * 29.3) * 0.05;
        light(ctx, W * 0.32, H * 1.1, 950, '70, 110, 255', flicker);
      } else {
        const hall = 1 - ease(ramp(t, T.doorShut - 0.6, T.doorShut));
        light(ctx, W * 1.02, H * 0.36, 980, '255, 170, 90', 0.4 * hall * ramp(t, T.tvOff, T.tvOff + 0.5));
        light(ctx, W * 0.2, -60, 760, '90, 120, 230', 0.28 * ramp(t, T.tvOff, T.tvOff + 1.5));
      }
      ctx.globalCompositeOperation = 'source-over';
      const click = ramp(t, T.tvOff, T.tvOff + 0.05) * (1 - ramp(t, T.tvOff + 0.05, T.tvOff + 0.5));
      ctx.fillStyle = `rgba(2, 3, 10, ${0.7 * click})`;
      ctx.fillRect(0, 0, W, H);
    },
  },
  {
    // The bow tie.
    from: T.bowtie,
    fade: 0.35,
    draw(ctx, t, k) {
      ctx.fillStyle = '#0a101b';
      ctx.fillRect(0, 0, W, H);
      const img = painting(STORY.bowtie);
      if (img.complete && img.width) {
        const w = lerp(690, 780, ease(k));
        const h = (w * img.height) / img.width;
        const y = lerp(-250, 6, ease(k));
        ctx.drawImage(img, (W - w) / 2, y, w, h);
        for (const side of [-1, 1]) {
          const x = W / 2 + (side * w) / 2;
          const g = ctx.createLinearGradient(x + side * 2, 0, x - side * 170, 0);
          g.addColorStop(0, '#0a101b');
          g.addColorStop(1, 'rgba(10, 16, 27, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(Math.min(x + side * 2, x - side * 170), 0, 172, H);
        }
      }
      // Moonlight from the window he's about to leave by.
      ctx.globalCompositeOperation = 'lighter';
      light(ctx, W * 0.86, H * 0.12, 760, '96, 130, 255', 0.3);
      motes(ctx, t, '170, 190, 255', 22, 6);
      ctx.globalCompositeOperation = 'source-over';
    },
  },
  {
    // Out on the rooftops.
    from: T.roof,
    fade: 0.4,
    draw(ctx, t, k) {
      pan(ctx, STORY.city, [0.4, 0.42, 1.5], [0.6, 0.34, 1.34], k);
      ctx.fillStyle = 'rgba(8, 10, 44, 0.22)';
      ctx.fillRect(0, 0, W, H);
      const img = painting(STORY.leo);
      if (img.complete && img.width) {
        // He rises into the frame, nearer than the city, so the two slide past each other.
        const rise = ease(ramp(t, T.roof, T.land + 0.5));
        const h = lerp(740, 790, ease(k));
        const w = (h * img.width) / img.height;
        const x = lerp(410, 350, ease(k));
        light(ctx, x, H * 0.42, 430, '120, 150, 255', 0.22);
        ctx.drawImage(img, x - w / 2, H + 60 - h * lerp(0.62, 0.97, rise) + Math.sin(t * 1.6) * 1.5, w, h);
      }
      ctx.globalCompositeOperation = 'lighter';
      motes(ctx, t, '255, 210, 140', 26, 18);
      ctx.globalCompositeOperation = 'source-over';
    },
  },
];
