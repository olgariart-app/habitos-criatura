// Economía: créditos por cumplimiento, rachas, correcciones y grados.
import Dexie from 'dexie';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { validateBackup } from '../src/core/backup/format';
import { DAILY_LIMIT, DIFFICULTY, GRADES, WELCOME_CREDITS, type Difficulty } from '../src/core/game/config/economy';
import { bonusFor, gradeFor, levelFor, walletFrom, withBonus, withinDay, type PeriodBonus, type RewardEntry } from '../src/core/game/wallet';
import { addDays, localDay } from '../src/core/habits/dates';
import { creditsFor, validCompletions } from '../src/core/rewards/completions';
import type { Frequency, Habit } from '../src/core/types';
import { createBackup, importBackup, readAllData } from '../src/data/backupService';
import { createDB, type AppDB } from '../src/data/db';
import { getGameGroup, getGameValue, setGameValue } from '../src/data/game/gameRepo';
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
    expect(await credits()).toBe(7);
    expect(await sync()).toMatchObject({ credits: 0, xp: 0 });
    expect((await readWallet(db)).xp).toBe(20);
  });

  it('desmarcar retira la recompensa y volver a marcar devuelve exactamente la misma', async () => {
    const id = await habit({ kind: 'daily' });
    await setLog(id, TODAY, 1, db);
    await sync();
    for (let i = 0; i < 4; i++) {
      await setLog(id, TODAY, 0, db);
      expect(await sync()).toMatchObject({ credits: -7, xp: -20 });
      expect(await credits()).toBe(0);
      await setDifficulty(id, 'muy-dificil', db); // cambiar la dificultad no sirve para ganar más
      await setLog(id, TODAY, 1, db);
      await sync();
      expect(await credits()).toBe(7);
    }
  });

  it('si los créditos ya se gastaron, el saldo no baja de 0 y se compensa con lo siguiente', async () => {
    const id = await habit({ kind: 'daily' });
    await setLog(id, TODAY, 1, db);
    await sync();
    await setGameValue(db, 'spend:x', { itemId: 'x', credits: 57, at: '' });
    await setLog(id, TODAY, 0, db);
    await sync();
    expect(await readWallet(db)).toMatchObject({ credits: 0, owed: 7 });
    await setLog(id, TODAY, 1, db);
    await sync();
    expect(await readWallet(db)).toMatchObject({ credits: 0, owed: 0 });
  });

  it('cada dificultad da sus créditos; sin elegir, cuenta como media', async () => {
    for (const [d, v] of Object.entries(DIFFICULTY)) expect(creditsFor(d as keyof typeof DIFFICULTY, { kind: 'daily' }, 0)).toEqual({ base: v.credits, bonus: 0 });
    await setLog(await habit({ kind: 'daily' }), TODAY, 1, db);
    expect((await sync()).credits).toBe(DIFFICULTY.media.credits);
  });

  it('a medias no da nada; pausar, archivar, cambiar de frecuencia o borrar después no quita lo ganado', async () => {
    const id = await habit({ kind: 'daily' }, 30);
    await setLog(id, TODAY, 29, db);
    expect((await sync()).credits).toBe(0);
    await setLog(id, TODAY, 30, db);
    expect((await sync()).credits).toBe(7);
    await pauseHabit(id, db, TODAY);
    expect((await sync()).credits).toBe(0);
    await updateHabit(id, { ...(await db.habits.get(id))!, frequency: { kind: 'weekdays', days: [1] } }, db, 1, TODAY);
    await archiveHabit(id, db);
    expect((await sync()).credits).toBe(0);
    await deleteHabitForever(id, 'x', db);
    expect((await sync()).credits).toBe(0);
    expect(await credits()).toBe(7);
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
    expect([0, 6, 7, 20, 21, 59, 60, 400].map((n) => bonusFor(n))).toEqual([0, 0, 10, 10, 20, 20, 30, 30]);
    expect([bonusFor(3, 'semanas'), bonusFor(2, 'meses')]).toEqual([10, 10]);
    expect([withBonus(20, 5), withBonus(35, 10), withBonus(50, 20), withBonus(5, 5)]).toEqual([21, 39, 60, 5]);
  });

  it('diario: el séptimo día seguido suma un 10 %; romperla solo quita la bonificación futura', async () => {
    const id = await habit({ kind: 'daily' });
    for (let d = -9; d <= -3; d++) {
      const day = addDays(TODAY, d);
      await setLog(id, day, 1, db);
      await syncRewards(db, new Date(`${day}T12:00:00`));
    }
    expect(await credits()).toBe(7 * 6 + 8);
    const before = await credits();
    await setLog(id, TODAY, 1, db); // dos días sin hacerlo
    expect(await sync()).toMatchObject({ credits: 7 + 10, bonus: 0 }); // 10: extra de la semana ya terminada (100 %, 20 % de 50);
    expect(await credits()).toBe(before + 17);
  });

  it('semanal: la racha se cuenta en semanas cumplidas, no en días', async () => {
    const id = await habit({ kind: 'daysPerWeek', days: 2 });
    const add = async (d: string) => {
      await setLog(id, d, 1, db);
      return (await syncRewards(db, new Date(`${d}T12:00:00`))).credits;
    };
    const got = [];
    for (const d of ['2026-12-07', '2026-12-08', '2026-12-14', '2026-12-15', '2026-12-21', '2026-12-22']) got.push(await add(d));
    expect(got).toEqual([9, 9, 9 + 4, 9, 9 + 4, 10]); // +4: extra de la semana anterior; la tercera seguida se cumple con la última sesión
  });
});

