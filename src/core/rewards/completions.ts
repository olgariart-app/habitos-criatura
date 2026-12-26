// INTEGRACIÓN entre los hábitos y el juego: qué cumplimientos merecen recompensa y cuánto.
// Usa las reglas de los hábitos (frecuencias, periodos, pausas y rachas) sin modificarlas, y no
// guarda nada. Es el único sitio de `core` que conoce a la vez los dos sistemas.
//
// Qué es un cumplimiento:
// - Hábitos de cada día o de días concretos: cada día que tocaba y se alcanzó el objetivo.
// - Semanales, mensuales o cada X días: cada sesión completa, hasta el objetivo del periodo.
//   Hacer más sesiones de las previstas cuenta en las estadísticas, pero no da más créditos.
import { DIFFICULTY, type Difficulty, type StreakUnit } from '../game/config/economy';
import { bonusFor, frequencyFactor, withBonus, withinDay, type RewardEntry } from '../game/wallet';
import { compareDays, localDay, type WeekStart } from '../habits/dates';
import { allPeriods, isDayBased, isDayDone, isDueOn, progressOn, segmentOn } from '../habits/progress';
import type { Frequency, Habit, HabitLog, ISODate } from '../types';

export type Completion = { key: string; habitId: string; date: ISODate };

/** Identificador único de un cumplimiento: hábito, día y número de vez dentro del día. */
export const completionKey = (habitId: string, date: ISODate, n = 1) => `${habitId}:${date}:${n}`;

/**
 * Cumplimientos válidos de un hábito. `isGranted` dice si uno ya tiene recompensa: cuando hay
 * más sesiones que objetivo se conservan las ya recompensadas, para que añadir una sesión no
 * cambie de sitio los créditos.
 */
export function validCompletions(
  h: Habit,
  logs: HabitLog[],
  today: ISODate,
  weekStartsOn: WeekStart,
  isGranted: (key: string) => boolean = () => false,
): Completion[] {
  const own = logs.filter((l) => l.habitId === h.id && compareDays(l.date, today) <= 0).sort((a, b) => compareDays(a.date, b.date));
  const out: Completion[] = [];
  const periods = new Map<string, { goal: number; items: Completion[] }>();
  for (const log of own) {
    const seg = segmentOn(h, log.date);
    if (isDayBased(seg.frequency)) {
      if (isDueOn(h, log.date) && isDayDone(h, log)) out.push({ key: completionKey(h.id, log.date), habitId: h.id, date: log.date });
      continue;
    }
    if (!isDayDone(h, log) || !isDueOn(h, log.date)) continue;
    const p = progressOn(h, [], log.date, today, weekStartsOn);
    if (p.state === 'no-toca') continue;
    const id = `${seg.start}|${p.period.start}`;
    const group = periods.get(id) ?? { goal: p.goal, items: [] };
    periods.set(id, group);
    // Los mensuales y los «veces por semana» admiten varias sesiones el mismo día.
    const multiple = p.kind === 'timesPerMonth' || p.kind === 'timesPerWeek';
    const times = multiple ? Math.min(p.goal, Math.floor(log.amount / Math.max(1, seg.target.amount))) : 1;
    for (let n = 1; n <= times; n++) group.items.push({ key: completionKey(h.id, log.date, n), habitId: h.id, date: log.date });
  }
  for (const { goal, items } of periods.values()) {
    const granted = items.filter((c) => isGranted(c.key));
    const rest = items.filter((c) => !isGranted(c.key));
    out.push(...[...granted, ...rest].slice(0, goal));
  }
  return out;
}

/**
 * Cumplimientos consecutivos de un hábito en cada periodo, en su propia frecuencia (días,
 * semanas, meses o bloques), con las mismas reglas que las rachas de la app. Devuelve una
 * función: racha que había el día `date`, contando ese periodo solo si ya está cumplido.
 */
export function streakCounter(h: Habit, logs: HabitLog[], today: ISODate, weekStartsOn: WeekStart): (date: ISODate) => number {
  const own = logs.filter((l) => l.habitId === h.id);
  let run = 0;
  const steps = allPeriods(h, own, today, weekStartsOn).map((p) => {
    if (p.state === 'cumplido') run++;
    else if (p.state === 'no-cumplido') run = 0;
    return { start: p.period.start, end: p.period.end, run };
  });
  return (date) => {
    // Los periodos van en orden: el último que empieza ese día o antes.
    let lo = 0;
    let hi = steps.length - 1;
    let found = 0;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (compareDays(steps[mid].start, date) <= 0) {
        found = steps[mid].run;
        lo = mid + 1;
      } else hi = mid - 1;
    }
    return found;
  };
}

/** Veces por semana, de media, que pide una frecuencia. */
export function timesPerWeek(f: Frequency): number {
  switch (f.kind) {
    case 'daily':
      return 7;
    case 'weekdays':
      return f.days.length;
    case 'daysPerWeek':
      return f.days;
    case 'timesPerWeek':
      return f.times;
    case 'timesPerMonth':
      return (f.times * 12) / 52;
    case 'everyNDays':
      return 7 / f.n;
  }
}

export function streakUnitOf(f: Frequency): StreakUnit {
  if (f.kind === 'timesPerMonth') return 'meses';
  return isDayBased(f) ? 'dias' : 'semanas';
}

