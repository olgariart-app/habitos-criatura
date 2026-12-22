// Economía: créditos por cumplimiento, rachas, correcciones y grados.
import Dexie from 'dexie';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { validateBackup } from '../src/core/backup/format';
import { DIFFICULTY, GRADES, WELCOME_CREDITS } from '../src/core/game/config/economy';
import { bonusFor, gradeFor, walletFrom, withBonus, type RewardEntry } from '../src/core/game/wallet';
import { addDays, localDay } from '../src/core/habits/dates';
import { validCompletions } from '../src/core/rewards/completions';
import type { Frequency, Habit } from '../src/core/types';
import { createBackup, importBackup, readAllData } from '../src/data/backupService';
import { createDB, type AppDB } from '../src/data/db';
import { getGameValue, setGameValue } from '../src/data/game/gameRepo';
import { readWallet, setDifficulty } from '../src/data/game/walletRepo';
import { archiveHabit, createHabit, deleteHabitForever, pauseHabit, setLog, updateHabit } from '../src/data/habitsRepo';
import { syncRewards } from '../src/data/rewards/rewardsService';

// Miércoles 23 de diciembre de 2026, con la semana de lunes a domingo.
const TODAY = '2026-12-23';
const NOW = new Date(2026, 11, 23, 12);
let db: AppDB;
let n = 0;
beforeEach(async () => {
  db = createDB(`rewards-${++n}`);
  await db.open();
});
afterEach(async () => {
  db.close();
  await Dexie.delete(db.name);
});

const sync = (at = NOW) => syncRewards(db, at);
const credits = async () => (await readWallet(db)).credits - WELCOME_CREDITS;
/** Crea un hábito como si llevara tiempo en la app y con la economía activa desde `since`. */
async function habit(frequency: Frequency, amount = 1, since = '2026-10-01') {
  const id = await createHabit(
    { name: 'H', description: '', categoryId: null, frequency, target: { amount, unit: 'veces' }, startDate: '2026-10-01' },
    db,
  );
  await db.habits.update(id, { createdAt: new Date(2026, 9, 1).toISOString() });
  await setGameValue(db, 'economy', { since, welcome: WELCOME_CREDITS });
  return id;
}

describe('un crédito por cumplimiento, una sola vez', () => {
  it('sincronizar muchas veces, también a la vez, no duplica', async () => {
    const id = await habit({ kind: 'daily' });
    await setLog(id, TODAY, 1, db);
    await Promise.all([sync(), sync(), sync()]);
    expect(await credits()).toBe(20);
    expect(await sync()).toMatchObject({ credits: 0, xp: 0 });
    expect((await readWallet(db)).xp).toBe(20);
  });

  it('desmarcar retira la recompensa y volver a marcar devuelve exactamente la misma', async () => {
    const id = await habit({ kind: 'daily' });
    await setLog(id, TODAY, 1, db);
    await sync();
    for (let i = 0; i < 4; i++) {
      await setLog(id, TODAY, 0, db);
      expect(await sync()).toMatchObject({ credits: -20, xp: -20 });
      expect(await credits()).toBe(0);
      await setDifficulty(id, 'muy-dificil', db); // cambiar la dificultad no sirve para ganar más
      await setLog(id, TODAY, 1, db);
      await sync();
      expect(await credits()).toBe(20);
    }
  });

  it('si los créditos ya se gastaron, el saldo no baja de 0 y se compensa con lo siguiente', async () => {
    const id = await habit({ kind: 'daily' });
    await setLog(id, TODAY, 1, db);
    await sync();
    await setGameValue(db, 'spend:x', { itemId: 'x', credits: 70, at: '' });
    await setLog(id, TODAY, 0, db);
    await sync();
    expect(await readWallet(db)).toMatchObject({ credits: 0, owed: 20 });
    await setLog(id, TODAY, 1, db);
    await sync();
    expect(await readWallet(db)).toMatchObject({ credits: 0, owed: 0 });
  });

  it('cada dificultad da sus créditos; sin elegir, cuenta como media', async () => {
    for (const [d, v] of Object.entries(DIFFICULTY)) {
      const id = await habit({ kind: 'daily' });
      await setDifficulty(id, d as keyof typeof DIFFICULTY, db);
      await setLog(id, TODAY, 1, db);
      expect((await sync()).credits).toBe(v.credits);
    }
  });

  it('a medias no da nada; pausar, archivar, cambiar de frecuencia o borrar después no quita lo ganado', async () => {
    const id = await habit({ kind: 'daily' }, 30);
    await setLog(id, TODAY, 29, db);
    expect((await sync()).credits).toBe(0);
    await setLog(id, TODAY, 30, db);
    expect((await sync()).credits).toBe(20);
    await pauseHabit(id, db, TODAY);
    expect((await sync()).credits).toBe(0);
    await updateHabit(id, { ...(await db.habits.get(id))!, frequency: { kind: 'weekdays', days: [1] } }, db, 1, TODAY);
    await archiveHabit(id, db);
    expect((await sync()).credits).toBe(0);
    await deleteHabitForever(id, 'x', db);
    expect((await sync()).credits).toBe(0);
    expect(await credits()).toBe(20);
  });

  it('no modifica los hábitos ni sus registros', async () => {
    const id = await habit({ kind: 'daily' });
    await setLog(id, TODAY, 1, db);
    const before = await readAllData(db);
    await sync();
    const after = await readAllData(db);
    for (const t of ['habits', 'logs', 'categories', 'settings'] as const) expect(after[t]).toEqual(before[t]);
  });
});

