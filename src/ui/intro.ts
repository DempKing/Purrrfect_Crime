// The opening for a new game: Leo naps while his owner watches the news about NightClaw's latest heist. The
// owner goes to bed; Leo opens one eye, straightens his bow tie, and is out of the window and over the
// rooftops. Played with the 3D cast on the 3D sets (film.ts); the words are HTML on top.
import type { Pose } from '../render/models/pose';
import { hand } from '../render/models/pose';
import type { Rig } from '../render/models/rig';
import { warmUp } from '../render/models/stage';
import { crouched, suave } from '../render/models/stances';
import { drawShot, NIGHT, plate, type PlateName, type Shot } from './film';
import { capturePadButton } from './gamepad';

export interface IntroHooks {
  sound: (name: 'whoosh' | 'door' | 'creak' | 'pounce') => void;
  /** The music's moments: the news comes on, the TV goes off, the fade to black, or the intro ends early. */
  music: (moment: 'news' | 'tv-off' | 'fade' | 'end') => void;
}

// The script, in seconds.
const T = {
  tvOff: 15.5,
  goodnight: 16.6,
  walkOff: 18.4,
  doorShut: 21,
  closeUp: 21.4,
  earTwitch: 21.8,
  eyeOpen: 22.5,
  headUp: 23.1,
  dressed: 24.3, // the bow tie
  sneak: 26.2,
  atWindow: 28.6,
  hop: 29.2,
  out: 30,
  roof: 30.6,
  fade: 33.4,
};
const END = 34.6; // when the screen is fully black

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
const CARD_AT = 12.2; // the calling card appears on the TV

/** NightClaw's calling card: midnight blue, three silver claw marks. */
const NIGHTCLAW_CARD = `<svg viewBox="0 0 120 76" aria-hidden="true">
  <defs><linearGradient id="nc-card" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d2348"/><stop offset="1" stop-color="#0c0f24"/></linearGradient></defs>
  <rect x="1" y="1" width="118" height="74" rx="3" fill="url(#nc-card)" stroke="#8f9ac4" stroke-width=".8"/>
  <path d="M43 15 Q51 32 47 52 Q48 32 43 15 M58 12 Q66 31 61 54 Q63 31 58 12 M73 15 Q81 32 76 52 Q78 32 73 15" fill="#dfe6ff" stroke="#dfe6ff" stroke-width="1.6" stroke-linejoin="round"/>
  <text x="60" y="67" text-anchor="middle" font-family="Georgia, serif" font-size="7" letter-spacing="2" fill="#c3cbea">N · C</text>
</svg>`;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
/** 0 before a, 1 after b, a straight ramp between. */
const ramp = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const ease = (v: number) => v * v * (3 - 2 * v);
const lerp = (a: number, b: number, v: number) => a + (b - a) * v;

/** Where someone is along a path of points, and which way they're facing. */
function along(path: [number, number][], k: number): { x: number; z: number; yaw: number; far: number } {
  const lens = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]));
  const all = lens.reduce((a, b) => a + b, 0);
  let left = all * k;
  let i = 0;
  while (i < lens.length - 1 && left > lens[i]) left -= lens[i++];
  const [a, b] = [path[i], path[i + 1]];
  const q = lens[i] ? Math.min(1, left / lens[i]) : 1;
  return {
    x: lerp(a[0], b[0], q),
    z: lerp(a[1], b[1], q),
    yaw: Math.atan2(b[0] - a[0], b[1] - a[1]),
    far: all * k,
  };
}

const STOOL: [number, number, number] = [1.42, 0.375, -0.2];
/** Lit by the television: cold, from in front, never quite steady. */
const flicker = (t: number) =>
  1 + Math.sin(t * 11) * 0.09 + Math.sin(t * 29.3) * 0.06 + (Math.sin(t * 2.3) > 0.97 ? 0.3 : 0);

/** The picture for each moment. */
export function introShot(t: number): Shot {
  if (t < 5.6) return sofa(t);
  if (t < 9.8) return news(t, 5.6);
  if (t < CARD_AT - 0.1) return asleep(t);
  if (t < 14) return news(t, CARD_AT);
  if (t < T.tvOff) return sofa(t);
  if (t < T.closeUp) return goodnight(t);
  if (t < T.dressed) return waking(t);
  if (t < T.sneak) return bowTie(t);
  if (t < T.roof) return window(t);
  return roof(t);
}

