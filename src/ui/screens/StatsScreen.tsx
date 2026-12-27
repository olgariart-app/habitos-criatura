// Evolución: resumen de la semana o el mes, desglose por tipo de objetivo y calendario de actividad.
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import type { ISODate } from '../../core/types';
import { addDays, compareDays, isoWeekday, localDay } from '../../core/habits/dates';
import { WEEKDAY_NAMES, WEEKDAY_SHORT } from '../../core/habits/describe';
import {
  categoryShare,
  dayActivity,
  heatLevel,
  monthRange,
  periodSummary,
  previousRange,
  weekRange,
  yearMonths,
  yearRange,
  yearTrend,
  type DayItem, type GoalGroup, type Range } from '../../core/habits/stats';
import { GLOBAL_THRESHOLD, globalStreaks } from '../../core/habits/streaks';
import { useCategories, useHabits, useLogs } from '../../data/habitsRepo';
import { useAppStatus } from '../appStatus';
import { Ring } from '../components/Ring';
import { IconDone, IconDown, IconLeft, IconPending, IconRight } from '../components/Icons';
import { CategoryDonut } from '../components/CategoryDonut';
import { YearChart } from '../components/YearChart';
import { ScreenHeader } from './Placeholders';
import { dayLabel } from './HabitDetailScreen';

type Kind = 'week' | 'month' | 'year';

