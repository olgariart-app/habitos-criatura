// Créditos, experiencia y grados. Lógica pura: recibe los movimientos guardados y calcula.
import { DAILY_LIMIT, FREQUENCY, GRADES, LEVELS, STREAK_BONUS, type Grade, type Level, type StreakUnit } from './config/economy';

/** Recompensa por un cumplimiento. Se crea una sola vez; al desmarcar solo se desactiva. */
export type RewardEntry = {
  habitId: string;
  date: string; // día del cumplimiento
  credits: number;
  xp: number;
  bonus: number; // % de racha aplicado
  active: boolean; // false = se desmarcó el hábito; al volver a marcarlo se recupera la misma
  at: string;
  /** Valor antes del límite del día. Falta en las recompensas anteriores a la versión 0.9. */
  base?: number;
};

/** Extra por el resultado de una semana o un mes terminados. Uno por periodo. */
export type PeriodBonus = {
  kind: 'week' | 'month';
  start: string;
  end: string;
  level: Level | null;
  rate: number;
  from: number; // créditos ganados con hábitos en el periodo, sobre los que se calcula
  credits: number;
  at: string;
};

/** Compra en la tienda o adopción de una mascota exótica (`mascota:<especie>`). */
export type SpendEntry = { itemId: string; credits: number; at: string };

export type Wallet = {
  earned: number;
  spent: number;
  /** Créditos disponibles; nunca menos de 0. */
  credits: number;
  /** Lo gastado de más al desmarcar un hábito cuyos créditos ya se habían usado. */
  owed: number;
  xp: number;
};

export function walletFrom(welcome: number, rewards: RewardEntry[], spends: SpendEntry[], bonuses: PeriodBonus[] = []): Wallet {
  let earned = welcome;
  let xp = 0;
  for (const r of rewards) {
    if (!r.active) continue;
    earned += r.credits;
    xp += r.xp;
  }
  for (const b of bonuses) earned += b.credits;
  const spent = spends.reduce((s, x) => s + x.credits, 0);
  return { earned, spent, credits: Math.max(0, earned - spent), owed: Math.max(0, spent - earned), xp };
}

/** Bonificación (en %) de una racha: solo el tramo más alto alcanzado. */
export function bonusFor(streak: number, unit: StreakUnit = 'dias'): number {
  return STREAK_BONUS[unit].reduce((best, b) => (streak >= b.from && b.percent > best ? b.percent : best), 0);
}

/** Cuánto pesa cada vez según las veces por semana que toca. */
export const frequencyFactor = (perWeek: number) => (FREQUENCY.find((f) => perWeek >= f.from) ?? FREQUENCY[FREQUENCY.length - 1]).factor;

/** Lo que se abona de `value` cuando ese día ya se han abonado `used` créditos. */
export function withinDay(value: number, used: number): number {
  const { full, max } = DAILY_LIMIT;
  const whole = Math.min(value, Math.max(0, full - used));
  const half = Math.round((value - whole) / 2);
  return Math.min(whole + half, Math.max(0, max - used));
}

/** Nivel de un cumplimiento (0–100), o null si no llega al primero. */
export const levelFor = (rate: number | null) => (rate === null ? null : ([...LEVELS].reverse().find((l) => rate >= l.rate) ?? null));

export const withBonus = (credits: number, percent: number) => Math.round((credits * (100 + percent)) / 100);

export type GradeProgress = {
  current: (typeof GRADES)[number];
  next: (typeof GRADES)[number] | null;
  /** Avance hacia el siguiente grado, de 0 a 1 (1 en el último). */
  ratio: number;
  missing: number;
};

export function gradeFor(xp: number): GradeProgress {
  let i = 0;
  while (i + 1 < GRADES.length && xp >= GRADES[i + 1].xp) i++;
  const current = GRADES[i];
  const next = GRADES[i + 1] ?? null;
  return {
    current,
    next,
    ratio: next ? (xp - current.xp) / (next.xp - current.xp) : 1,
    missing: next ? next.xp - xp : 0,
  };
}

export const gradeInfo = (g: Grade) => GRADES[g - 1];
