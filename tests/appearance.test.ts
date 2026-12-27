// Apariencia: temas guardados por versiones anteriores y colores de categorías antiguas.
import { readFileSync } from 'node:fs';
import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { CATEGORY_PALETTE, categoryColor } from '../src/core/habits/categories';
import { createDB, type AppDB } from '../src/data/db';
import { COLORS, getSettings, setSetting } from '../src/data/settingsRepo';

let db: AppDB;
afterEach(async () => {
  db?.close();
  if (db) await Dexie.delete(db.name);
});

describe('apariencia', () => {
  it('el tema «cálido» de antes pasa a automático; los nuevos se conservan', async () => {
    db = createDB('tema');
    await db.settings.put({ key: 'theme', value: 'calido' });
    expect((await getSettings(db)).theme).toBe('auto');
    await setSetting(db, 'theme', 'oscuro');
    expect((await getSettings(db)).theme).toBe('oscuro');
  });

  it('los colores antiguos se ven con un tono de la paleta nueva y los demás no cambian', () => {
    expect(CATEGORY_PALETTE).toContain(categoryColor('#7f9a6e'));
    expect(categoryColor('#123456')).toBe('#123456');
    for (const c of CATEGORY_PALETTE) expect(categoryColor(c)).toBe(c);
  });

  it('el color de la app se guarda; sin elegir o con un valor desconocido es verde', async () => {
    db = createDB('color');
    expect((await getSettings(db)).color).toBe('verde');
    await setSetting(db, 'color', 'violeta');
    expect((await getSettings(db)).color).toBe('violeta');
    await db.settings.put({ key: 'color', value: 'fucsia' });
    expect((await getSettings(db)).color).toBe('verde');
  });
});

describe('contraste de las paletas', () => {
  const css = readFileSync('src/ui/styles/tokens.css', 'utf8');
  const vars = (selector: string) => {
    const block = css.split('\n}').find((b) => b.trimEnd().includes(`\n${selector} {`))!;
    return Object.fromEntries([...block.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
  };
  const light = (hex: string) =>
    [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a: string, b: string) => {
    const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  };
  const PAIRS = [
    ['ink', 'bg'], ['ink', 'soft'], ['ink', 'sh3'], ['muted', 'bg'], ['muted', 'surface'], ['muted', 'soft'], ['muted', 'inset'],
    ['accent', 'bg'], ['accent', 'surface'], ['accent', 'soft'], ['on-accent', 'accent'], ['on-accent', 'sh4'],
  ];
  for (const color of COLORS)
    for (const [mode, selector] of [['claro', `[data-color='${color}']`], ['oscuro', `[data-theme='oscuro'][data-color='${color}']`]])
      it(`${color}, ${mode}: el texto se lee sobre todos sus fondos`, () => {
        const v = vars(selector);
        for (const [text, back] of PAIRS) expect(contrast(v[text], v[back]), `${text} sobre ${back}`).toBeGreaterThanOrEqual(4.5);
      });
});
