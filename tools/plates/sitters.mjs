// Takes pictures of the game's own cast, on a clear background, for the loot paintings (paint.py) to use.
// Usage: node tools/plates/sitters.mjs <folder>
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'esbuild';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] ?? '/tmp/sitters';
mkdirSync(out, { recursive: true });
const { outputFiles } = await build({
  stdin: {
    contents: `import { modelImage } from './src/render/models/stage';
      window.sit = (n, s) => modelImage(n, s);`,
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
for (const name of [
  'leo',
  'luna',
  'mittens',
  'sammy',
  'prof',
  'narrator',
  'nightclaw',
  'watch',
  'captain',
  'sniffer',
]) {
  const url = await page.evaluate((n) => window.sit(n, 'bust'), name);
  if (url) writeFileSync(join(out, `${name}.png`), Buffer.from(url.split(',')[1], 'base64'));
  else console.log(`no ${name}`);
}
await browser.close();