describe('frecuencias', () => {
  const h = (frequency: Frequency, amount = 1): Habit => ({
    id: 'h',
    name: 'H',
    description: '',
    categoryId: null,
    frequency,
    target: { amount, unit: 'veces' },
    startDate: '2026-10-01',
    pastRules: [],
    pauses: [],
    order: 0,
    archivedAt: null,
    createdAt: '',
    updatedAt: '',
  });
  const logs = (...days: [string, number][]) => days.map(([date, amount]) => ({ id: `h:${date}`, habitId: 'h', date, amount, updatedAt: '' }));
  const days = (hb: Habit, ls: ReturnType<typeof logs>, granted: string[] = []) =>
    validCompletions(hb, ls, TODAY, 1, (k) => granted.includes(k)).map((c) => c.key);

  it('días concretos: solo cuentan los que tocaban', () => {
    expect(days(h({ kind: 'weekdays', days: [1] }), logs(['2026-12-21', 1], ['2026-12-22', 1]))).toEqual(['h:2026-12-21:1']);
  });

  it('días por semana: hasta el objetivo de la semana, conservando las ya recompensadas', () => {
    const weekly = h({ kind: 'daysPerWeek', days: 2 });
    const ls = logs(['2026-12-14', 1], ['2026-12-15', 1], ['2026-12-16', 1], ['2026-12-21', 1]);
    expect(days(weekly, ls)).toEqual(['h:2026-12-14:1', 'h:2026-12-15:1', 'h:2026-12-21:1']);
    expect(days(weekly, ls, ['h:2026-12-16:1'])).toEqual(['h:2026-12-16:1', 'h:2026-12-14:1', 'h:2026-12-21:1']);
  });

  it('veces al mes: cada vez cuenta, también varias el mismo día', () => {
    expect(days(h({ kind: 'timesPerMonth', times: 3 }), logs(['2026-12-01', 2], ['2026-12-05', 2]))).toEqual([
      'h:2026-12-01:1',
      'h:2026-12-01:2',
      'h:2026-12-05:1',
    ]);
  });

  it('cada X días: una vez por bloque', () => {
    expect(days(h({ kind: 'everyNDays', n: 14 }), logs(['2026-12-10', 1], ['2026-12-11', 1]))).toEqual(['h:2026-12-10:1']);
  });

  it('un registro con fecha futura no da nada todavía', () => {
    expect(days(h({ kind: 'daily' }), logs(['2026-12-24', 1]))).toEqual([]);
  });
});

