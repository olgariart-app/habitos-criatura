// Ficha guardada de un animal y reglas de la colección: cuáles están en la sala, qué cuesta conseguir otro.
// No menciona ningún modelo 3D: solo la especie y la variedad.
import { ROOM_LIMIT, type Grade } from './config/economy';
import type { WearSlot } from './catalog/items';
import { isVariety, varietyOf, type SpeciesId, type VarietyDef, type VarietyId } from './catalog/species';
import { pause, type Fed } from './wellbeing';

export type Pet = {
  id: string;
  name: string;
  species: SpeciesId;
  variety: VarietyId;
  worn: Partial<Record<WearSlot, string>>;
  fed: Fed;
  createdAt: string;
};

export const MAX_NAME = 16;
export function cleanName(name: string): string {
  const n = name.trim().replace(/\s+/g, ' ').slice(0, MAX_NAME);
  if (!n) throw new Error('Escribe un nombre.');
  return n;
}

/** Fichas de versiones anteriores: solo tenían especie y color. Las especies que ya no existen se descartan. */
const BEFORE: Record<string, VarietyId> = { gato: 'gato-atigrado', perro: 'perro-golden', conejo: 'conejo-belier', zuri: 'zorro-rojo', boro: 'oso-marron' };
export function readPet(raw: Omit<Pet, 'variety' | 'species'> & { species?: string; variety?: string }): Pet | null {
  const variety = isVariety(raw.variety) ? raw.variety : BEFORE[raw.species ?? ''];
  if (!variety) return null;
  const { id, name, worn, fed, createdAt } = raw;
  return { id, name, species: varietyOf(variety).species, variety, worn, fed, createdAt };
}

// --- Conseguir otro ------------------------------------------------------------------

/** El primero es un regalo, entre las especies del primer grado. */
export const priceOf = (v: VarietyDef, owned: number) => (owned === 0 && v.grade === 1 ? 0 : v.price);

export type AdoptState = 'disponible' | 'bloqueado' | 'sin-creditos';
export function adoptState(v: VarietyDef, owned: number, credits: number, grade: Grade): AdoptState {
  if (grade < v.grade) return 'bloqueado';
  return credits < priceOf(v, owned) ? 'sin-creditos' : 'disponible';
}

// --- La sala ---------------------------------------------------------------------------

/** Quiénes están en la sala: nunca más de tres, y siempre alguien si hay animales. Sin nada guardado, los primeros. */
export function petsInRoom(pets: Pet[], saved: readonly string[] | undefined): Pet[] {
  const chosen = saved ? pets.filter((p) => saved.includes(p.id)) : pets;
  return (chosen.length ? chosen : pets).slice(0, ROOM_LIMIT);
}

/** Entra o sale un animal. Lanza un error explicado si no se puede. */
export function moveInRoom(inRoom: readonly string[], id: string, enter: boolean): string[] {
  const rest = inRoom.filter((x) => x !== id);
  if (!enter) {
    if (!rest.length) throw new Error('Deja al menos un animal en la sala.');
    return rest;
  }
  if (rest.length >= ROOM_LIMIT) throw new Error(`En la sala caben ${ROOM_LIMIT}. Retira a uno antes de añadir otro.`);
  return [...rest, id];
}

/** Fuera de la sala el animal descansa: conserva todo, también cómo estaba de alimentado. */
export const settle = (p: Pet, inRoom: boolean, now: Date): Pet => ({ ...p, fed: pause(p.fed, !inRoom, now) });