/** From behind the sofa: the news is on, and Leo is asleep on his stool. */
function sofa(t: number): Shot {
  const f = flicker(t);
  const push = ramp(t, 0, 16);
  return {
    plate: 'parlor_sofa',
    focus: [0.47, 0.5],
    zoom: 1.02 + push * 0.1,
    light: {
      lamp: [-0.35, 0.3, -0.85],
      color: [0.75 * f, 1.0 * f, 1.6 * f],
      below: [0.1, 0.07, 0.06],
      above: [0.2, 0.16, 0.18],
      moon: [0.5 * f, 0.7 * f, 1.2 * f],
      side: -1,
      moonlit: 0.6,
      exposure: 1,
    },
    paint: (ctx, to) => {
      const [x0, y0] = to([-0.52, 1.21, -2.12]);
      const [x1, y1] = to([0.12, 0.73, -2.12]);
      const img = newsPicture;
      if (img) ctx.drawImage(img, 160, 40, 960, 640, x0, y0, x1 - x0, y1 - y0);
      ctx.fillStyle = `rgba(150, 190, 255, ${0.12 * f})`;
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      glow(ctx, (x0 + x1) / 2, (y0 + y1) / 2, 0.16 * f);
    },
    shadow: { slant: [0, 0.6], dark: 0 },
    front: SOFA_BACK,
    cast: [
      {
        name: 'owner',
        at: [0.02, -0.66, 0.02],
        yaw: Math.PI,
        size: 1.9,
        still: true,
        move: { id: 'sit' },
        tune: (p) => {
          p.add('head', 0.03, Math.sin(t * 0.5) * 0.08, 0.05);
          // A hand comes up with the remote.
          const k = ease(ramp(t, T.tvOff - 0.7, T.tvOff - 0.25));
          p.add('armR', -1.5 * k);
          p.add('foreR', -0.5 * k);
        },
      },
      { name: 'nap', at: STOOL, yaw: 2.5, size: 1.2, move: { id: 'z', asleep: true } },
    ],
  };
}
/** The sofa's back, which the owner sits behind. */
const SOFA_BACK: [number, number][] = [
  [0, 1],
  [0, 0.74],
  [0.74, 0.74],
  [0.74, 1],
];

let newsPicture: HTMLImageElement | null = null;

/** The report itself, filling the frame, with a television's lines across it. */
function news(t: number, from: number): Shot {
  return {
    plate: 'museum',
    focus: [0.5, 0.52],
    zoom: 1.05 + (t - from) * 0.035,
    light: {},
    cast: [],
    paint: (ctx) => {
      const { width: w, height: h } = ctx.canvas;
      ctx.fillStyle = 'rgba(120, 165, 255, 0.1)';
      ctx.fillRect(0, 0, w, h);
      const line = Math.max(2, Math.round(h / 240));
      ctx.fillStyle = 'rgba(0, 0, 10, 0.17)';
      for (let y = 0; y < h; y += line * 2) ctx.fillRect(0, y, w, line);
      // A band of interference rolling down, and a cut between pictures.
      const y = ((t * 0.21) % 1.3) * h;
      ctx.fillStyle = 'rgba(220, 235, 255, 0.05)';
      ctx.fillRect(0, y, w, h * 0.12);
      const cut = 1 - ramp(t, from, from + 0.18);
      if (cut > 0) {
        ctx.fillStyle = `rgba(225, 235, 255, ${cut * 0.7})`;
        ctx.fillRect(0, 0, w, h);
      }
    },
  };
}

const LAMPLIGHT: Shot['light'] = {
  lamp: [0.75, 0.5, 0.2],
  color: [1.7, 1.15, 0.62],
  below: [0.1, 0.07, 0.07],
  above: [0.24, 0.27, 0.42],
  moon: [0.45, 0.55, 1],
  side: -1,
  moonlit: 0.8,
};

