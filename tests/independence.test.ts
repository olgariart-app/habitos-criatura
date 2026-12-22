// Independencia respecto a la app original (habitos-jardin). Las dos se publican en el mismo
// dominio (olgariart-app.github.io), así que comparten almacén del navegador: ningún nombre
// puede coincidir. Además, esta app sabe leer los hábitos de una copia de la original.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import Dexie from 'dexie';
import { afterEach, describe, expect, it } from 'vitest';
import { BACKUP_FORMAT, backupFileName, buildBackup, canonicalStringify, validateBackup } from '../src/core/backup/format';
import { originalTablesInSchema } from '../src/core/backup/original';
import { emptyData } from '../src/core/types';
import { createBackup, currentFingerprint, importBackup } from '../src/data/backupService';
import { AppDB, createDB, DB_NAME } from '../src/data/db';
import { getGameValue, setGameValue } from '../src/data/game/gameRepo';

/** Copia real hecha con el código de habitos-jardin 0.12.0 (datos de prueba). */
const ORIGINAL = readFileSync('tests/fixtures/copia-habitos-jardin-0.12.0.json', 'utf8');

const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : [p];
  });

/** La misma copia, con la estructura de una versión anterior de la app original. */
async function olderOriginal(schemaVersion: number): Promise<string> {
  const o = JSON.parse(ORIGINAL);
  const data = Object.fromEntries(originalTablesInSchema(schemaVersion).map((t) => [t, o.data[t]]));
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonicalStringify({ schemaVersion, data })));
  const checksum = `sha256:${[...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
  return JSON.stringify({ ...o, schemaVersion, data, checksum });
}

const opened: Dexie[] = [];
afterEach(async () => {
  for (const d of opened.splice(0)) {
    d.close();
    await Dexie.delete(d.name);
  }
});

describe('almacenamiento separado', () => {
  it('base de datos con otro nombre: usar esta app no toca la de la original', async () => {
    const other = new Dexie('habitos-jardin');
    other.version(5).stores({ habits: 'id', plots: 'id' });
    await other.table('habits').add({ id: 'h1', name: 'Leer' });
    const mine = new AppDB();
    opened.push(other, mine);
    expect(DB_NAME).toBe('habitos-criatura');
    expect(mine.name).toBe(DB_NAME);
    await mine.settings.put({ key: 'userName', value: 'Prueba' });
    expect(await mine.habits.count()).toBe(0);
    await mine.delete();
    expect(await other.table('habits').toArray()).toEqual([{ id: 'h1', name: 'Leer' }]);
  });

  it('no usa localStorage, sessionStorage ni cachés propias (no hay más nombres que puedan chocar)', () => {
    expect(files('src').filter((f) => /\b(localStorage|sessionStorage|caches\.)/.test(readFileSync(f, 'utf8')))).toEqual([]);
  });

  it('las copias tienen formato y nombre propios: la original las rechaza', async () => {
    expect(BACKUP_FORMAT).toBe('habitos-criatura-backup');
    expect(backupFileName(new Date(2026, 11, 22, 9, 5))).toMatch(/^habitos-criatura-copia-/);
    expect((await buildBackup(emptyData(), '0.1.0', '2026-12-22T10:00:00Z')).format).not.toBe(JSON.parse(ORIGINAL).format);
  });
});

describe('traer los hábitos desde una copia de la app original', () => {
  it('recupera hábitos, registros, categorías y ajustes, sin el jardín ni tocar el juego', async () => {
    const o = JSON.parse(ORIGINAL);
    expect(o.data.plots.length).toBeGreaterThan(0);
    const db = createDB('desde-original');
    opened.push(db);
    await setGameValue(db, 'prueba', 1);
    const v = await validateBackup(ORIGINAL);
    if (!v.ok) throw new Error(v.error);
    await importBackup(db, v.backup, '0.1.0');
    const mine = await createBackup(db, '0.1.0');
    for (const t of ['categories', 'habits', 'logs', 'settings'] as const) expect(mine.data[t]).toEqual(o.data[t]);
    expect(Object.keys(mine.data).sort()).toEqual(['categories', 'game', 'habits', 'logs', 'settings']);
    expect(await getGameValue(db, 'prueba')).toBe(1);
    expect(await currentFingerprint(db, v.summary.scope)).toBe(v.summary.fingerprint);
  });

  it.each([1, 2, 3, 4, 5])('admite también la estructura %i', async (version) => {
    expect(await validateBackup(await olderOriginal(version))).toMatchObject({ ok: true });
  });

  it('rechaza una copia de la original dañada, también si el daño está en el jardín', async () => {
    const o = JSON.parse(ORIGINAL);
    o.data.inventory[0].quantity = 999;
    expect(await validateBackup(JSON.stringify(o))).toMatchObject({ ok: false, error: expect.stringContaining('suma de control') });
  });
});
