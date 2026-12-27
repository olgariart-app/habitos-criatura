// La semana del día elegido: un anillo por día con lo completado de sus hábitos diarios.
import type { Habit, HabitLog, ISODate } from '../../core/types';
import { addDays, compareDays, isoWeekday, type WeekStart } from '../../core/habits/dates';
import { WEEKDAY_NAMES, WEEKDAY_SHORT } from '../../core/habits/describe';
import { dailyCompletion, weekRange } from '../../core/habits/stats';
import { Ring } from './Ring';

type Props = { day: ISODate; today: ISODate; weekStartsOn: WeekStart; habits: Habit[]; logs: HabitLog[]; onSelect: (d: ISODate) => void };

export function WeekRings({ day, today, weekStartsOn, habits, logs, onSelect }: Props) {
  const { start } = weekRange(day, weekStartsOn);
  return (
    <div className="week">
      {Array.from({ length: 7 }, (_, i) => addDays(start, i)).map((d) => {
        const future = compareDays(d, today) > 0;
        const c = future ? null : dailyCompletion(habits, logs, d, today, weekStartsOn);
        const w = isoWeekday(d) - 1;
        const n = Number(d.slice(8));
        return (
          <button
            key={d}
            className={`week-day ${d === day ? 'sel' : ''}`}
            disabled={future}
            aria-pressed={d === day}
            aria-label={`${WEEKDAY_NAMES[w]} ${n}${d === today ? ', hoy' : ''}${c && c.total > 0 ? `: ${c.done} de ${c.total}` : ''}`}
            onClick={() => onSelect(d)}
          >
            {WEEKDAY_SHORT[w]}
            <Ring value={c?.rate ?? 0} size={38} width={3}>
              {n}
            </Ring>
          </button>
        );
      })}
    </div>
  );
}
