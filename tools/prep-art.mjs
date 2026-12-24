// Prepares the art: trims and scales loot pictures into art/sprites/loot/, floor and wall textures into
// art/sprites/tex/, and the paintings for the menus and story scenes into art/sprites/pics/.
// Usage: node tools/prep-art.mjs [pics]   (The characters in the heists are made by tools/puppets/make.py.)
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require('playwright');
} catch {
  playwright = require('/opt/node22/lib/node_modules/playwright');
}
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'art/models');

/** The longest side of a loot picture, in game px. */
const LOOT_SIZE = 40;
/** Stored pixels per game pixel for loot: more, since the reports and the planning board show it large. */
const LOOT_SCALE = 4.5;

const exe = existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined;
const browser = await playwright.chromium.launch({ executablePath: exe });
const page = await browser.newPage();
await page.setContent('<!doctype html><body></body>');
await page.evaluate(() => {
  /** Loads an image; returns its opaque bounds and where its feet are. */
  window.measure = async (url) => {
    const img = new Image();
    img.src = url;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width,
      y0 = c.height,
      x1 = -1,
      y1 = -1;
    for (let y = 0; y < c.height; y++)
      for (let x = 0; x < c.width; x++)
        if (d[(y * c.width + x) * 4 + 3] > 24) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    const band = Math.max(4, Math.round((y1 - y0) * 0.06));
    let sum = 0,
      n = 0;
    for (let y = y1 - band; y <= y1; y++)
      for (let x = x0; x <= x1; x++)
        if (d[(y * c.width + x) * 4 + 3] > 24) {
          sum += x;
          n++;
        }
    return { w: img.width, h: img.height, x0, y0, x1, y1, feet: n ? sum / n : (x0 + x1) / 2 };
  };
  /** Crops and scales an image (halving steps, for smoothness) to a webp data URL. */
  window.resize = async (url, sx, sy, sw, sh, w, h, rim = 0, rimColor = 'rgba(232,222,196,0.8)') => {
    const img = new Image();
    img.src = url;
    await img.decode();
    let c = document.createElement('canvas');
    c.width = sw;
    c.height = sh;
    c.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    while (c.width / 2 > w) {
      const n = document.createElement('canvas');
      n.width = Math.round(c.width / 2);
      n.height = Math.round(c.height / 2);
      const x = n.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(c, 0, 0, n.width, n.height);
      c = n;
    }
    const out = document.createElement('canvas');
    out.width = w + 2 * rim;
    out.height = h + 2 * rim;
    const x = out.getContext('2d');
    x.imageSmoothingQuality = 'high';
    if (rim) {
      // A pale rim of moonlight around the silhouette, so characters read on dark floors.
      const sil = document.createElement('canvas');
      sil.width = out.width;
      sil.height = out.height;
      const sx = sil.getContext('2d');
      sx.imageSmoothingQuality = 'high';
      sx.drawImage(c, rim, rim, w, h);
      sx.globalCompositeOperation = 'source-in';
      sx.fillStyle = rimColor;
      sx.fillRect(0, 0, sil.width, sil.height);
      for (let i = 0; i < 16; i++)
        x.drawImage(sil, Math.cos((i * Math.PI) / 8) * rim, Math.sin((i * Math.PI) / 8) * rim);
    }
    x.drawImage(c, rim, rim, w, h);
    return out.toDataURL('image/webp', 0.8);
  };
});
const dataUrl = (file) =>
  `data:image/${file.endsWith('.png') ? 'png' : 'webp'};base64,${readFileSync(file).toString('base64')}`;
const save = (file, url) => writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));

/** `node tools/prep-art.mjs pics` only does the paintings. */
const picsOnly = process.argv.includes('pics');

