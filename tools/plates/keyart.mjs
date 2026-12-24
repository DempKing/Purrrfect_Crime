// Draws the title screen's rooftop, with the whole cast, large: art/models/keyart.webp, for the store images
// (scripts/steam-art.mjs). Usage: node tools/plates/keyart.mjs
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { build } from 'esbuild';

const { chromium } = createRequire(import.meta.url)('playwright');
const [W, H] = [2560, 1440];
const { outputFiles } = await build({
  stdin: {
    contents: `import { drawShot, plate } from './src/ui/film';
      import { titleShot } from './src/ui/scenes';
      window.keyart = async (w, h) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const shot = titleShot(w / h, 1);
        drawShot(c, await plate(shot.plate), shot, 1);
        return c.toDataURL('image/webp', 0.92);
      };`,
    resolveDir: process.cwd(),
    loader: 'ts',
  },
  bundle: true,
  write: false,
  format: 'iife',
  loader: { '.webp': 'dataurl' },
});
const browser = await chromium.launch({
  args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage();
await page.addScriptTag({ content: outputFiles[0].text });
const url = await page.evaluate(([w, h]) => window.keyart(w, h), [W, H]);
writeFileSync('art/models/keyart.webp', Buffer.from(url.split(',')[1], 'base64'));
await browser.close();