/** Leo close up, in the light of the television. One ear is listening. */
function asleep(t: number): Shot {
  const f = flicker(t);
  return {
    ...stool(t, 2.35 + (t - 9.8) * 0.05, true, 0),
    light: {
      lamp: [0.4, 0.35, 0.8],
      color: [0.62 * f, 0.85 * f, 1.45 * f],
      below: [0.07, 0.07, 0.12],
      above: [0.16, 0.18, 0.3],
      moon: [1.2, 0.75, 0.4],
      side: 1,
      moonlit: 0.4,
      exposure: 1,
    },
  };
}
function stool(t: number, zoom: number, shut: boolean, up: number): Shot {
  const twitch = (at: number) => (t > at && t < at + 0.32 ? Math.sin((t - at) * 40) * 0.24 : 0);
  return {
    plate: 'parlor_stool',
    focus: [0.36, 0.56],
    zoom,
    light: LAMPLIGHT,
    shadow: { slant: [0.4, -0.35], dark: 0.6, floor: STOOL[1] },
    cast: [
      {
        name: 'nap',
        at: STOOL,
        yaw: 3.0,
        size: 1.2,
        still: true,
        move: { id: 'z', asleep: shut },
        tune: (p) => {
          p.add('earL', 0, 0, twitch(11) + twitch(T.earTwitch) + twitch(T.earTwitch + 0.45));
          p.add(
            'head',
            -0.22 * up,
            0.5 * ease(ramp(t, T.headUp + 0.3, T.headUp + 0.75)) - 0.1 * up,
            -0.1 * up,
          );
          // Heavy eyes, opening bit by bit.
          if (!shut) p.size.set('eyes', [1, lerp(0.45, 1, ease(ramp(t, T.eyeOpen, T.eyeOpen + 0.5))), 1]);
        },
      },
    ],
  };
}

/** The television is off. The owner says goodnight and goes up to bed. */
function goodnight(t: number): Shot {
  const walk = ramp(t, T.walkOff, T.doorShut);
  const at = along(
    [
      [0.55, -0.72],
      [1.55, -0.72],
      [2.02, 0.3],
      [2.06, 2.2],
    ],
    walk,
  );
  const s = stool(t, 1.08 + ramp(t, T.tvOff, T.closeUp) * 0.06, true, 0);
  const bend =
    ease(ramp(t, T.goodnight, T.goodnight + 0.5)) * (1 - ease(ramp(t, T.walkOff - 0.4, T.walkOff)));
  s.focus = [0.5, 0.5];
  s.cast.push({
    name: 'owner',
    at: [at.x, 0, at.z],
    yaw: walk > 0 ? at.yaw : 1.45,
    size: 1.9,
    move: walk > 0 && walk < 1 ? { id: 'walk', gait: 'walk', phase: at.far * 1.02 } : { id: 'stand' },
    tune: (p, rig) => {
      p.add('chest', 0.42 * bend);
      // A stroke along Leo's back.
      const k = bend;
      if (k > 0) hand(p, rig, 'L', [6 + Math.sin(t * 3) * 1.5, 27, 20], k);
    },
  });
  const dark = Math.max(0, 1 - ramp(t, T.tvOff, T.tvOff + 0.5));
  if (dark > 0)
    s.paint = (ctx) => {
      ctx.fillStyle = `rgba(2, 3, 12, ${dark * 0.8})`;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    };
  return s;
}

/** Alone at last: an ear, an eye, and then the whole of him awake. */
function waking(t: number): Shot {
  const s = stool(t, 2.5 + (t - T.closeUp) * 0.07, t < T.eyeOpen, ease(ramp(t, T.headUp, T.headUp + 0.6)));
  // The hall light has gone out.
  s.light = { ...LAMPLIGHT, color: [0.95, 0.72, 0.5], moon: [0.7, 0.9, 1.6], exposure: 0.95 };
  s.paint = (ctx) => {
    ctx.fillStyle = 'rgba(4, 6, 26, 0.42)';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  };
  return s;
}

const MOONLIGHT: Shot['light'] = {
  lamp: [0.55, 0.62, -0.35],
  color: [0.95, 1.12, 1.6],
  below: [0.06, 0.06, 0.1],
  above: [0.2, 0.25, 0.42],
  moon: [0.8, 1, 1.75],
  side: 1,
  moonlit: 0.9,
  exposure: 1.1,
};

