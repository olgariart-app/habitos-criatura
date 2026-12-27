// Mascotas, bienestar, inventario, compras, habitación, actividades y paseos.
import { beforeEach, describe, expect, it } from 'vitest';
import { itemOf, ITEMS, STARTER, type FoodItem, type FoodTier } from '../src/core/game/catalog/items';
import { varietyOf } from '../src/core/game/catalog/species';
import { GRADES } from '../src/core/game/config/economy';
import { WELLBEING } from '../src/core/game/config/wellbeing';
import { clampToRoom, DEFAULT_ROOM, findFreeSpot, placementError, roomGrid, sanitizeRoom, unplaced, type Placed } from '../src/core/game/room';
import { findPath, isWalkable } from '../src/core/game/navigation';
import { breathAt, remainingMs } from '../src/core/game/sessions';
import { catalogFor, quantity, shopState } from '../src/core/game/shop';
import { finishWalk, walkMinutes } from '../src/core/game/walks';
import { canRescue, feed, isTreated, moodOf, pause, rescue, wellbeingAt } from '../src/core/game/wellbeing';
import type { RewardEntry } from '../src/core/game/wallet';
import { getGameGroup, setGameValue } from '../src/data/game/gameRepo';
import { readWallet, REWARD } from '../src/data/game/walletRepo';
import { addManualWalk, adoptPet, buyItem, endSession, endWalk, feedPet, readWorld, renamePet, rescuePet, saveRoom, selectPet, setInRoom, startSession, startWalk, wearItem } from '../src/data/game/worldRepo';
import { validateBackup } from '../src/core/backup/format';
import { createBackup, importBackup } from '../src/data/backupService';
import { createDB, type AppDB } from '../src/data/db';

const T0 = new Date('2026-12-01T10:00:00Z');
const later = (h: number) => new Date(T0.getTime() + h * 3_600_000);
const HOURS_AWAY = 24 * 90;

let db: AppDB;
let n = 0;
beforeEach(() => {
  db = createDB(`mundo-${n++}`);
});
/** Da créditos y experiencia como lo hacen los hábitos. */
const earn = (credits: number, xp = 0) => setGameValue(db, `${REWARD}prueba-${n++}`, { habitId: 'h', date: '2026-12-01', credits, xp, bonus: 0, active: true, at: T0.toISOString() } satisfies RewardEntry);

describe('bienestar', () => {
  const fed = { level: 100, at: T0.toISOString() };
  it('baja despacio y nunca pasa del mínimo', () => {
    expect(wellbeingAt(fed, T0)).toBe(100);
    expect(wellbeingAt(fed, later(12))).toBeLessThan(100);
    expect(moodOf(wellbeingAt(fed, later(12)))).toBe('activo');
    expect(moodOf(wellbeingAt(fed, later(36)))).toBe('hambriento');
    expect(moodOf(wellbeingAt(fed, later(48)))).toBe('apatico');
    expect(wellbeingAt(fed, later(HOURS_AWAY))).toBe(WELLBEING.min);
  });
  it('se recupera comiendo y no pasa del máximo', () => {
    const f = feed(fed, { points: 40, tier: 'basica' }, later(HOURS_AWAY));
    expect(wellbeingAt(f, later(HOURS_AWAY))).toBe(WELLBEING.min + 40);
    expect(wellbeingAt(feed(fed, { points: 80, tier: 'basica' }, T0), T0)).toBe(100);
  });
  it('la premium sacia un día, y la golosina alegra sin contar como comida', () => {
    const [basic, premium] = (['basica', 'premium'] as const).map((tier) => feed(fed, { points: 0, tier }, T0));
    const lost = (f: typeof fed, h: number) => 100 - wellbeingAt(f, later(h));
    expect(lost(premium, 24)).toBeCloseTo(lost(basic, 24) / 2);
    expect(lost(premium, 30)).toBeCloseTo(lost(basic, 18));
    // Salir de la sala y volver no alarga ni pierde lo que queda.
    expect(wellbeingAt(pause(pause(premium, true, later(6)), false, later(6)), later(24))).toBeCloseTo(wellbeingAt(premium, later(24)));
    const treat = feed(fed, { points: 10, tier: 'golosina' }, T0);
    expect([isTreated(treat, later(1)), isTreated(treat, later(5)), isTreated(premium, later(1))]).toEqual([true, false, false]);
  });
  it('los precios de la comida guardan su orden y la básica es la que más rinde', () => {
    const of = (t: FoodTier) => ITEMS.filter((i): i is FoodItem => i.kind === 'comida' && i.tier === t);
    const [b, p, g] = (['basica', 'premium', 'golosina'] as const).map(of);
    for (const list of [b, p, g]) expect(list.length).toBeGreaterThanOrEqual(3);
    expect(Math.max(...b.map((f) => f.price))).toBeLessThan(Math.min(...g.map((f) => f.price)));
    expect(Math.max(...g.map((f) => f.price))).toBeLessThan(Math.min(...p.map((f) => f.price)));
    const extra = WELLBEING.satedHours * WELLBEING.lossPerHour * (1 - WELLBEING.satedFactor);
    const worst = Math.min(...b.map((f) => f.points / f.price));
    for (const f of p) expect((f.points + extra) / f.price).toBeLessThan(worst);
    for (const f of g) expect(f.points).toBeLessThan(Math.min(...b.map((x) => x.points)) / 2);
  });
  it('la ración gratuita siempre la reactiva, y solo se ofrece si hace falta', () => {
    expect(canRescue(fed, T0)).toBe(false);
    expect(canRescue(fed, later(HOURS_AWAY))).toBe(true);
    expect(moodOf(wellbeingAt(rescue(fed, later(HOURS_AWAY)), later(HOURS_AWAY)))).toBe('activo');
  });
  it('un reloj atrasado no la deja peor', () => {
    expect(wellbeingAt(fed, later(-5))).toBe(100);
  });
});