describe('rachas', () => {
  it('solo el tramo más alto, y redondeado', () => {
    expect([0, 2, 3, 6, 7, 13, 14, 29, 30, 400].map(bonusFor)).toEqual([0, 0, 5, 5, 10, 10, 15, 15, 20, 20]);
    expect([withBonus(20, 5), withBonus(35, 10), withBonus(50, 20), withBonus(5, 5)]).toEqual([21, 39, 60, 5]);
  });

  it('diario: el tercer día seguido ya suma un 5 %; romperla solo quita la bonificación futura', async () => {
    const id = await habit({ kind: 'daily' });
    for (let d = -9; d <= -3; d++) {
      const day = addDays(TODAY, d);
      await setLog(id, day, 1, db);
      await syncRewards(db, new Date(`${day}T12:00:00`));
    }
    expect(await credits()).toBe(20 + 20 + 21 * 4 + 22);
    const before = await credits();
    await setLog(id, TODAY, 1, db); // dos días sin hacerlo
    expect(await sync()).toMatchObject({ credits: 20, bonus: 0 });
    expect(await credits()).toBe(before + 20);
  });

  it('semanal: la racha se cuenta en semanas cumplidas, no en días', async () => {
    const id = await habit({ kind: 'daysPerWeek', days: 2 });
    const add = async (d: string) => {
      await setLog(id, d, 1, db);
      return (await syncRewards(db, new Date(`${d}T12:00:00`))).credits;
    };
    const got = [];
    for (const d of ['2026-12-07', '2026-12-08', '2026-12-14', '2026-12-15', '2026-12-21', '2026-12-22']) got.push(await add(d));
    expect(got).toEqual([20, 20, 20, 20, 20, 21]); // la tercera semana se cumple con la última sesión
  });
});

describe('puesta en marcha y grados', () => {
  it('lo hecho antes de activar la economía da experiencia, pero no créditos', async () => {
    const id = await habit({ kind: 'daily' }, 1, TODAY);
    for (let d = -20; d <= 0; d++) await setLog(id, addDays(TODAY, d), 1, db);
    await sync();
    expect(await readWallet(db)).toMatchObject({ xp: 21 * 20, credits: WELCOME_CREDITS + 23 });
  });

  it('la primera vez anota la fecha y los créditos de bienvenida, una sola vez', async () => {
    expect((await sync()).first).toBe(true);
    expect((await sync()).first).toBe(false);
    expect(await getGameValue(db, 'economy')).toEqual({ since: localDay(NOW), welcome: WELCOME_CREDITS });
  });

  it('un hábito nuevo con fecha de inicio pasada no da créditos por los días anteriores a crearlo', async () => {
    const id = await habit({ kind: 'daily' });
    await db.habits.update(id, { createdAt: NOW.toISOString() });
    for (let d = -5; d <= 0; d++) await setLog(id, addDays(TODAY, d), 1, db);
    expect((await sync()).credits).toBe(21);
  });

  it('grados según la experiencia', () => {
    for (const g of GRADES) expect(gradeFor(g.xp).current.grade).toBe(g.grade);
    expect(gradeFor(299)).toMatchObject({ current: { grade: 1 }, missing: 1 });
    expect(gradeFor(1e6)).toMatchObject({ next: null, ratio: 1 });
    expect(walletFrom(0, [{ credits: 5, xp: 5, active: false } as RewardEntry], [])).toMatchObject({ credits: 0, xp: 0 });
  });

  it('las recompensas viajan en la copia y al recuperarla no se vuelven a conceder', async () => {
    const id = await habit({ kind: 'daily' });
    await setLog(id, TODAY, 1, db);
    await sync();
    const v = await validateBackup(JSON.stringify(await createBackup(db, 'x')));
    if (!v.ok) throw new Error(v.error);
    await db.game.clear();
    await importBackup(db, v.backup, 'x');
    expect(await sync()).toMatchObject({ credits: 0, xp: 0, first: false });
    expect(await credits()).toBe(20);
  });
});
