// Ficha guardada de una mascota. No menciona ningún modelo 3D: solo la especie y su aspecto.
import { EXOTIC, MAX_PETS, type Grade } from './config/economy';
import type { WearSlot } from './catalog/items';
import type { Look, SpeciesId } from './catalog/species';
import type { Fed } from './wellbeing';

export type Pet = {
  id: string;
  name: string;
  species: SpeciesId;
  look: Look;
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

/** Plazas ocupadas y disponibles según el grado. Tener más de las plazas nunca quita ninguna. */
export const canAdopt = (count: number, grade: Grade) => count < MAX_PETS[grade];
/** Lo que piden las mascotas exóticas; undefined en las que son gratis. */
export const exoticOf = (id: SpeciesId): { grade: Grade; price: number } | undefined => (EXOTIC as Partial<Record<SpeciesId, { grade: Grade; price: number }>>)[id];
export type AdoptState = 'disponible' | 'bloqueado' | 'sin-creditos';
/** Si se puede adoptar esta especie ahora. Solo afecta a las nuevas: las que ya viven contigo no se revisan. */
export function adoptState(id: SpeciesId, credits: number, grade: Grade): AdoptState {
  const x = exoticOf(id);
  if (!x) return 'disponible';
  if (grade < x.grade) return 'bloqueado';
  return credits < x.price ? 'sin-creditos' : 'disponible';
}
export const nextSlotGrade = (count: number): Grade | null => ([1, 2, 3, 4, 5] as Grade[]).find((g) => MAX_PETS[g] > count) ?? null;
