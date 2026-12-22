// Créditos, experiencia y grados. Lógica pura: recibe los movimientos guardados y calcula.
import { GRADES, STREAK_BONUS, type Grade } from './config/economy';

/** Recompensa por un cumplimiento. Se crea una sola vez y su importe no cambia nunca. */
export type RewardEntry = {
  habitId: string;
  date: string; // día del cumplimiento
  credits: number;
  xp: number;
  bonus: number; // % de racha aplicado
  active: boolean; // false = se desmarcó el hábito; al volver a marcarlo se recupera la misma
  at: string;
};

/** Compra en la tienda. */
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

export function walletFrom(welcome: number, rewards: RewardEntry[], spends: SpendEntry[]): Wallet {
  let earned = welcome;
  let xp = 0;
  for (const r of rewards) {
    if (!r.active) continue;
    earned += r.credits;
    xp += r.xp;
  }
  const spent = spends.reduce((s, x) => s + x.credits, 0);
  return { earned, spent, credits: Math.max(0, earned - spent), owed: Math.max(0, spent - earned), xp };
}

/** Bonificación (en %) de una racha: solo el tramo más alto alcanzado. */
export function bonusFor(streak: number): number {
  return STREAK_BONUS.reduce((best, b) => (streak >= b.from && b.percent > best ? b.percent : best), 0);
}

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
