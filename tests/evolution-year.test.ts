// Evolución: vista anual y reparto por categorías, sobre registros reales.
import { describe, expect, it } from 'vitest';
import { categoryShare, yearMonths, yearRange, yearTrend } from '../src/core/habits/stats';
import type { Habit, HabitLog } from '../src/core/types';

const habit = (id: string, categoryId: string | null, extra: Partial<Habit> = {}): Habit => ({
  id, name: id, description: '', categoryId, frequency: { kind: 'daily' }, target: { amount: 1, unit: 'veces' }, startDate: '2026-02-01',
  pastRules: [], pauses: [], order: 0, archivedAt: null, createdAt: '', updatedAt: '', ...extra,
});
const log = (habitId: string, date: string, amount = 1): HabitLog => ({ id: `${habitId}:${date}`, habitId, date, amount, updatedAt: '' });
const days = (month: string, n: number) => Array.from({ length: n }, (_, i) => `2026-${month}-${String(i + 1).padStart(2, '0')}`);

describe('vista anual', () => {
  const logs = [...days('02', 14), ...days('03', 31), ...days('04', 2)].map((d) => log('a', d));
  const months = yearMonths([habit('a', null)], logs, 2026, '2026-04-10', 1);
  it('doce meses; los que no tienen nada que evaluar quedan vacíos, no a cero', () => {
    expect(months.map((m) => m.total.rate)).toEqual([null, 50, 100, 22, null, null, null, null, null, null, null, null]);
    expect(months[3].open).toBe(true);
  });
  it('la tendencia solo mira meses terminados', () => {
    expect(yearTrend(months)).toBe(50);
    expect(yearTrend(months.slice(0, 2))).toBeNull();
  });
});

describe('categorías más utilizadas', () => {
  const habits = [habit('a', 'x'), habit('b', 'x'), habit('c', 'borrada'), habit('d', 'y', { target: { amount: 30, unit: 'minutos' } })];
  const range = yearRange('2026-05-05');
  it('cuenta lo completado; a medias, fuera de fecha o de hábitos borrados no cuenta', () => {
    const logs = [log('a', '2026-03-01'), log('b', '2026-03-01'), log('a', '2026-03-02'), log('c', '2026-03-01'), log('d', '2026-03-01', 10), log('a', '2025-12-31'), log('z', '2026-03-01')];
    expect(categoryShare(habits, logs, new Set(['x', 'y']), range)).toEqual({
      total: 4,
      parts: [
        { categoryId: 'x', count: 3, percent: 75 },
        { categoryId: null, count: 1, percent: 25 },
      ],
    });
  });
  it('sin registros no hay partes', () => {
    expect(categoryShare(habits, [], new Set(), range)).toEqual({ total: 0, parts: [] });
  });
});