describe('puesta en marcha y grados', () => {
  it('lo hecho antes de activar la economía da experiencia, pero no créditos', async () => {
    const id = await habit({ kind: 'daily' }, 1, TODAY);
    for (let d = -20; d <= 0; d++) await setLog(id, addDays(TODAY, d), 1, db);
    await sync();
    expect(await readWallet(db)).toMatchObject({ xp: 21 * 20, credits: WELCOME_CREDITS + 8 });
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
    expect((await sync()).credits).toBe(7);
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
    expect(await credits()).toBe(7);
  });
});

describe('sistema de la 0.9', () => {
  const daily = (n: number, d: Difficulty) =>
    Promise.all(Array.from({ length: n }, async () => {
      const id = await habit({ kind: 'daily' });
      await setDifficulty(id, d, db);
      return id;
    }));

  it('lo menos frecuente vale más cada vez', () => {
    const v = (f: Frequency) => creditsFor('media', f, 0).base;
    expect([v({ kind: 'daily' }), v({ kind: 'daysPerWeek', days: 5 }), v({ kind: 'weekdays', days: [1, 3] }), v({ kind: 'daysPerWeek', days: 1 }), v({ kind: 'everyNDays', n: 14 }), v({ kind: 'timesPerMonth', times: 1 })]).toEqual([7, 8, 9, 12, 15, 21]);
  });

  it('límite del día: entero hasta 30, la mitad después y nunca más de 45', async () => {
    expect([withinDay(12, 0), withinDay(12, 24), withinDay(12, 30), withinDay(18, 40), withinDay(5, 45)]).toEqual([12, 9, 6, 5, 0]);
    const ids = await daily(12, 'dificil');
    for (const id of ids) await setLog(id, TODAY, 1, db);
    expect(await sync()).toMatchObject({ credits: DAILY_LIMIT.max, limited: true });
    // Marcar y desmarcar en cualquier orden no permite pasarse
    for (const id of ids.slice(0, 4)) await setLog(id, TODAY, 0, db);
    await sync();
    for (const id of ids.slice(0, 4)) await setLog(id, TODAY, 1, db);
    await sync();
    expect(await credits()).toBeLessThanOrEqual(DAILY_LIMIT.max);
  });

  it('las recompensas del sistema anterior se conservan tal cual y no gastan límite', async () => {
    const [id, other] = await daily(2, 'media');
    await setLog(id, TODAY, 1, db);
    await setGameValue(db, `reward:${id}:${TODAY}:1`, { habitId: id, date: TODAY, credits: 144, xp: 20, bonus: 20, active: true, at: '' });
    expect(await sync()).toMatchObject({ credits: 0 });
    expect(await credits()).toBe(144);
    await setLog(other, TODAY, 1, db);
    expect((await sync()).credits).toBe(7);
    // Al terminar la semana, el extra solo se calcula sobre lo ganado con el sistema nuevo
    await syncRewards(db, new Date('2027-01-05T12:00:00'));
    const extra = [...(await getGameGroup<PeriodBonus>(db, 'bonus:')).values()];
    expect(extra.every((b) => b.from === 7)).toBe(true);
    expect(await credits()).toBeGreaterThanOrEqual(151);
  });

  it('extra semanal: uno por semana, no se repite y solo cambia si se corrige esa semana', async () => {
    const id = await habit({ kind: 'daily' });
    for (const d of ['14', '15', '16', '17', '18', '19']) await setLog(id, `2026-12-${d}`, 1, db);
    await syncRewards(db, new Date('2026-12-19T12:00:00'));
    expect(await credits()).toBe(42);
    const r = await syncRewards(db, new Date('2026-12-21T12:00:00'));
    expect(r).toMatchObject({ credits: 6, periods: [{ level: 'excelente', rate: 86 }] }); // 15 % de 42
    expect(await sync()).toMatchObject({ credits: 0, periods: [] });
    await db.settings.put({ key: 'weekStartsOn', value: 7 }); // cambiar el inicio de semana no la repite
    expect((await sync()).credits).toBe(0);
    await pauseHabit(id, db, TODAY);
    expect((await sync()).credits).toBe(0);
    await setLog(id, '2026-12-20', 1, db); // se olvidó de marcar el domingo
    expect((await sync()).credits).toBe(8 + (10 - 6));
    await setLog(id, '2026-12-20', 0, db);
    await sync();
    expect(await credits()).toBe(48);
  });

  it('la copia incluye los extras y los iconos de las categorías', async () => {
    const id = await habit({ kind: 'daily' });
    await db.categories.add({ id: 'c', name: 'Música', color: '#c77594', icon: 'nota', order: 0, createdAt: '' });
    for (const d of ['14', '15', '16', '17', '18', '19', '20']) await setLog(id, `2026-12-${d}`, 1, db);
    await sync();
    const before = await readWallet(db);
    const v = await validateBackup(JSON.stringify(await createBackup(db, 'x')));
    if (!v.ok) throw new Error(v.error);
    await Promise.all([db.game.clear(), db.categories.clear()]);
    await importBackup(db, v.backup, 'x');
    expect(await sync()).toMatchObject({ credits: 0, periods: [] });
    expect(await readWallet(db)).toEqual(before);
    expect((await db.categories.get('c'))?.icon).toBe('nota');
  });

  it('por debajo del primer nivel no se resta nada', () => {
    expect([levelFor(null), levelFor(39), levelFor(40)?.level, levelFor(79)?.level, levelFor(95)?.level]).toEqual([null, null, 'basica', 'buena', 'extraordinaria']);
  });
});
