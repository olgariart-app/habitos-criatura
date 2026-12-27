// Pantalla principal: la mascota que se cuida, la semana (o el mes), el progreso del día y los hábitos para registrar.
import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import type { Category, Habit, HabitLog, ISODate } from '../../core/types';
import { addDays, compareDays, localDay } from '../../core/habits/dates';
import { habitOn, isActiveOn, isDayBased, isDueOn, progressOn, type PeriodProgress } from '../../core/habits/progress';
import { categoryIcon, isRetired } from '../../core/habits/categories';
import { describeFrequency, describeProgress } from '../../core/habits/describe';
import { useCategories, useHabits, useLogs } from '../../data/habitsRepo';
import { HomePet } from '../world/HomePet';
import { LogControl, LogTile } from '../components/LogControl';
import { DissolveCategory, tint } from '../components/Categories';
import { CategoryIcon, IconCheck, IconDown, IconPlus } from '../components/Icons';
import { MonthDots } from '../components/MonthDots';
import { dailyCompletion } from '../../core/habits/stats';
import { Ring } from '../components/Ring';
import { WeekRings } from '../components/WeekRings';
import { WalletPill } from '../components/WalletPill';
import { logAmount } from '../habitLog';
import { useAppStatus } from '../appStatus';

function dayTitle(day: ISODate, today: ISODate) {
  if (day === today) return 'Hoy';
  if (day === addDays(today, -1)) return 'Ayer';
  const d = new Date(`${day}T12:00:00`);
  const s = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const NUMBERS = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];

/** Titular del día: lo que queda, en palabras. */
function headline(day: ISODate, today: ISODate, left: number, total: number): string {
  if (day !== today) return day === addDays(today, -1) ? 'Así fue ayer' : `Así fue el ${new Date(`${day}T12:00:00`).toLocaleDateString('es-ES', { weekday: 'long' })}`;
  if (total === 0) return 'Un día sin tareas fijas';
  if (left === 0) return 'Todo hecho por hoy';
  return `${left === 1 ? 'Queda' : 'Quedan'} ${NUMBERS[left] ?? left} por hoy`;
}

type Row = { habit: Habit; log?: HabitLog; progress: PeriodProgress; day: ISODate; category?: Category };

const isSimple = (h: Habit) => h.target.unit === 'veces' && h.target.amount === 1;
const fmt = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 2 });

/** Tarjeta de un hábito pendiente: lo hecho en grande y un botón para sumar. */
function HabitTile({ habit, log, progress, day, category }: Row) {
  const amount = log?.amount ?? 0;
  // Los de «una vez» cuentan las del periodo; los que llevan cantidad, la de este día.
  const [value, goal] = isSimple(habit) ? [progress.value, progress.goal] : [amount, habit.target.amount];
  const perPeriod = !isDayBased(habit.frequency);
  return (
    <li className="tile">
      <Link to={`/habitos/${habit.id}`} className="tile-main">
        <strong>{habit.name}</strong>
        <small>
          <span style={tint(category?.color)}>
            <CategoryIcon id={categoryIcon(category)} size={16} />
          </span>
          {perPeriod && !isSimple(habit) ? describeProgress(habit, progress) : describeFrequency(habit)}
        </small>
      </Link>
      <LogTile habit={habit} day={day} amount={amount} value={value} goal={goal} format={fmt} />
    </li>
  );
}

function DoneRow({ habit, log, progress, day }: Row) {
  const amount = log?.amount ?? 0;
  // Cumplido en su semana o su mes, pero sin marcar este día: se puede sumar otra vez.
  const again = isSimple(habit) && amount < 1;
  return (
    <li className="done-row">
      {isSimple(habit) &&
        (again ? (
          <span className="done-mark">
            <IconCheck size={22} />
          </span>
        ) : (
          <LogControl habit={habit} day={day} amount={amount} />
        ))}
      <Link to={`/habitos/${habit.id}`}>
        <span>{habit.name}</span>
        <small>{describeProgress(habit, progress)}</small>
      </Link>
      {again && (
        <button className="done-more" aria-label={`Marcar ${habit.name} otra vez`} onClick={() => void logAmount(habit, day, 1)}>
          <IconPlus size={20} />
        </button>
      )}
      {!isSimple(habit) && <LogControl habit={habit} day={day} amount={amount} />}
    </li>
  );
}

