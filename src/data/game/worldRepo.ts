// Mascotas, inventario, habitación, actividades y paseos en la base de datos.
//
// Claves de la tabla `game`: `pet:<id>`, `own:<producto>`, `room`, `selected`, `session`,
// `session-log:<id>`, `view`, `walk`, `walk-log:<id>`. Todo entra en la copia de seguridad.
import { useLiveQuery } from 'dexie-react-hooks';
import { itemOf, type WearSlot } from '../../core/game/catalog/items';
import { defaultLook, SPECIES, type Look, type SpeciesId } from '../../core/game/catalog/species';
import { WELLBEING } from '../../core/game/config/wellbeing';
import { adoptState, canAdopt, cleanName, exoticOf, type Pet } from '../../core/game/pets';
import { sanitizeRoom, type Room } from '../../core/game/room';
import { sessionInfo, type Session, type SessionRecord } from '../../core/game/sessions';
import { contentsOf, quantity, REFUSALS, shopState } from '../../core/game/shop';
import { finishWalk, manualWalk, type OngoingWalk, type Walk } from '../../core/game/walks';
import { gradeFor } from '../../core/game/wallet';
import { feed, rescue } from '../../core/game/wellbeing';
import { getDB, type AppDB } from '../db';
import { getGameGroup, getGameValue, setGameValue } from './gameRepo';
import { readWallet, SPEND } from './walletRepo';

const PET = 'pet:';
const OWN = 'own:';
const newId = () => crypto.randomUUID();

// --- Lectura ---------------------------------------------------------------------------

export type World = { pets: Pet[]; selected: string | null; owned: Map<string, number>; room: Room; session: Session | null; walk: OngoingWalk | null; /** Cámara habitual. */ view: 'seguir' | 'amplia' };

const known = new Set(SPECIES.map((s) => s.id));