/** Créditos de una vez: dificultad × frecuencia, más la constancia. Sin el límite del día. */
export function creditsFor(d: Difficulty, f: Frequency, streak: number): { base: number; bonus: number } {
  const bonus = bonusFor(streak, streakUnitOf(f));
  return { base: withBonus(DIFFICULTY[d].credits * frequencyFactor(timesPerWeek(f)), bonus), bonus };
}

/** El registro de ese día sigue llegando al objetivo (`n`: número de vez dentro del día). */
function stillDone(h: Habit, logs: HabitLog[], date: ISODate, n: number): boolean {
  const log = logs.find((l) => l.date === date);
  return !!log && log.amount >= segmentOn(h, date).target.amount * n;
}

export type ReconcileInput = {
  habits: Habit[];
  logs: HabitLog[];
  today: ISODate;
  weekStartsOn: WeekStart;
  /** Recompensas guardadas, por identificador de cumplimiento. */
  saved: Map<string, RewardEntry>;
  /** Dificultad de cada hábito. */
  difficultyOf: (habitId: string) => Difficulty;
  /** Día en que se activó la economía: lo anterior da experiencia, pero no créditos. */
  since: ISODate;
  now: string;
};

export type ReconcileResult = {
  /** Recompensas nuevas o que cambian de estado: es lo único que hay que guardar. */
  changes: Map<string, RewardEntry>;
  /** Créditos y experiencia que suman (o restan) esos cambios. */
  credits: number;
  xp: number;
};

/**
 * Compara los cumplimientos reales con las recompensas guardadas y dice qué cambiar.
 * Repetirla con los mismos datos no cambia nada: recargar, importar o pulsar muchas veces
 * nunca duplica créditos.
 */
export function reconcileRewards(i: ReconcileInput): ReconcileResult {
  const changes = new Map<string, RewardEntry>();
  let credits = 0;
  let xp = 0;
  const byHabit = new Map<string, HabitLog[]>();
  for (const l of i.logs) {
    const list = byHabit.get(l.habitId);
    if (list) list.push(l);
    else byHabit.set(l.habitId, [l]);
  }
  const habitById = new Map(i.habits.map((h) => [h.id, h]));
  const valid = new Set<string>();
  // Créditos ya abonados por cada día, para el límite diario. Las recompensas de versiones
  // anteriores (sin `base`) no gastan límite.
  const usedOn = new Map<ISODate, number>();
  const use = (r: RewardEntry, sign: 1 | -1) => {
    if (r.base !== undefined) usedOn.set(r.date, (usedOn.get(r.date) ?? 0) + sign * r.credits);
  };
  for (const r of i.saved.values()) if (r.active) use(r, 1);

  // Primero lo que se desmarca, para que deje sitio en el límite del día. Solo eso: pausar,
  // archivar o cambiar la frecuencia después de haber cumplido no quita nada, y si el hábito se
  // borró para siempre lo ganado se queda.
  const validOf = new Map(i.habits.map((h) => [h.id, validCompletions(h, byHabit.get(h.id) ?? [], i.today, i.weekStartsOn, (k) => i.saved.get(k)?.active === true)]));
  for (const list of validOf.values()) for (const c of list) valid.add(c.key);
  for (const [key, r] of i.saved) {
    if (!r.active || valid.has(key)) continue;
    const h = habitById.get(r.habitId);
    if (!h || stillDone(h, byHabit.get(h.id) ?? [], r.date, Number(key.slice(key.lastIndexOf(':') + 1)))) continue;
    changes.set(key, { ...r, active: false });
    use(r, -1);
    credits -= r.credits;
    xp -= r.xp;
  }

  for (const h of i.habits) {
    const logs = byHabit.get(h.id) ?? [];
    let streakOn: ((d: ISODate) => number) | null = null;
    for (const c of validOf.get(h.id)!) {
      const old = i.saved.get(c.key);
      if (old?.active) continue;
      let entry: RewardEntry;
      if (old) {
        // Se vuelve a marcar: la misma recompensa de antes, dentro de lo que quede del límite del día.
        entry = { ...old, active: true, ...(old.base !== undefined && { credits: withinDay(old.base, usedOn.get(c.date) ?? 0) }) };
      } else {
        const d = i.difficultyOf(h.id);
        // Sin créditos por días anteriores a la economía ni a la creación del hábito.
        const paid = compareDays(c.date, i.since) >= 0 && compareDays(c.date, localDay(new Date(h.createdAt))) >= 0;
        streakOn ??= streakCounter(h, logs, i.today, i.weekStartsOn);
        const value = paid ? creditsFor(d, segmentOn(h, c.date).frequency, streakOn(c.date)) : { base: 0, bonus: 0 };
        entry = {
          habitId: h.id,
          date: c.date,
          credits: withinDay(value.base, usedOn.get(c.date) ?? 0),
          xp: DIFFICULTY[d].xp,
          bonus: value.bonus,
          active: true,
          at: i.now,
          base: value.base,
        };
      }
      use(entry, 1);
      changes.set(c.key, entry);
      credits += entry.credits;
      xp += entry.xp;
    }
  }

  return { changes, credits, xp };
}