/** «Bienestar» se retiró: si aún tiene hábitos, se ofrece elegir su nueva categoría. */
function RetiredCategory({ habits, categories }: { habits: Habit[]; categories: Category[] }) {
  const [open, setOpen] = useState(false);
  const old = categories.find(isRetired);
  const n = old ? habits.filter((h) => h.categoryId === old.id).length : 0;
  if (!old || n === 0) return null;
  return (
    <section className="card retired">
      <p>
        La categoría «{old.name}» se retira. Elige a dónde {n === 1 ? 'pasa su hábito' : `pasan sus ${n} hábitos`}; mientras tanto todo sigue igual.
      </p>
      <button className="btn secondary small-btn" onClick={() => setOpen(true)}>
        Elegir
      </button>
      {open && <DissolveCategory category={old} habits={habits} categories={categories} onClose={() => setOpen(false)} />}
    </section>
  );
}

type SectionKey = 'daily' | 'periodic' | 'done';

export function HabitsScreen() {
  const habits = useHabits();
  const logs = useLogs();
  const categories = useCategories();
  const { settings } = useAppStatus();
  const nav = useNavigate();
  const today = localDay();
  const [params] = useSearchParams();
  const asked = params.get('dia');
  const [day, setDay] = useState<ISODate>(asked && /^\d{4}-\d\d-\d\d$/.test(asked) && compareDays(asked, today) <= 0 ? asked : today);

  const [open, setOpen] = useState<Record<SectionKey, boolean>>({ daily: true, periodic: true, done: true });
  const [calendar, setCalendar] = useState(false);
  // Mes que se ve en el calendario: al entrar, el del día seleccionado (hoy por defecto).
  const [month, setMonth] = useState<ISODate>(day);
  const categoryOf = useMemo(() => new Map((categories ?? []).map((c) => [c.id, c])), [categories]);

  const rows = useMemo(() => {
    if (!habits || !logs) return null;
    const active = habits.filter((h) => isActiveOn(h, day));
    return active
      .filter((h) => isDueOn(h, day))
      .map((h) => {
        const hl = logs.filter((l) => l.habitId === h.id);
        // La regla (frecuencia y objetivo) que tenía el hábito ese día.
        return { habit: habitOn(h, day), log: hl.find((l) => l.date === day), progress: progressOn(h, hl, day, today, settings.weekStartsOn) };
      });
  }, [habits, logs, day, today, settings.weekStartsOn]);

  if (!rows || !habits || !logs) return null;

  const isDone = (r: (typeof rows)[number]) => r.progress.state === 'cumplido';
  const dayBased = rows.filter((r) => isDayBased(r.habit.frequency));
  const done = rows.filter(isDone);
  const pendingDaily = dayBased.filter((r) => !isDone(r));
  const periodic = rows.filter((r) => !isDayBased(r.habit.frequency));
  // Progreso del día: solo los hábitos diarios que tocaban, igual que los círculos del calendario.
  const dayProgress = dailyCompletion(habits, logs, day, today, settings.weekStartsOn);
  const pendingPeriodic = periodic.filter((r) => !isDone(r));
  const { total, done: made } = dayProgress;
  const rate = dayProgress.rate ?? 0;
  const count = (n: number) => `${n} ${n === 1 ? 'pendiente' : 'pendientes'}`;
  const row = (r: (typeof rows)[number]): Row => ({ ...r, day, category: r.habit.categoryId ? categoryOf.get(r.habit.categoryId) : undefined });
  const fold = (key: SectionKey, title: string, info: string) => (
    <button className="fold-head" aria-expanded={open[key]} onClick={() => setOpen({ ...open, [key]: !open[key] })}>
      <span>{title}</span>
      <small>{info}</small>
      <IconDown size={18} />
    </button>
  );
  const tiles = (key: SectionKey, title: string, list: typeof rows, empty: string) => (
    <section className={`fold ${open[key] ? 'open' : ''}`}>
      {fold(key, title, count(list.length))}
      {open[key] &&
        (list.length === 0 ? (
          <p className="muted small fold-empty">{empty}</p>
        ) : (
          <ul className="tiles">
            {list.map((r) => (
              <HabitTile key={r.habit.id} {...row(r)} />
            ))}
          </ul>
        ))}
    </section>
  );
  const pick = (d: ISODate) => {
    setDay(d);
    setMonth(d);
    setCalendar(false);
  };
  const date = new Date(`${day}T12:00:00`).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' }).replace(',', '');

  return (
    <>
      <header className="home">
        <div className="home-bar">
          <button
            className="home-date"
            aria-expanded={calendar}
            aria-label={`${dayTitle(day, today)}. ${calendar ? 'Cerrar' : 'Abrir'} el calendario`}
            onClick={() => {
              setMonth(day);
              setCalendar(!calendar);
            }}
          >
            {date.charAt(0).toUpperCase() + date.slice(1)}
            <IconDown size={18} />
          </button>
          <WalletPill />
          <button className="home-add" onClick={() => nav('/habitos/nuevo')} aria-label="Nuevo hábito">
            <IconPlus size={26} />
          </button>
        </div>
        <div className="home-hero">
          <h1>{headline(day, today, total - made, total)}</h1>
          <HomePet />
        </div>
      </header>

      <div className="home-sheet">
        {calendar ? (
          <MonthDots month={month} day={day} today={today} weekStartsOn={settings.weekStartsOn} habits={habits} logs={logs} onMonth={setMonth} onSelect={pick} />
        ) : (
          <WeekRings day={day} today={today} weekStartsOn={settings.weekStartsOn} habits={habits} logs={logs} onSelect={pick} />
        )}
        {day !== today && (
          <p className="home-past">
            <span>Estás corrigiendo los registros de {dayTitle(day, today).toLowerCase()}.</span>
            <button className="btn link" onClick={() => pick(today)}>
              Volver a hoy
            </button>
          </p>
        )}

        <section className="card soft day-card" aria-label="Progreso del día">
          <div>
            <h2>Hábitos del día</h2>
            {total === 0 ? (
              <p>Sin hábitos diarios programados</p>
            ) : (
              <p className="big-number">
                <strong>{made}</strong> de {total}
              </p>
            )}
          </div>
          <Ring value={rate} size={108} width={8}>
            {dayProgress.rate === 100 ? <IconCheck size={34} /> : dayProgress.rate === null ? '' : `${rate}%`}
          </Ring>
        </section>

        <RetiredCategory habits={habits} categories={categories ?? []} />

        {habits.filter((h) => !h.archivedAt).length === 0 && (
          <section className="card empty">
            <p>Todavía no tienes hábitos. Crea el primero con el botón + de arriba.</p>
          </section>
        )}

        {dayBased.length > 0 && tiles('daily', 'Diarios', pendingDaily, 'Nada pendiente del día.')}
        {periodic.length > 0 && tiles('periodic', 'Semanales y mensuales', pendingPeriodic, 'Nada pendiente en este periodo.')}
        {rows.length > 0 && (
          <section className={`card done-card fold ${open.done ? 'open' : ''}`}>
            {fold('done', 'Completados', String(done.length))}
            {open.done &&
              (done.length === 0 ? (
                <p className="muted small">Aún no has completado ninguno en este periodo.</p>
              ) : (
                <ul>
                  {done.map((r) => (
                    <DoneRow key={r.habit.id} {...row(r)} />
                  ))}
                </ul>
              ))}
          </section>
        )}

        <p className="center">
          <Link className="btn link" to="/habitos/todos">
            Ver todos mis hábitos
          </Link>
        </p>
      </div>
    </>
  );
}