export async function readWorld(db: AppDB): Promise<World> {
  const [pets, owned, room, selected, session, walk, view] = await Promise.all([
    getGameGroup<Pet>(db, PET),
    getGameGroup<number>(db, OWN),
    getGameValue<Room>(db, 'room'),
    getGameValue<string>(db, 'selected'),
    getGameValue<Session | null>(db, 'session'),
    getGameValue<OngoingWalk | null>(db, 'walk'),
    getGameValue<string>(db, 'view'),
  ]);
  const list = [...pets.values()].filter((p) => known.has(p.species)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return {
    pets: list,
    selected: list.find((p) => p.id === selected)?.id ?? list[0]?.id ?? null,
    owned,
    room: sanitizeRoom(room, owned),
    session: session ?? null,
    walk: walk ?? null,
    view: view === 'amplia' ? 'amplia' : 'seguir',
  };
}

export const useWorld = (): World | undefined => useLiveQuery(() => readWorld(getDB()), []);

/** Todo lo que escribe el juego pasa por una transacción sobre su única tabla. */
const write = <T>(db: AppDB, fn: () => Promise<T>) => db.transaction('rw', db.game, fn);

async function getPet(db: AppDB, id: string): Promise<Pet> {
  const p = await getGameValue<Pet>(db, PET + id);
  if (!p) throw new Error('Esta mascota ya no está.');
  return p;
}
const patchPet = (db: AppDB, id: string, change: (p: Pet) => Pet) => write(db, async () => setGameValue(db, PET + id, change(await getPet(db, id))));

// --- Mascotas ----------------------------------------------------------------------------

/** Adopta y, si es exótica, descuenta sus créditos: las dos cosas o ninguna. */
export function adoptPet(species: SpeciesId, name: string, look: Look = defaultLook(species), db = getDB(), now = new Date()): Promise<string> {
  return write(db, async () => {
    const [{ pets }, wallet] = await Promise.all([readWorld(db), readWallet(db)]);
    const grade = gradeFor(wallet.xp).current.grade;
    if (!canAdopt(pets.length, grade)) throw new Error('No quedan plazas libres en tu grado actual.');
    const state = adoptState(species, wallet.credits, grade);
    if (state !== 'disponible') throw new Error(REFUSALS[state]);
    const pet: Pet = {
      id: newId(),
      name: cleanName(name),
      species,
      look,
      worn: {},
      fed: { level: WELLBEING.initial, at: now.toISOString() },
      createdAt: now.toISOString(),
    };
    const exotic = exoticOf(species);
    if (exotic) await setGameValue(db, SPEND + newId(), { itemId: `mascota:${species}`, credits: exotic.price, at: now.toISOString() });
    await setGameValue(db, PET + pet.id, pet);
    await setGameValue(db, 'selected', pet.id);
    return pet.id;
  });
}

export const selectPet = (id: string, db = getDB()) => setGameValue(db, 'selected', id);
export const renamePet = (id: string, name: string, db = getDB()) => patchPet(db, id, (p) => ({ ...p, name: cleanName(name) }));
export const setLook = (id: string, look: Partial<Look>, db = getDB()) => patchPet(db, id, (p) => ({ ...p, look: { ...p.look, ...look } }));

/** Pone o quita un accesorio. Lo que se quita sigue en el inventario. */
export function wearItem(id: string, slot: WearSlot, itemId: string | null, db = getDB()): Promise<void> {
  return write(db, async () => {
    const { owned } = await readWorld(db);
    const item = itemId ? itemOf(itemId) : undefined;
    if (itemId && (item?.kind !== 'accesorio' || item.slot !== slot || quantity(owned, itemId) < 1)) throw new Error('No tienes ese accesorio.');
    const p = await getPet(db, id);
    const worn = { ...p.worn };
    if (itemId) worn[slot] = itemId;
    else delete worn[slot];
    await setGameValue(db, PET + id, { ...p, worn });
  });
}

/** Da de comer: gasta una unidad de comida y sube el bienestar, las dos cosas o ninguna. */
export function feedPet(id: string, foodId: string, db = getDB(), now = new Date()): Promise<void> {
  return write(db, async () => {
    const item = itemOf(foodId);
    if (item?.kind !== 'comida') throw new Error('Eso no es comida.');
    const { owned } = await readWorld(db);
    if (quantity(owned, foodId) < 1) throw new Error(`No te queda ${item.name.toLowerCase()}.`);
    const p = await getPet(db, id);
    await setGameValue(db, OWN + foodId, (owned.get(foodId) ?? 0) - 1);
    await setGameValue(db, PET + id, { ...p, fed: feed(p.fed, item, now) });
  });
}

/** Ración gratuita de recuperación. */
export const rescuePet = (id: string, db = getDB(), now = new Date()) => patchPet(db, id, (p) => ({ ...p, fed: rescue(p.fed, now) }));

// --- Tienda --------------------------------------------------------------------------------

/** Compra con créditos. Comprueba saldo, grado e inventario dentro de la misma transacción. */
export function buyItem(itemId: string, db = getDB(), now = new Date()): Promise<void> {
  return write(db, async () => {
    const item = itemOf(itemId);
    if (!item || item.bundled) throw new Error('Este producto no está a la venta.');
    const [{ owned }, wallet] = await Promise.all([readWorld(db), readWallet(db)]);
    const state = shopState(item, owned, wallet.credits, gradeFor(wallet.xp).current.grade);
    if (state !== 'disponible') throw new Error(REFUSALS[state]);
    await setGameValue(db, SPEND + newId(), { itemId, credits: item.price, at: now.toISOString() });
    for (const id of contentsOf(item, owned)) await setGameValue(db, OWN + id, (owned.get(id) ?? 0) + 1);
  });
}

// --- Habitación -------------------------------------------------------------------------------

export const saveView = (view: 'seguir' | 'amplia', db = getDB()) => setGameValue(db, 'view', view);
export const saveRoom = (room: Room, db = getDB()) => setGameValue(db, 'room', room);

// --- Actividades compartidas --------------------------------------------------------------------

export const startSession = (s: Omit<Session, 'startedAt'>, db = getDB(), now = new Date()) => setGameValue(db, 'session', { ...s, startedAt: now.toISOString() });

/** Termina la actividad en marcha y la guarda en el historial. */
export function endSession(completed: boolean, db = getDB(), now = new Date()): Promise<void> {
  return write(db, async () => {
    const s = await getGameValue<Session | null>(db, 'session');
    if (!s) return;
    const end = completed ? new Date(Date.parse(s.startedAt) + s.minutes * 60_000) : now;
    const record: SessionRecord = { ...s, endedAt: end.toISOString(), completed };
    await setGameValue(db, 'session', null);
    // Menos de un minuto se considera un toque sin querer.
    if (completed || end.getTime() - Date.parse(s.startedAt) >= 60_000) await setGameValue(db, `session-log:${newId()}`, record);
  });
}

export function useSessionLog(): (SessionRecord & { name: string })[] | undefined {
  return useLiveQuery(async () => {
    const all = [...(await getGameGroup<SessionRecord>(getDB(), 'session-log:')).values()];
    return all.sort((a, b) => b.startedAt.localeCompare(a.startedAt)).map((s) => ({ ...s, name: sessionInfo(s.kind).name }));
  }, []);
}

// --- Paseos ------------------------------------------------------------------------------------

export const startWalk = (petId: string, db = getDB(), now = new Date()) => setGameValue(db, 'walk', { petId, startedAt: now.toISOString() });

export async function endWalk(db = getDB(), now = new Date()): Promise<Walk | null> {
  const w = await getGameValue<OngoingWalk | null>(db, 'walk');
  if (!w) return null;
  const done = await finishWalk(newId(), w, now); // fuera de la transacción: la fuente de pasos puede tardar
  return write(db, async () => {
    if ((await getGameValue<OngoingWalk | null>(db, 'walk'))?.startedAt !== w.startedAt) return null;
    await setGameValue(db, 'walk', null);
    await setGameValue(db, `walk-log:${done.id}`, done);
    return done;
  });
}

export async function addManualWalk(petId: string, minutes: number, db = getDB(), now = new Date()): Promise<void> {
  const w = manualWalk(newId(), petId, minutes, now);
  await setGameValue(db, `walk-log:${w.id}`, w);
}
export const deleteWalk = (id: string, db = getDB()) => db.game.delete(`walk-log:${id}`);

export function useWalks(): Walk[] | undefined {
  return useLiveQuery(async () => {
    const all = [...(await getGameGroup<Walk>(getDB(), 'walk-log:')).values()];
    return all.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  }, []);
}