describe('animales', () => {
  const names = async () => { const w = await readWorld(db); return { all: w.pets.map((p) => p.name), room: w.inRoom.map((p) => p.name) }; };
  /** Colección de cinco, con créditos de sobra. */
  const five = async () => {
    await earn(3000);
    const ids: string[] = [];
    for (const [i, v] of (['perro-corgi', 'gato-siames', 'conejo-leon', 'gato-negro', 'perro-husky'] as const).entries()) ids.push((await adoptPet(v, `N${i}`, db, later(i))).id);
    return ids;
  };

  it('se puede tener cualquier cantidad; en la sala, tres como mucho', async () => {
    await five();
    expect(await names()).toEqual({ all: ['N0', 'N1', 'N2', 'N3', 'N4'], room: ['N0', 'N1', 'N2'] });
  });
  it('con la sala llena hay que retirar a uno antes de meter a otro', async () => {
    const ids = await five();
    await expect(setInRoom(ids[3], true, db)).rejects.toThrow(/Retira a uno/);
    expect((await names()).room).toEqual(['N0', 'N1', 'N2']);
    await setInRoom(ids[1], false, db);
    await setInRoom(ids[3], true, db);
    expect((await names()).room).toEqual(['N0', 'N2', 'N3']);
    await setInRoom(ids[3], true, db); // repetir no lo duplica
    expect((await names()).room).toEqual(['N0', 'N2', 'N3']);
  });
  it('siempre queda alguien en la sala, y se cuida a uno de los que están', async () => {
    const ids = await five();
    await selectPet(ids[2], db);
    await setInRoom(ids[2], false, db);
    expect((await readWorld(db)).selected).toBe(ids[0]);
    await setInRoom(ids[1], false, db);
    await expect(setInRoom(ids[0], false, db)).rejects.toThrow(/al menos/);
    expect((await names()).room).toEqual(['N0']);
  });
  it('aunque se guarden más de tres, a la sala solo llegan tres', async () => {
    const ids = await five();
    await setGameValue(db, 'in-room', ids);
    expect((await readWorld(db)).inRoom).toHaveLength(3);
    await setGameValue(db, 'in-room', ['no-existe']);
    expect((await readWorld(db)).inRoom).toHaveLength(3);
  });
  it('fuera de la sala conserva accesorios, bienestar y nombre, y también en la copia', async () => {
    const [id] = await five();
    await buyItem('gorra', db);
    await wearItem(id, 'cabeza', 'gorra', db);
    await setInRoom(id, false, db, later(10));
    const out = (await readWorld(db)).pets[0];
    const level = wellbeingAt(out.fed, later(10));
    expect(out).toMatchObject({ id, name: 'N0', variety: 'perro-corgi', worn: { cabeza: 'gorra' } });
    expect(wellbeingAt(out.fed, later(HOURS_AWAY))).toBe(level);
    const v = await validateBackup(JSON.stringify(await createBackup(db, '0.15.0')));
    if (!v.ok) throw new Error('copia no válida');
    const other = createDB(`mundo-${n++}`);
    await importBackup(other, v.backup, '0.15.0');
    const a = await readWorld(db), b = await readWorld(other);
    expect([b.pets, b.inRoom]).toEqual([a.pets, a.inRoom]);
    // Al volver, el bienestar sigue desde donde estaba
    await setInRoom(id, true, db, later(HOURS_AWAY));
    const back = (await readWorld(db)).pets[0];
    expect(wellbeingAt(back.fed, later(HOURS_AWAY))).toBe(level);
    expect(wellbeingAt(back.fed, later(HOURS_AWAY + 5))).toBeLessThan(level);
  });
  it('el primero es un regalo; los demás se pagan una vez y piden su grado', async () => {
    await expect(adoptPet('zorro-rojo', 'Luna', db)).rejects.toThrow(/grado/);
    const start = (await readWallet(db)).credits;
    await adoptPet('gato-siames', ' Luna  mía ', db, T0);
    expect((await readWallet(db)).credits).toBe(start);
    expect((await names()).all).toEqual(['Luna mía']);
    await expect(adoptPet('gato-negro', 'Sol', db)).rejects.toThrow(/créditos/);
    await earn(450, GRADES[1].xp);
    const before = (await readWallet(db)).credits;
    await adoptPet('zorro-rojo', 'Sol', db, later(1));
    expect((await readWallet(db)).credits).toBe(before - varietyOf('zorro-rojo').price);
    await expect(adoptPet('zorro-rojo', '   ', db)).rejects.toThrow();
    expect((await names()).all).toEqual(['Luna mía', 'Sol']);
  });
  it('tras meses sin abrir la app sigue ahí, con todo lo suyo', async () => {
    const { id } = await adoptPet('perro-golden', 'Nube', db, T0);
    const w = await readWorld(db);
    expect(w.pets).toHaveLength(1);
    expect(moodOf(wellbeingAt(w.pets[0].fed, later(HOURS_AWAY)))).toBe('apatico');
    await rescuePet(id, db, later(HOURS_AWAY));
    expect(moodOf(wellbeingAt((await readWorld(db)).pets[0].fed, later(HOURS_AWAY)))).toBe('activo');
    await renamePet(id, 'Bruma', db);
    await expect(renamePet(id, '   ', db)).rejects.toThrow();
    expect((await names()).all).toEqual(['Bruma']);
  });
  it('las fichas de versiones anteriores pasan a una variedad; el dragón ya no aparece', async () => {
    const old = (id: string, species: string, h: number) => setGameValue(db, `pet:${id}`, { id, name: id, species, look: { color: '#fff' }, worn: { cuello: 'collar' }, fed: { level: 60, at: T0.toISOString() }, createdAt: later(h).toISOString() });
    await old('a', 'gato', 0);
    await old('b', 'tiko', 1);
    await old('c', 'boro', 2);
    const { pets } = await readWorld(db);
    expect(pets.map((p) => [p.id, p.species, p.variety, p.worn.cuello])).toEqual([['a', 'gato', 'gato-atigrado', 'collar'], ['c', 'oso', 'oso-marron', 'collar']]);
  });
  it('dar de comer gasta una unidad, y sin comida no cambia nada', async () => {
    const { id } = await adoptPet('perro-golden', 'Nube', db, T0);
    for (let i = 0; i < STARTER.racion; i++) await feedPet(id, 'racion', db, later(20));
    const before = await readWorld(db);
    expect(quantity(before.owned, 'racion')).toBe(0);
    await expect(feedPet(id, 'racion', db, later(20))).rejects.toThrow();
    expect((await readWorld(db)).pets).toEqual(before.pets);
  });
});

