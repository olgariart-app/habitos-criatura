// Bienestar de una mascota según la última vez que comió. Se calcula con la hora, sin ningún
// proceso en marcha: funciona igual aunque la app haya estado cerrada semanas.
import type { FoodTier } from './catalog/items';
import { WELLBEING } from './config/wellbeing';

/** Bienestar en un momento dado; a partir de ahí va bajando. */
export type Fed = { level: number; at: string; treatUntil?: string; /** Hasta cuándo sacia la última comida premium. */ satedUntil?: string; /** Descansa fuera de la sala: no baja. */ resting?: true };
export type Mood = 'activo' | 'hambriento' | 'apatico';

const HOUR = 3_600_000;
const clamp = (n: number) => Math.max(WELLBEING.min, Math.min(WELLBEING.max, n));

export function wellbeingAt(fed: Fed, now: Date): number {
  const from = Date.parse(fed.at);
  const hours = fed.resting ? 0 : Math.max(0, (now.getTime() - from) / HOUR);
  // Mientras sacia una comida premium, el tiempo cuenta menos.
  const sated = fed.satedUntil ? Math.max(0, Math.min(hours, (Date.parse(fed.satedUntil) - from) / HOUR)) || 0 : 0;
  const lost = (hours - sated * (1 - WELLBEING.satedFactor)) * WELLBEING.lossPerHour;
  return clamp(Number.isFinite(fed.level) && Number.isFinite(lost) ? fed.level - lost : WELLBEING.initial);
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

const after = (now: Date, hours: number) => new Date(now.getTime() + hours * HOUR).toISOString();
export function feed(fed: Fed, food: { points: number; tier: FoodTier }, now: Date): Fed {
  const treatUntil = food.tier === 'golosina' ? after(now, WELLBEING.treatHours) : fed.treatUntil;
  const satedUntil = food.tier === 'premium' ? after(now, WELLBEING.satedHours) : fed.satedUntil;
  return { ...(fed.resting ? { resting: true } : {}), level: clamp(wellbeingAt(fed, now) + food.points), at: now.toISOString(), ...(treatUntil ? { treatUntil } : {}), ...(satedUntil ? { satedUntil } : {}) };
}

/** Ración gratuita: solo cuando la mascota la necesita, y sube lo justo para reactivarla. */
export const canRescue = (fed: Fed, now: Date) => moodOf(wellbeingAt(fed, now)) !== 'activo';
/** Al salir de la sala el bienestar se detiene donde está; al volver, sigue desde ahí. */
export function pause(fed: Fed, resting: boolean, now: Date): Fed {
  if (!!fed.resting === resting) return fed;
  const { treatUntil, satedUntil } = fed;
  return { level: wellbeingAt(fed, now), at: now.toISOString(), ...(treatUntil ? { treatUntil } : {}), ...(satedUntil ? { satedUntil } : {}), ...(resting ? { resting } : {}) };
}
export function rescue(fed: Fed, now: Date): Fed {
  return { ...fed, level: Math.max(wellbeingAt(fed, now), WELLBEING.rescueTo), at: now.toISOString() };
}

export const isTreated = (fed: Fed, now: Date) => !!fed.treatUntil && Date.parse(fed.treatUntil) > now.getTime();
export const isSated = (fed: Fed, now: Date) => !!fed.satedUntil && Date.parse(fed.satedUntil) > now.getTime();
