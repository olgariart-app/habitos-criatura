// Genera las miniaturas de la tienda (public/items) y los retratos de los animales (public/pets) con los mismos modelos del juego.
// Uso: `npx vite --port 5199` en otra terminal y después `node tools/thumbnails.mjs [expresión para elegir ids]`.
// Necesita Playwright instalado aparte; no es una dependencia de la app.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const out = new URL('../public/items/', import.meta.url);
mkdirSync(out, { recursive: true });
const only = new RegExp(process.argv[2] ?? '');
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
await page.routeWebSocket(/.*/, () => undefined); // que un cambio en el código no recargue la página a medias
await page.goto('http://localhost:5199/tools/studio.html');
await page.waitForFunction(() => window.studio);
const ids = await page.evaluate(() => window.studio.items.map((i) => i.id));
for (const id of ids.filter((i) => only.test(i))) {
  const url = await page.evaluate((i) => window.studio.item(i), id);
  if (url) writeFileSync(new URL(`${id}.webp`, out), Buffer.from(url.split(',')[1], 'base64'));
  else console.warn('Sin miniatura:', id);
}
// Retratos de los animales (public/pets): cuerpo entero y cara
const pets = new URL('../public/pets/', import.meta.url);
mkdirSync(pets, { recursive: true });
for (const id of (await page.evaluate(() => window.studio.varieties)).filter((i) => only.test(i)))
  for (const face of [false, true]) {
    const url = await page.evaluate(([i, f]) => window.studio.portrait(i, f), [id, face]);
    writeFileSync(new URL(`${id}${face ? '-cara' : ''}.webp`, pets), Buffer.from(url.split(',')[1], 'base64'));
  }
await browser.close();