/** Dressed for work: he straightens his bow tie by the light of the window. */
function bowTie(t: number): Shot {
  const k = ease(ramp(t, T.dressed + 0.35, T.dressed + 0.8)) * (1 - ease(ramp(t, T.sneak - 0.4, T.sneak)));
  return {
    plate: 'parlor_window',
    focus: [0.62, 0.42],
    zoom: 1.35 + (t - T.dressed) * 0.05,
    light: { ...MOONLIGHT, lamp: [-0.55, 0.55, 0.55], color: [0.8, 0.92, 1.35] },
    shadow: { slant: [-0.5, 0.9], dark: 0.5 },
    cast: [
      {
        name: 'leo',
        at: [1.16, 0, -1.28],
        yaw: -0.72,
        move: { id: 'tie', load: 0.1 },
        tune: (p: Pose, rig: Rig) => {
          p.add('head', 0.12 * k, -0.1, 0.06 * k);
          const pull = Math.sin((t - T.dressed) * 9) * 0.35 * k;
          hand(p, rig, 'R', [-2.6 - pull, rig.rest('armL').y + 1.6, 8.6], k);
          hand(p, rig, 'L', [2.6 + pull, rig.rest('armL').y + 1.6, 8.6], k);
          p.add('handR', 0.8 * k);
          p.add('handL', 0.8 * k);
        },
      },
    ],
  };
}

/** Across the room, onto the sill, and out. */
function window(t: number): Shot {
  const at = along(
    [
      [1.2, -0.95],
      [1.75, -1.6],
      [2.02, -2.15],
    ],
    ramp(t, T.sneak, T.atWindow),
  );
  const hop = ramp(t, T.hop, T.out);
  const out = ease(ramp(t, T.out + 0.1, T.roof));
  const up = hop > 0 ? ease(ramp(hop, 0.25, 0.8)) : 0;
  const y = up * 0.64 + Math.sin(Math.PI * ramp(hop, 0.22, 0.85)) * 0.12 - out * 0.9;
  return {
    plate: 'parlor_window',
    focus: [0.55, 0.5],
    zoom: 1.04 + ramp(t, T.sneak, T.roof) * 0.08,
    light: MOONLIGHT,
    shadow: { slant: [-0.45, 0.8], dark: hop > 0.2 ? 0 : 0.65 },
    front: out > 0 ? BELOW_SILL : undefined,
    cast: [
      {
        name: 'leo',
        at: [at.x + up * 0.03, y, at.z - up * 0.42 - out * 0.5],
        yaw: at.yaw,
        move:
          hop > 0 && hop < 1
            ? { id: 'hop', gait: 'leap', leapT: hop, load: 0.1 }
            : hop >= 1
              ? { id: 'sill', load: 0.1 }
              : t < T.atWindow
                ? { id: 'sneak', gait: 'sneak', phase: at.far * 1.35, load: 0.1 }
                : { id: 'wait', load: 0.1 },
        tune: hop >= 1 ? crouched : undefined,
      },
    ],
  };
}

/** The wall under the window, which hides him once he has dropped outside. */
const BELOW_SILL: [number, number][] = [
  [0, 0.637],
  [1, 0.637],
  [1, 1],
  [0, 1],
];

