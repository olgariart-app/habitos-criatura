// PASEOS (base para una fase posterior). La lógica de los paseos no sabe de dónde salen los
// pasos: los pide a una `StepSource`. Hoy no hay ninguna conectada; cuando exista una app
// nativa, bastará con añadir una fuente que lea Apple Salud sin tocar nada de aquí.

export type Walk = {
  id: string;
  petId: string;
  startedAt: string;
  endedAt: string;
  how: 'temporizador' | 'manual';
  /** Pasos medidos por una fuente real; null si no hay ninguna. Nunca se estiman. */
  steps: number | null;
};
export type OngoingWalk = { petId: string; startedAt: string };

export interface StepSource {
  id: string;
  name: string;
  /** Pasos entre dos momentos, o null si no se pueden saber. */
  stepsBetween(from: Date, to: Date): Promise<number | null>;
}

/** Fuente actual: ninguna. Una app web no puede leer Apple Salud. */
export const NO_STEP_SOURCE: StepSource = { id: 'ninguna', name: 'Sin fuente de pasos', stepsBetween: async () => null };

export const MAX_WALK_MINUTES = 12 * 60;

export async function finishWalk(id: string, w: OngoingWalk, now: Date, source: StepSource = NO_STEP_SOURCE): Promise<Walk> {
  const start = new Date(w.startedAt);
  // Si se quedó abierto (por ejemplo, de un día para otro) no cuenta más del máximo.
  const end = new Date(Math.min(now.getTime(), start.getTime() + MAX_WALK_MINUTES * 60_000));
  return { id, petId: w.petId, startedAt: w.startedAt, endedAt: end.toISOString(), how: 'temporizador', steps: await source.stepsBetween(start, end) };
}

export function manualWalk(id: string, petId: string, minutes: number, end: Date): Walk {
  if (!(minutes >= 1 && minutes <= MAX_WALK_MINUTES)) throw new Error('Indica entre 1 minuto y 12 horas.');
  return { id, petId, startedAt: new Date(end.getTime() - minutes * 60_000).toISOString(), endedAt: end.toISOString(), how: 'manual', steps: null };
}

export const walkMinutes = (w: Pick<Walk, 'startedAt' | 'endedAt'>) => Math.max(0, Math.round((Date.parse(w.endedAt) - Date.parse(w.startedAt)) / 60_000));
