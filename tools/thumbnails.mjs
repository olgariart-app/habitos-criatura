// Genera las miniaturas de la tienda (public/items/*.webp) con los mismos modelos del juego.
// Uso: `npx vite --port 5199` en otra terminal y después `node tools/thumbnails.mjs`.
// Necesita Playwright instalado aparte; no es una dependencia de la app.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const out = new URL('../public/items/', import.meta.url);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
await page.goto('http://localhost:5199/tools/studio.html');
await page.waitForFunction(() => window.studio);
const ids = await page.evaluate(() => window.studio.items.map((i) => i.id));
for (const id of ids.filter((i) => !process.argv[2] || i.startsWith(process.argv[2]))) {
  const url = await page.evaluate((i) => window.studio.item(i), id);
  if (url) writeFileSync(new URL(`${id}.webp`, out), Buffer.from(url.split(',')[1], 'base64'));
  else console.warn('Sin miniatura:', id);
}
await browser.close();