const short = (d: ISODate, opts: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00`).toLocaleDateString('es-ES', opts);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const num = (n: number) => n.toLocaleString('es-ES');
const inRange = (d: ISODate, r: Range) => compareDays(d, r.start) >= 0 && compareDays(d, r.end) <= 0;

function rangeTitle(r: Range, kind: Kind): string {
  if (kind === 'year') return r.start.slice(0, 4);
  if (kind === 'month') return cap(short(r.start, { month: 'long', year: 'numeric' }));
  return `Semana del ${short(r.start, { day: 'numeric', month: 'short' })} al ${short(r.end, { day: 'numeric', month: 'short' })}`;
}

const GROUP_LABEL: Record<GoalGroup, string> = {
  daily: 'Diarios',
  weekly: 'Semanales',
  monthly: 'Mensuales',
  interval: 'Cada X días',
};

function phrase(rate: number | null): string {
  if (rate === null) return 'Todavía no hay objetivos que evaluar en este periodo.';
  if (rate >= 80) return 'Muy buena constancia.';
  if (rate >= 50) return 'Vas por buen camino.';
  return 'Cada paso cuenta.';
}

/** Texto de cada hábito en el detalle del día. */
function itemText(i: DayItem): string {
  if (i.type === 'due') {
    if (i.target === 1 && i.unit === 'veces') return i.done ? 'Hecho' : 'Pendiente';
    return `${num(i.amount)} de ${num(i.target)} ${i.unit}`;
  }
  if (!i.done) return `${num(i.amount)} de ${num(i.target)} ${i.unit} (sesión sin completar)`;
  const p = i.period!;
  const when = p.kind === 'timesPerMonth' ? 'ese mes' : p.kind === 'everyNDays' ? 'en ese intervalo' : 'esa semana';
  return p.value > p.goal ? `Sesión ${p.value} ${when} (objetivo de ${p.goal} ya cumplido)` : `Sesión ${p.value} de ${p.goal} ${when}`;
}

export function StatsScreen() {
  const habits = useHabits();
  const logs = useLogs();
  const categories = useCategories();
  const { settings } = useAppStatus();
  const nav = useNavigate();
  const ws = settings.weekStartsOn;
  const today = localDay();
  const [kind, setKind] = useState<Kind>('week');
  const [anchor, setAnchor] = useState<ISODate>(today);
  const [selected, setSelected] = useState<ISODate | null>(null);
  const [params] = useSearchParams();
  const goTo = params.get('ver');

  const range = kind === 'week' ? weekRange(anchor, ws) : kind === 'month' ? monthRange(anchor) : yearRange(anchor);

  const data = useMemo(() => {
    if (!habits || !logs) return null;
    const share = categoryShare(habits, logs, new Set((categories ?? []).map((c) => c.id)), range);
    if (kind === 'year') {
      const before = yearRange(addDays(range.start, -1));
      const months = yearMonths(habits, logs, Number(range.start.slice(0, 4)), today, ws);
      const previous = yearMonths(habits, logs, Number(before.start.slice(0, 4)), today, ws);
      return { current: periodSummary(habits, logs, range, 'month', today, ws), prev: periodSummary(habits, logs, before, 'month', today, ws), share, months, previous };
    }
    const current = periodSummary(habits, logs, range, kind, today, ws);
    const prev = periodSummary(habits, logs, previousRange(range, kind, ws), kind, today, ws);
    return { current, prev, share, months: null, previous: null };
  }, [habits, logs, categories, kind, range.start, today, ws]);

  const global = useMemo(() => (habits && logs ? globalStreaks(habits, logs, today, ws) : null), [habits, logs, today, ws]);
  const ready = !!habits && !!logs;
  useEffect(() => {
    if (ready && goTo === 'constancia') document.getElementById('constancia')?.scrollIntoView({ block: 'center' });
  }, [ready, goTo]);

  // Filtro del calendario: todos los hábitos o los de una categoría ('' = todos, 'none' = sin categoría).
  const [catFilter, setCatFilter] = useState('');
  const calHabits = useMemo(
    () =>
      (habits ?? []).filter((h) =>
        catFilter === '' ? true : catFilter === 'none' ? !h.categoryId || !(categories ?? []).some((c) => c.id === h.categoryId) : h.categoryId === catFilter,
      ),
    [habits, categories, catFilter],
  );

  // Día seleccionado: el que toques o, si no, hoy cuando está dentro del periodo.
  const day = selected && inRange(selected, range) ? selected : inRange(today, range) ? today : null;
  // El calendario enseña siempre un mes entero: el elegido o, viendo una semana, el de ese día.
  const month = monthRange(kind === 'month' ? range.start : (day ?? range.start));

  // Días con actividad que mostrar: los del mes y, en la vista semanal, los de sus barras.
  const days = useMemo(() => {
    const out: ISODate[] = [];
    if (kind === 'year') return out; // la vista anual no lleva calendario
    for (let d = month.start; compareDays(d, month.end) <= 0; d = addDays(d, 1)) out.push(d);
    return out;
  }, [kind, month.start, month.end]);
  const bars = useMemo(() => {
    if (kind !== 'week' || !habits || !logs) return null;
    return Array.from({ length: 7 }, (_, i) => addDays(range.start, i)).map((d) => ({ day: d, rate: compareDays(d, today) > 0 ? null : dayActivity(habits, logs, d, today, ws).rate }));
  }, [kind, range.start, habits, logs, today, ws]);
  const activity = useMemo(() => (logs ? new Map(days.map((d) => [d, dayActivity(calHabits, logs, d, today, ws)])) : null), [days, calHabits, logs, today, ws]);

  if (!data || !activity || !global || !habits || !logs) return null;
  const { current, prev } = data;
  const trend = data.months && yearTrend(data.months);
  const total = current.total;
  const isCurrent = compareDays(range.end, today) >= 0;
  const step = (dir: -1 | 1) => {
    const next = dir < 0 ? addDays(range.start, -1) : addDays(range.end, 1);
    if (compareDays(next, today) <= 0) {
      setAnchor(next);
      setSelected(null);
    }
  };
  const prevName = { week: 'la anterior', month: 'el anterior', year: 'el anterior' }[kind];
  const thisName = isCurrent ? { week: 'Esta semana', month: 'Este mes', year: 'Este año' }[kind] : { week: 'Esa semana', month: 'Ese mes', year: 'Ese año' }[kind];

  let comparison: string | null = null;
  if (total.rate !== null && prev.total.rate !== null) {
    const diff = total.rate - prev.total.rate;
    comparison =
      diff === 0
        ? `${thisName}, igual que ${prevName}`
        : `${thisName}, ${Math.abs(diff)} ${Math.abs(diff) === 1 ? 'punto' : 'puntos'} ${diff > 0 ? 'más' : 'menos'} que ${prevName}`;
  }

  const groups: GoalGroup[] = kind === 'week' ? ['daily', 'weekly'] : ['daily', 'weekly', 'monthly'];
  if (current.groups.interval.evaluated > 0) groups.push('interval');

  const detail = day ? activity.get(day)! : null;

  const lead = (isoWeekday(month.start) - ws + 7) % 7;
  /** Elegir un día; si es de otra semana, el resumen pasa a esa semana. */
  const pick = (d: ISODate) => {
    setSelected(d);
    if (kind === 'week') setAnchor(d);
  };
  const headers = ws === 1 ? WEEKDAY_SHORT : [WEEKDAY_SHORT[6], ...WEEKDAY_SHORT.slice(0, 6)];
  const hasUncategorized = habits.some((h) => !h.categoryId || !(categories ?? []).some((c) => c.id === h.categoryId));
  const usedCats = (categories ?? []).filter((c) => habits.some((h) => h.categoryId === c.id));

  return (
    <>
      <ScreenHeader title="Evolución" />

      <div className="segmented" role="tablist">
        {(['week', 'month', 'year'] as Kind[]).map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={kind === k}
            className={kind === k ? 'on' : ''}
            onClick={() => {
              setKind(k);
              setAnchor(today);
              setSelected(null);
            }}
          >
            {{ week: 'Semana', month: 'Mes', year: 'Año' }[k]}
          </button>
        ))}
      </div>

      <div className="period-nav">
        <button className="icon-btn" aria-label="Periodo anterior" onClick={() => step(-1)}>
          <IconLeft size={18} />
        </button>
        <span>{rangeTitle(range, kind)}</span>
        <button className="icon-btn" aria-label="Periodo siguiente" disabled={isCurrent} onClick={() => step(1)}>
          <IconRight size={18} />
        </button>
      </div>

      <section className="card soft hero-card">
        <strong className="pct">{total.rate === null ? 'Sin datos' : `${total.rate}%`}</strong>
        <p>{comparison ?? phrase(total.rate)}</p>
        {bars && (
          <div className="bars">
            {bars.map((b) => {
              const w = isoWeekday(b.day) - 1;
              return (
                <button
                  key={b.day}
                  className={`${b.day === day ? 'on' : ''}`}
                  disabled={compareDays(b.day, today) > 0}
                  aria-pressed={b.day === day}
                  aria-label={`${WEEKDAY_NAMES[w]}: ${b.rate === null ? 'sin objetivos' : `${b.rate} %`}`}
                  onClick={() => pick(b.day)}
                >
                  <span className="bars-track">
                    <i className={b.rate === null ? 'none' : ''} style={{ height: `${b.rate ?? 0}%` }} />
                  </span>
                  {WEEKDAY_SHORT[w]}
                </button>
              );
            })}
          </div>
        )}
      </section>

      <div className="stat-pair" id="constancia">
        <section className="card">
          <h2>Racha</h2>
          <p className="big-number">
            <strong>{global.current}</strong> {global.current === 1 ? 'semana' : 'semanas'}
          </p>
        </section>
        <section className="card">
          <h2>Mejor racha</h2>
          <p className="big-number">
            <strong>{global.best}</strong> {global.best === 1 ? 'semana' : 'semanas'}
          </p>
        </section>
      </div>
      <p className="muted small stat-note">
        Una semana cuenta cuando cumples al menos el {GLOBAL_THRESHOLD}% de sus objetivos, de todas las frecuencias. La semana en curso nunca rompe la racha.
      </p>

      <section className="card">
        <div className="goals">
          <div>
            <h2>Objetivos</h2>
            <p className="big-number">
              <strong>{total.completed}</strong> de {total.evaluated}
            </p>
          </div>
          <Ring value={total.rate ?? 0} size={100} width={7}>
            {total.rate === null ? '' : `${total.rate}%`}
          </Ring>
        </div>
        <ul className="plain-list evo-groups" aria-label="Desglose por tipo de objetivo">
          {groups.map((g) => {
            const t = current.groups[g];
            return (
              <li key={g} className="evo-group">
                <span>{GROUP_LABEL[g]}</span>
                <span className="muted">{t.evaluated === 0 ? 'Sin objetivos' : `${t.completed} de ${t.evaluated}`}</span>
                <strong>{t.rate === null ? '' : `${t.rate}%`}</strong>
              </li>
            );
          })}
        </ul>
        {current.open && <p className="muted small">{{ week: 'Semana aún en curso', month: 'Mes aún en curso', year: 'Año aún en curso' }[kind]}: lo que falta no cuenta como fallo.</p>}
      </section>

      {data.months && (
        <section className="card">
          <h2>Cumplimiento por meses</h2>
          <YearChart key={range.start} year={Number(range.start.slice(0, 4))} months={data.months} previous={data.previous} />
          {trend !== null && (
            <p className="muted small">
              {Math.abs(trend) < 3
                ? 'Tendencia estable en los últimos meses.'
                : `Los últimos meses están ${Math.abs(trend)} puntos ${trend > 0 ? 'por encima' : 'por debajo'} de los anteriores.`}
            </p>
          )}
        </section>
      )}

      {kind !== 'year' && (
        <section className="card">
          <div className="cal-head">
            <h2>{cap(short(month.start, { month: 'long' }))}</h2>
            <label className="cal-filter">
              <select value={catFilter} aria-label="Mostrar en el calendario" onChange={(e) => setCatFilter(e.target.value)}>
                <option value="">Todos</option>
                {usedCats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
                {hasUncategorized && <option value="none">Sin categoría</option>}
              </select>
              <IconDown size={18} />
            </label>
          </div>

          <div className="cal heat">
            {headers.map((h) => (
              <span key={h} className="cal-h">
                {h}
              </span>
            ))}
            {Array.from({ length: lead }, (_, i) => (
              <span key={`x${i}`} />
            ))}
            {days.map((d) => {
              const a = activity.get(d)!;
              const lvl = heatLevel(a.rate);
              const future = compareDays(d, today) > 0;
              return (
                <button
                  key={d}
                  disabled={future}
                  className={`cal-d ${lvl === null ? 'lvl-n' : `lvl-${lvl}`} ${day === d ? 'sel' : ''} ${d === today ? 'today' : ''}`}
                  onClick={() => pick(d)}
                  aria-label={`${d}: ${a.rate === null ? 'sin objetivos' : `${a.done} de ${a.total}`}`}
                >
                  {Number(d.slice(8))}
                </button>
              );
            })}
          </div>
          <div className="heat-legend" aria-hidden="true">
            <span>0%</span>
            {[0, 1, 2, 3, 4].map((l) => (
              <i key={l} className={`lvl-${l}`} />
            ))}
            <span>100%</span>
          </div>

          {day && detail && (
            <div className="day-detail">
              <h3>{dayLabel(day, today)}</h3>
              {detail.items.length === 0 ? (
                <p className="muted small">Ese día no había objetivos que evaluar.</p>
              ) : (
                <>
                  {detail.total > 0 && (
                    <p className="muted small">
                      {detail.done} de {detail.total} {detail.total === 1 ? 'objetivo' : 'objetivos'} del día
                    </p>
                  )}
                  <ul className="plain-list">
                    {detail.items.map((i) => (
                      <li key={i.habit.id} className="detail-row">
                        <span>
                          {i.done ? <IconDone size={20} className="state-ico on" /> : <IconPending size={20} className="state-ico" />}
                          {i.habit.name}
                        </span>
                        <small className="muted">{itemText(i)}</small>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <button className="btn primary" onClick={() => nav(`/habitos?dia=${day}`)}>
                Corregir este día
              </button>
            </div>
          )}
        </section>
      )}

      <section className="card">
        <h2>Categorías</h2>
        <CategoryDonut share={data.share} categories={categories ?? []} />
      </section>
    </>
  );
}