describe('tienda e inventario', () => {
  it('los precios y los grados del catálogo son coherentes', () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
    for (const i of ITEMS) {
      expect(i.price).toBeGreaterThan(0);
      if (i.kind === 'conjunto') for (const id of i.includes) expect(itemOf(id), id).toBeTruthy();
    }
    // Todo lo que solo llega dentro de un conjunto está en alguno.
    const inside = new Set(ITEMS.flatMap((i) => (i.kind === 'conjunto' ? i.includes : [])));
    expect(ITEMS.filter((i) => i.bundled && !inside.has(i.id)).map((i) => i.id)).toEqual([]);
    expect(catalogFor('ambientes').some((i) => i.bundled)).toBe(false);
  });
  it('comprar descuenta una vez y lo comprado queda en el inventario', async () => {
    await earn(100);
    await buyItem('gorra', db, T0);
    expect((await readWallet(db)).credits).toBe(100 - itemOf('gorra')!.price);
    expect(quantity((await readWorld(db)).owned, 'gorra')).toBe(1);
    await expect(buyItem('gorra', db)).rejects.toThrow(/Ya lo tienes/);
    expect((await readWallet(db)).credits).toBe(100 - itemOf('gorra')!.price);
  });
  it('dos toques seguidos no gastan más de lo que hay', async () => {
    await earn(itemOf('gorra')!.price);
    const r = await Promise.allSettled([buyItem('gorra', db), buyItem('collar', db)]);
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    expect((await readWallet(db)).credits).toBe(0);
  });
  it('los grados desbloquean pero no regalan', async () => {
    await earn(1000);
    const boina = itemOf('boina')!;
    await expect(buyItem('boina', db)).rejects.toThrow(/grado/);
    await earn(0, GRADES[1].xp);
    const { owned } = await readWorld(db);
    expect(quantity(owned, 'boina')).toBe(0);
    expect(shopState(boina, owned, 1000, 2)).toBe('disponible');
  });
  it('un ambiente entrega todas sus piezas', async () => {
    await earn(1000, GRADES[2].xp);
    await buyItem('ambiente-costa', db);
    const { owned } = await readWorld(db);
    const b = itemOf('ambiente-costa')!;
    if (b.kind === 'conjunto') for (const id of b.includes) expect(quantity(owned, id), id).toBe(1);
    await expect(buyItem('ambiente-costa', db)).rejects.toThrow(/Ya lo tienes/);
  });
  it('solo se ponen accesorios que se tienen y al quitarlos siguen guardados', async () => {
    const { id } = await adoptPet('conejo-enano', 'Luna', db);
    await expect(wearItem(id, 'cabeza', 'gorra', db)).rejects.toThrow();
    await earn(100);
    await buyItem('gorra', db);
    await wearItem(id, 'cabeza', 'gorra', db);
    expect((await readWorld(db)).pets[0].worn).toEqual({ cabeza: 'gorra' });
    await wearItem(id, 'cabeza', null, db);
    const w = await readWorld(db);
    expect(w.pets[0].worn).toEqual({});
    expect(quantity(w.owned, 'gorra')).toBe(1);
  });
});

