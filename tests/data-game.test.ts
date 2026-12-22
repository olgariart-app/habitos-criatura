// Datos del juego: tabla propia, guardado automático y copias de seguridad.
import Dexie from 'dexie';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { validateBackup } from '../src/core/backup/format';
import { createBackup, currentFingerprint, importBackup, importFaults, readAllData, restoreSnapshot, takeSnapshot } from '../src/data/backupService';
import { createDB, type AppDB } from '../src/data/db';
import { createAutosaver } from '../src/data/game/autosave';
import { getGameValue, setGameValue } from '../src/data/game/gameRepo';
import { loadTestData } from '../src/data/testData';

let db: AppDB;
let n = 0;
beforeEach(async () => {
  db = createDB(`game-${++n}`);
  await db.open();
});
afterEach(async () => {
  importFaults.failAfterTable = null;
  db.close();
  await Dexie.delete(db.name);
});

describe('guardado del juego', () => {
  it('lo guardado se recupera al volver a abrir y no toca los hábitos', async () => {
    await loadTestData(db, 3);
    const before = await readAllData(db);
    await setGameValue(db, 'prueba', { a: 1 });
    db.close();
    await db.open();
    expect(await getGameValue(db, 'prueba')).toEqual({ a: 1 });
    expect(await getGameValue(db, 'otra')).toBeUndefined();
    expect({ ...(await readAllData(db)), game: [] }).toEqual({ ...before, game: [] });
  });

  it('guardado automático: agrupa cambios seguidos y guarda lo pendiente al salir', async () => {
    vi.useFakeTimers();
    const saved: number[] = [];
    const s = createAutosaver<number>(async (v) => void saved.push(v), 500);
    s.schedule(1);
    s.schedule(2);
    s.schedule(3);
    expect(saved).toEqual([]);
    await vi.advanceTimersByTimeAsync(600);
    expect(saved).toEqual([3]);
    s.schedule(4);
    await s.flush();
    expect(saved).toEqual([3, 4]);
    vi.useRealTimers();
  });
});

describe('copias de seguridad con hábitos y juego', () => {
  it('una copia incluye hábitos y juego, y vuelve completa', async () => {
    await loadTestData(db, 5);
    await setGameValue(db, 'prueba', 7);
    const fp = await currentFingerprint(db);
    const v = await validateBackup(JSON.stringify(await createBackup(db, '0.1.0')));
    if (!v.ok) throw new Error(v.error);
    await db.game.clear();
    await db.habits.clear();
    await importBackup(db, v.backup, '0.1.0');
    expect(await currentFingerprint(db)).toBe(fp);
    expect(await getGameValue(db, 'prueba')).toBe(7);
  });

  it('la huella de quien no usa el juego es solo la de sus hábitos', async () => {
    await loadTestData(db, 4);
    expect(await currentFingerprint(db)).toBe(await currentFingerprint(db, ['categories', 'habits', 'logs', 'settings']));
  });

  it('si importar o restaurar falla a mitad, no queda nada modificado', async () => {
    await loadTestData(db, 4);
    const snap = await takeSnapshot(db, 'diaria', '0.1.0');
    const v = await validateBackup(JSON.stringify(await createBackup(db, '0.1.0')));
    if (!v.ok) throw new Error(v.error);
    await loadTestData(db, 9);
    await setGameValue(db, 'prueba', 1);
    const before = await readAllData(db);
    importFaults.failAfterTable = 'logs';
    await expect(importBackup(db, v.backup, '0.1.0')).rejects.toThrow();
    expect(await readAllData(db)).toEqual(before);
    await expect(restoreSnapshot(db, snap.id!, '0.1.0')).rejects.toThrow();
    expect(await readAllData(db)).toEqual(before);
  });
});
