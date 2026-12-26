// Junta el visor en un solo archivo: npx vite-node tools/arte/hacer-visor.ts salida.html
import { readFileSync, writeFileSync } from 'node:fs';
import { build } from 'vite';

const glbs = Object.fromEntries(['gato', 'perro', 'conejo'].map((n) => [n, readFileSync(`tools/arte/modelos/${n}.glb`).toString('base64')]));
const out = await build({
  configFile: false,
  logLevel: 'warn',
  define: { __GLBS__: JSON.stringify(glbs) },
  build: { write: false, lib: { entry: 'tools/arte/visor.ts', formats: ['iife'], name: 'Muestra' } },
});
const chunk = (Array.isArray(out) ? out[0] : out) as { output: { code?: string }[] };
const code = chunk.output[0].code!.replaceAll('</script', '<\\/script');
const page = readFileSync('tools/arte/visor.html', 'utf8').replace('/*CODE*/', () => code);
writeFileSync(process.argv.at(-1)!, page);
console.log(Math.round(page.length / 1024), 'KB');