/** The rooftops are his. */
function roof(t: number): Shot {
  const k = ramp(t, T.roof, END);
  return {
    plate: 'rooftop',
    focus: [0.56, 0.47],
    zoom: 1.75 - ease(k) * 0.5,
    light: { ...NIGHT, color: [0.7, 0.6, 0.5], exposure: 0.95 },
    shadow: { slant: [-0.3, 1], dark: 0.5 },
    cast: [{ name: 'leo', at: [0.34, 0.15, -0.72], yaw: 0.35, move: { id: '', load: 0.1 }, tune: suave }],
  };
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, a: number): void {
  const { width: w, height: h } = ctx.canvas;
  const g = ctx.createRadialGradient(x, y, 0, x, y, w * 0.4);
  g.addColorStop(0, `rgba(110, 160, 255, ${a})`);
  g.addColorStop(1, 'rgba(60, 100, 220, 0)');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

const SETS: PlateName[] = ['parlor_sofa', 'museum', 'parlor_stool', 'parlor_window', 'rooftop'];

/** Plays the intro. `atBlack` runs once the screen is black (start the tutorial there), then it fades away. */
export function playIntro(hooks: IntroHooks, atBlack: () => void): Promise<void> {
  const box = document.createElement('div');
  box.className = 'intro';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Intro');
  box.innerHTML = `<div class="intro-stage">
      <canvas aria-hidden="true"></canvas>
      <div class="intro-black"></div>
      <div class="intro-tv hidden"><span>Left at the scene</span>${NIGHTCLAW_CARD}</div>
      <p class="intro-bubble hidden">“Goodnight, Leo. Sleep tight.”</p>
      <div class="intro-news hidden">
        <div class="intro-chyron"><b>BREAKING</b><span>Midnight Music Box stolen</span></div>
        <p class="intro-caption"></p>
      </div>
      <button class="intro-skip" type="button">Skip ▸▸</button>
      <p class="sr-only" role="status" aria-live="polite"></p>
    </div>`;
  document.body.appendChild(box);
  const canvas = box.querySelector('canvas')!;
  const tvCard = box.querySelector<HTMLElement>('.intro-tv')!;
  const bubble = box.querySelector<HTMLElement>('.intro-bubble')!;
  const news = box.querySelector<HTMLElement>('.intro-news')!;
  const caption = box.querySelector<HTMLElement>('.intro-caption')!;
  const status = box.querySelector<HTMLElement>('[role=status]')!;
  const black = box.querySelector<HTMLElement>('.intro-black')!;

  // Music and one-off sounds, each played once when its moment passes.
  const cues: [number, () => void][] = [
    [NEWS[0].at, () => hooks.music('news')],
    [T.tvOff, () => hooks.music('tv-off')],
    [T.doorShut, () => hooks.sound('door')],
    [T.dressed, () => hooks.sound('whoosh')],
    [T.atWindow, () => hooks.sound('creak')],
    [T.hop + 0.2, () => hooks.sound('pounce')],
    [T.fade, () => hooks.music('fade')],
  ];
  let cueIdx = 0;
  const sets = new Map<PlateName, HTMLImageElement>();
  let start = 0;
  let t = 0;
  let ended = false;
  let sharp = Math.min(devicePixelRatio || 1, 1.75);
  let slow = 0;
  let last = 0;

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
      // On a slow device, smaller pictures rather than a slide show.
      if (last && now - last < 1000) slow += (now - last - slow) * 0.1;
      last = now;
      if (slow > 40 && sharp > 0.6) {
        sharp *= 0.8;
        slow = 20;
      }
      draw();
      words();
      if (t >= END) return finish();
      requestAnimationFrame(frame);
    };
    // Curtain up once the sets and the cast are ready (it's black until then).
    void Promise.all(SETS.map(async (n) => sets.set(n, await plate(n)))).then(() => {
      newsPicture = sets.get('museum')!;
      warmUp(['owner', 'nap', 'leo']);
      start = performance.now();
      requestAnimationFrame(frame);
    });
  });

  /** The HTML on top of the picture: news captions, the calling card on the TV, the goodnight. */
  function words() {
    const tvOn = t < T.tvOff;
    news.classList.toggle('hidden', !tvOn || t < NEWS[0].at);
    tvCard.classList.toggle('hidden', t < CARD_AT || t >= 14);
    // The current line types itself out.
    const line = [...NEWS].reverse().find((l) => t >= l.at);
    if (line && tvOn) {
      const shown = line.text.slice(0, Math.floor((t - line.at) * 42));
      if (caption.textContent !== shown) caption.textContent = shown;
      if (status.textContent !== `News: ${line.text}`) status.textContent = `News: ${line.text}`;
    }
    const sayIt = t >= T.goodnight + 0.2 && t < T.walkOff + 0.5;
    bubble.classList.toggle('hidden', !sayIt);
    if (sayIt && !status.textContent!.startsWith('Owner'))
      status.textContent = 'Owner: Goodnight, Leo. Sleep tight.';
  }

  /** One frame of the picture. */
  function draw() {
    const w = Math.round(canvas.clientWidth * sharp);
    const h = Math.round(canvas.clientHeight * sharp);
    if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const shot = introShot(t);
    drawShot(canvas, sets.get(shot.plate)!, shot, t);
    // In from black at the start, out to black at the end.
    black.style.opacity = String(Math.max(1 - ramp(t, 0, 1.4), ramp(t, T.fade, END - 0.1)));
  }
}
