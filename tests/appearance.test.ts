// Apariencia: temas guardados por versiones anteriores y colores de categorías antiguas.
import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { CATEGORY_PALETTE, categoryColor } from '../src/core/habits/categories';
import { createDB, type AppDB } from '../src/data/db';
import { getSettings, setSetting } from '../src/data/settingsRepo';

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
});