describe('habitación', () => {
  const at = (itemId: string, x: number, z: number, rot: 0 | 1 | 2 | 3 = 0): Placed => ({ uid: `${itemId}-${x}`, itemId, x, z, rot });
  it('la inicial es válida', () => {
    for (const p of DEFAULT_ROOM.items) expect(placementError(DEFAULT_ROOM.items, p), p.itemId).toBeNull();
  });
  it('no deja salirse ni solapar, pero sí poner cosas sobre una alfombra', () => {
    const items = [at('mesa', 0, 0), at('alfombra', 0, 0)];
    expect(placementError(items, at('sofa', 0.4, 0.3))).toBe('ocupado');
    expect(placementError(items, at('sofa', 2.9, 0))).toBe('fuera');
    expect(placementError([items[1]], items[0])).toBeNull();
    expect(clampToRoom(itemOf('sofa') as never, 9, 9, 0).x).toBeLessThan(2.1);
  });
  it('los muebles son obstáculos: el camino los rodea', () => {
    const grid = roomGrid([at('sofa', 0, 0)]);
    expect(isWalkable(grid, { x: 0, z: 0 })).toBe(false);
    const path = findPath(grid, { x: 0, z: 1.6 }, { x: 0, z: -1.8 });
    expect(path.length).toBeGreaterThan(1);
    expect(path.every((p) => isWalkable(grid, p))).toBe(true);
  });
  it('encuentra sitio libre y cuenta lo que queda sin colocar', () => {
    const p = findFreeSpot(DEFAULT_ROOM.items, 'mesa', 'x')!;
    expect(placementError(DEFAULT_ROOM.items, p)).toBeNull();
    expect(unplaced(new Map(), DEFAULT_ROOM.items, 'pelota')).toBe(0);
    expect(unplaced(new Map([['pelota', 1]]), DEFAULT_ROOM.items, 'pelota')).toBe(1);
  });
  it('lo guardado se corrige sin borrar nada del inventario', async () => {
    await saveRoom({ style: { ...DEFAULT_ROOM.style, pared: 'pared-noche' }, items: [...DEFAULT_ROOM.items, at('sofa', 0, 0), at('no-existe', 1, 1)] }, db);
    const { room } = await readWorld(db);
    expect(room.style.pared).toBe('pared-arena');
    expect(room.items).toEqual(DEFAULT_ROOM.items);
    expect(sanitizeRoom(undefined, new Map())).toEqual(DEFAULT_ROOM);
  });
});

