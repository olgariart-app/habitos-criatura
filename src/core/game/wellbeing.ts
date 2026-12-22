// Bienestar de una mascota según la última vez que comió. Se calcula con la hora, sin ningún
// proceso en marcha: funciona igual aunque la app haya estado cerrada semanas.
import { WELLBEING } from './config/wellbeing';

/** Bienestar en un momento dado; a partir de ahí va bajando. */
export type Fed = { level: number; at: string; treatUntil?: string };
export type Mood = 'activo' | 'hambriento' | 'apatico';

const HOUR = 3_600_000;
const clamp = (n: number) => Math.max(WELLBEING.min, Math.min(WELLBEING.max, n));

export function wellbeingAt(fed: Fed, now: Date): number {
  const hours = Math.max(0, (now.getTime() - Date.parse(fed.at)) / HOUR);
  const level = Number.isFinite(fed.level) && Number.isFinite(hours) ? fed.level - hours * WELLBEING.lossPerHour : WELLBEING.initial;
  return clamp(level);
}

export function moodOf(level: number): Mood {
  if (level < WELLBEING.apatheticBelow) return 'apatico';
  return level < WELLBEING.hungryBelow ? 'hambriento' : 'activo';
}

export const MOOD_TEXT: Record<Mood, { name: string; hint: string }> = {
  activo: { name: 'Activo', hint: 'Juega y explora con normalidad' },
  hambriento: { name: 'Hambriento', hint: 'Está buscando algo de comer' },
  apatico: { name: 'Apático', hint: 'Descansa más; con comida recupera la energía' },
};

export function feed(fed: Fed, food: { points: number; treat?: boolean }, now: Date): Fed {
  const treatUntil = food.treat ? new Date(now.getTime() + WELLBEING.treatHours * HOUR).toISOString() : fed.treatUntil;
  return { level: clamp(wellbeingAt(fed, now) + food.points), at: now.toISOString(), ...(treatUntil ? { treatUntil } : {}) };
}

/** Ración gratuita: solo cuando la mascota la necesita, y sube lo justo para reactivarla. */
export const canRescue = (fed: Fed, now: Date) => moodOf(wellbeingAt(fed, now)) !== 'activo';
export function rescue(fed: Fed, now: Date): Fed {
  return { ...fed, level: Math.max(wellbeingAt(fed, now), WELLBEING.rescueTo), at: now.toISOString() };
}

export const isTreated = (fed: Fed, now: Date) => !!fed.treatUntil && Date.parse(fed.treatUntil) > now.getTime();