if (!picsOnly) {
  mkdirSync(join(root, 'art/sprites/loot'), { recursive: true });
  // Loot pictures (art/models/loot_<name>.webp, names in art/LOOT_LIST.md) are found automatically
  // and listed in src/render/lootArt.gen.ts.
  const byName = readdirSync(src).filter((f) => /^loot_.+\.(webp|png)$/.test(f));
  const named = {};
  for (const file of byName) {
    const key = file.slice(5).replace(/\.(webp|png)$/, '');
    const url = dataUrl(join(src, file));
    const b = await page.evaluate((u) => window.measure(u), url);
    const sw = b.x1 - b.x0 + 1,
      sh = b.y1 - b.y0 + 1;
    const k = (LOOT_SIZE * LOOT_SCALE) / Math.max(sw, sh);
    const w = Math.round(sw * k),
      h = Math.round(sh * k);
    save(
      join(root, 'art/sprites/loot', `${key}.webp`),
      await page.evaluate((a) => window.resize(...a), [url, b.x0, b.y0, sw, sh, w, h]),
    );
    named[key] = { w, h };
  }
  const ident = (k) => `art_${k.replace(/[^a-z0-9]/gi, '_')}`;
  writeFileSync(
    join(root, 'src/render/lootArt.gen.ts'),
    `// Made by tools/prep-art.mjs: loot pictures uploaded by name (art/models/loot_<name>.webp). Don't edit.\n` +
      Object.keys(named)
        .map((k) => `import ${ident(k)} from '../../art/sprites/loot/${k}.webp';\n`)
        .join('') +
      `\nexport const NAMED_LOOT_ART: Record<string, { url: string; w: number; h: number }> = {\n` +
      Object.entries(named)
        .map(([k, v]) => `  '${k}': { url: ${ident(k)}, w: ${v.w}, h: ${v.h} },\n`)
        .join('') +
      `};\n`,
  );
  console.log(`loot pictures by name: ${byName.length}`);

  // Floor and wall textures: square, scaled to 256 so they stay crisp without shimmering.
  const TEXTURES = [
    'tex_marble',
    'tex_carpet',
    'tex_parquet',
    'tex_wood',
    'tex_planks',
    'tex_checker',
    'tex_cobble',
    'tex_stone',
    'tex_concrete',
    'tex_aqua',
    'tex_brick',
    'ext_water',
    'ext_roof',
    'ext_grass',
    'dec_creak',
    'dec_plate',
    'w_museum',
    'w_manor',
    'w_opera',
    'w_aquarium',
    'w_warehouse',
    'w_fish',
    'w_lair',
    'wall_gothic',
    'wall_marble',
    'wall_metal',
    'wall_wallpaper',
    'wall_wood',
    'wall_white',
    'wall_tile',
  ];
  mkdirSync(join(root, 'art/sprites/tex'), { recursive: true });
  for (const name of TEXTURES) {
    const url = dataUrl(join(src, `${name}.webp`));
    const b = await page.evaluate((u) => window.measure(u), url);
    save(
      join(root, 'art/sprites/tex', `${name}.webp`),
      await page.evaluate((a) => window.resize(...a), [url, 0, 0, b.w, b.h, 256, 256]),
    );
  }
  console.log(`textures: ${TEXTURES.length}`);
}

// Paintings for the menus and the story, scaled to fit their spot:
// [file, longest side in pixels, the part of the painting to keep (0..1: x, y, width, height), another name].
const PICTURES = [
  ['keyart', 1920],
  ...['clock', 'moon', 'pearl', 'prism', 'seed'].map((v) => [`win_leo_${v}`, 760]),
  ...['luna', 'mittens', 'sammy', 'prof'].map((r) => [`win_${r}_moon`, 760]),
  ['cat_leo', 960],
  ...['luna', 'mittens', 'sammy', 'prof'].map((c) => [`cat_${c}`, 420]),
  ...['guard', 'dog', 'robot', 'nightclaw'].map((c) => [`anim_${c}_idle`, 420]),
  ['legend_leo', 900],
  ['boss_nightclaw', 900],
  ['boss_getaway', 700],
  ['story_crew', 1280],
  ['story_letter', 1280],
  ['vault_room', 1280],
  ['card_mark', 900],
  ['card_catnap', 900],
  ['card_strut', 1280],
  // The narrator, and Slick Whiskers the fence.
  ['card_disguise', 700, [0.065, 0.065, 0.87, 0.85], 'narrator'],
  ['card_bigplan', 420, [0.27, 0.13, 0.355, 0.42], 'fence'],
  ...['decoy', 'smoke', 'emp', 'sardine', 'treat'].map((g) => [`g_${g}`, 72]),
  // Flat pieces for the heists: things that hang on walls, and the aquarium's tanks.
  ...['manor', 'museum', 'opera', 'rail', 'toy', 'aquarium', 'fish', 'lair', 'warehouse', 'lab'].map((w) => [
    `wd_${w}`,
    210,
  ]),
  ['spr_window', 210],
  ['spr_tank', 260],
  ['spr_tanktall', 260],
  ['spr_statue', 240],
  ['spr_tree', 260],
  ['spr_shelf', 230],
  // The lair's room, which fills out as it's fixed up.
  ['hideout_solo', 1280],
  ['hideout', 1280],
  ['hideout_crew', 1280],
  // The night city: sharp for the story, and small for behind a heist, so it's soft and out of focus there.
  ['story_tower', 1280, null, 'city'],
  ['story_tower', 512],
  // A landmark for each heist's card (src/ui/pictures.ts).
  ...[
    'aquarium',
    'cafe',
    'fish',
    'lab',
    'lair_bell',
    'lair_gate',
    'lair_gears',
    'lair_hall',
    'lair_spire',
    'manor',
    'museum',
    'opera',
    'toy',
    'warehouse',
  ].map((l) => [`lm_${l}`, 340]),
  ['big_museum', 340],
  ['big_fish', 340],
];
mkdirSync(join(root, 'art/sprites/pics'), { recursive: true });
for (const [name, size, part, as = name] of PICTURES) {
  const url = dataUrl(join(src, `${name}.webp`));
  const b = await page.evaluate((u) => window.measure(u), url);
  const [x, y, w, h] = (part ?? [0, 0, 1, 1]).map((v, i) => Math.round(v * (i % 2 ? b.h : b.w)));
  const k = Math.min(1, size / Math.max(w, h));
  save(
    join(root, 'art/sprites/pics', `${as}.webp`),
    await page.evaluate((a) => window.resize(...a), [url, x, y, w, h, Math.round(w * k), Math.round(h * k)]),
  );
}
console.log(`pictures: ${PICTURES.length}`);
await browser.close();
