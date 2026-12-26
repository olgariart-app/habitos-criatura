// Resultado de cada semana y cada mes terminados: un extra según el cumplimiento, calculado
// sobre lo ganado con hábitos en ese periodo. Un solo extra por periodo.
import { LEVELS } from '../game/config/economy';
import { levelFor, type PeriodBonus, type RewardEntry } from '../game/wallet';
import { compareDays, type WeekStart } from '../habits/dates';
import { monthRange, periodSummary, weekRange, type Range } from '../habits/stats';
import type { Habit, HabitLog, ISODate } from '../types';

export const periodKey = (kind: PeriodBonus['kind'], start: ISODate) => `${kind}:${start}`;

type Input = {
  habits: Habit[];
  logs: HabitLog[];
  today: ISODate;
  weekStartsOn: WeekStart;
  rewards: Iterable<RewardEntry>;
  saved: Map<string, PeriodBonus>;
  now: string;
};

/**
 * Extras nuevos o que hay que corregir. Solo cuentan las recompensas con el sistema actual (las
 * que tienen `base`), así que los periodos anteriores no generan nada. Un extra ya dado queda
 * fijo: solo se recalcula si se corrige algún día de ese periodo.
 */
export function periodBonuses(i: Input): Map<string, PeriodBonus> {
  const changes = new Map<string, PeriodBonus>();
  const sums = new Map<string, { kind: PeriodBonus['kind']; range: Range; from: number }>();
  for (const [key, b] of i.saved) sums.set(key, { kind: b.kind, range: { start: b.start, end: b.end }, from: 0 });
  for (const r of i.rewards) {
    if (r.base === undefined || !r.active) continue;
    for (const kind of ['week', 'month'] as const) {
      // Si se cambió el día en que empieza la semana, manda el periodo que ya tiene extra.
      const done = [...i.saved.values()].find((b) => b.kind === kind && compareDays(b.start, r.date) <= 0 && compareDays(b.end, r.date) >= 0);
      const range = done ? { start: done.start, end: done.end } : kind === 'week' ? weekRange(r.date, i.weekStartsOn) : monthRange(r.date);
      const key = periodKey(kind, range.start);
      const s = sums.get(key) ?? { kind, range, from: 0 };
      s.from += r.credits;
      sums.set(key, s);
    }
  }
  for (const [key, { kind, range, from }] of sums) {
    if (compareDays(range.end, i.today) >= 0) continue; // todavía en curso
    const old = i.saved.get(key);
    if (old?.from === from || (!old && from === 0)) continue;
    const { rate } = periodSummary(i.habits, i.logs, range, kind, i.today, i.weekStartsOn).total;
    const level = levelFor(rate);
    changes.set(key, {
      kind,
      ...range,
      level: level?.level ?? null,
      rate: rate ?? 0,
      from,
      credits: level ? Math.round((from * level[kind]) / 100) : 0,
      at: old?.at ?? i.now,
    });
  }
  return changes;
}

export const levelName = (b: PeriodBonus) => LEVELS.find((l) => l.level === b.level)?.name ?? null;
