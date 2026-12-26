// Progreso: grado, créditos y cómo se consiguen. Todos los valores salen de la configuración.
import { Fragment } from 'react';
import { DAILY_LIMIT, DIFFICULTIES, DIFFICULTY, FREQUENCY, GRADES, LEVELS, STREAK_BONUS } from '../../core/game/config/economy';
import { gradeFor, type PeriodBonus } from '../../core/game/wallet';
import { usePeriodBonuses, useWallet } from '../../data/game/walletRepo';
import { IconCoin, IconDone, IconLock } from '../components/Icons';
import { SubHeader } from '../components/SubHeader';
import { num } from '../components/WalletPill';

export function GradeCard() {
  const w = useWallet();
  if (!w) return null;
  const g = gradeFor(w.xp);
  return (
    <section className="card grade-card">
      <span className="grade-badge">{g.current.roman}</span>
      <div className="grade-main">
        <strong>{g.current.name}</strong>
        <span className="bar">
          <span style={{ width: `${Math.round(g.ratio * 100)}%` }} />
        </span>
        <small className="muted">{g.next ? `Faltan ${num(g.missing)} de experiencia para ${g.next.name}` : `${num(w.xp)} de experiencia`}</small>
      </div>
    </section>
  );
}

function periodTitle(b: PeriodBonus): string {
  const f = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00`).toLocaleDateString('es-ES', o);
  if (b.kind === 'month') return f(b.start, { month: 'long', year: 'numeric' }).replace(/^./, (c) => c.toUpperCase());
  return `Semana del ${f(b.start, { day: 'numeric', month: 'long' })}`;
}

export function ProgressScreen() {
  const w = useWallet();
  const bonuses = usePeriodBonuses();
  if (!w) return null;
  const g = gradeFor(w.xp);
  return (
    <>
      <SubHeader title="Créditos y grados" />
      <GradeCard />
      <section className="card stat-pair">
        <div>
          <strong>{num(w.credits)}</strong>
          <span>créditos disponibles</span>
        </div>
        <div>
          <strong>{num(w.xp)}</strong>
          <span>experiencia total</span>
        </div>
      </section>
      {w.owed > 0 && (
        <p className="muted small">
          Desmarcaste un hábito cuyos créditos ya habías usado: los próximos {num(w.owed)} créditos compensarán esa corrección.
        </p>
      )}

      <section className="card">
        <h2>Grados</h2>
        <p className="muted small">Se alcanzan con la experiencia de tus hábitos y desbloquean productos de la tienda, que se compran con créditos.</p>
        <ul className="plain-list">
          {GRADES.map((x) => {
            const reached = w.xp >= x.xp;
            return (
              <li key={x.grade} className={`grade-row ${reached ? '' : 'locked'}`}>
                <span className="grade-chip big">{x.roman}</span>
                <span className="menu-text">
                  <strong>{x.name}</strong>
                  <small>{x.unlocks}</small>
                </span>
                {reached ? (
                  <IconDone size={20} className={x.grade === g.current.grade ? 'state-ico on' : 'state-ico'} />
                ) : (
                  <span className="lock">
                    <IconLock size={16} /> {num(x.xp)}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {bonuses && bonuses.length > 0 && (
        <section className="card">
          <h2>Tus últimos resultados</h2>
          <ul className="plain-list results">
            {bonuses.slice(0, 6).map((b) => (
              <li key={`${b.kind}${b.start}`}>
                <span>
                  <strong>{periodTitle(b)}</strong>
                  <small>
                    {b.rate} % de cumplimiento{b.level && ` · ${LEVELS.find((l) => l.level === b.level)!.name}`}
                  </small>
                </span>
                <span className="credit-inline">
                  {b.credits > 0 ? `+${b.credits}` : '—'} {b.credits > 0 && <IconCoin size={15} />}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card">
        <h2>Cómo se ganan los créditos</h2>
        <p className="muted small">Cada vez que completas un hábito, según lo que te cuesta. Este es el valor de un hábito diario:</p>
        <div className="credit-table">
          {DIFFICULTIES.map((d) => (
            <div key={d}>
              <span>{DIFFICULTY[d].name}</span>
              <strong>
                {DIFFICULTY[d].credits} <IconCoin size={15} />
              </strong>
            </div>
          ))}
        </div>

        <h3 className="sub">Frecuencia</h3>
        <p className="muted small">Lo que se hace menos a menudo vale más cada vez.</p>
        <div className="credit-table">
          {FREQUENCY.slice(1).map((f) => (
            <div key={f.from}>
              <span>{f.name}</span>
              <strong>× {f.factor.toLocaleString('es-ES')}</strong>
            </div>
          ))}
        </div>

        <h3 className="sub">Constancia</h3>
        <p className="muted small">Cumplir varias veces seguidas suma un extra. Si se corta no pierdes nada: solo vuelve a empezar la cuenta.</p>
        <div className="credit-table">
          {STREAK_BONUS.dias.map((b, i) => (
            <div key={b.percent}>
              <span>
                {b.from} días, {STREAK_BONUS.semanas[i].from} semanas o {STREAK_BONUS.meses[i].from} meses
              </span>
              <strong>+{b.percent} %</strong>
            </div>
          ))}
        </div>

        <h3 className="sub">Límite del día</h3>
        <p className="muted small">
          Los primeros {DAILY_LIMIT.full} créditos de cada día cuentan enteros; a partir de ahí, la mitad, hasta {DAILY_LIMIT.max}. Tus hábitos siguen contando siempre en las
          estadísticas.
        </p>
      </section>

      <section className="card">
        <h2>Resultado de la semana y del mes</h2>
        <p className="muted small">Al terminar recibes un extra sobre los créditos ganados en ese periodo, según tu cumplimiento. Por debajo del {LEVELS[0].rate} % no se resta nada.</p>
        <div className="level-table">
          <span />
          <small>Cumplimiento</small>
          <small>Semana</small>
          <small>Mes</small>
          {LEVELS.map((l) => (
            <Fragment key={l.level}>
              <strong>{l.name}</strong>
              <span>desde {l.rate} %</span>
              <span>+{l.week} %</span>
              <span>+{l.month} %</span>
            </Fragment>
          ))}
        </div>
      </section>
    </>
  );
}