describe('actividades y paseos', () => {
  it('la respiración sube, se mantiene y baja', () => {
    expect(breathAt(0).air).toBe(0);
    expect(breathAt(5).air).toBe(1);
    expect(breathAt(11.9).air).toBeLessThan(0.05);
  });
  it('una actividad sigue contando con la app cerrada y queda en el historial', async () => {
    await startSession({ kind: 'concentracion', petId: 'a', minutes: 25 }, db, T0);
    const s = (await readWorld(db)).session!;
    expect(remainingMs(s, later(5 / 60))).toBe(20 * 60_000);
    expect(remainingMs(s, later(3))).toBe(0);
    await endSession(true, db, later(3));
    const [r] = [...(await getGameGroup<{ endedAt: string }>(db, 'session-log:')).values()];
    expect(r.endedAt).toBe(later(25 / 60).toISOString());
    expect((await readWorld(db)).session).toBeNull();
  });
  it('un paseo sin fuente de pasos no se inventa los pasos', async () => {
    await startWalk('a', db, T0);
    const w = (await endWalk(db, later(0.5)))!;
    expect(walkMinutes(w)).toBe(30);
    expect(w.steps).toBeNull();
    expect(await endWalk(db, later(1))).toBeNull();
    await expect(addManualWalk('a', 0, db)).rejects.toThrow();
  });
  it('una fuente futura se puede enchufar sin tocar la lógica', async () => {
    const w = await finishWalk('x', { petId: 'a', startedAt: T0.toISOString() }, later(1), { id: 'prueba', name: 'Prueba', stepsBetween: async () => 4200 });
    expect(w.steps).toBe(4200);
  });
});

describe('copia de seguridad', () => {
  it('guarda y restaura mascotas, inventario, habitación, actividades y paseos', async () => {
    const { id } = await adoptPet('gato-negro', 'Rayo', db, T0);
    await earn(500);
    await buyItem('gorra', db, T0);
    await wearItem(id, 'cabeza', 'gorra', db);
    await saveRoom({ ...DEFAULT_ROOM, style: { ...DEFAULT_ROOM.style, pared: 'pared-menta' } }, db);
    await startSession({ kind: 'descanso', petId: id, minutes: 5 }, db, T0);
    await endSession(true, db, later(1));
    await addManualWalk(id, 30, db, later(2));
    const before = await db.game.toArray();
    const checked = await validateBackup(JSON.stringify(await createBackup(db, 'x')));
    if (!checked.ok) throw new Error('copia no válida');
    const other = createDB(`mundo-${n++}`);
    await importBackup(other, checked.backup, 'x');
    expect(await other.game.toArray()).toEqual(before);
    expect((await readWorld(other)).pets[0].worn).toEqual({ cabeza: 'gorra' });
    expect((await readWallet(other)).credits).toBe((await readWallet(db)).credits);
  });
});
