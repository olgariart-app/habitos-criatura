// Progreso: grado, créditos y cómo se consiguen. Todos los valores salen de la configuración.
import { DIFFICULTIES, DIFFICULTY, GRADES, STREAK_BONUS } from '../../core/game/config/economy';
import { gradeFor } from '../../core/game/wallet';
import { useWallet } from '../../data/game/walletRepo';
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

export function ProgressScreen() {
  const w = useWallet();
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

      <section className="card">
        <h2>Créditos por hábito completado</h2>
        <p className="muted small">Según la dificultad que elijas en cada hábito. La experiencia es la misma cantidad, sin bonificación.</p>
        <div className="credit-table">
          {DIFFICULTIES.map((d) => (
            <div key={d}>
              <span>{DIFFICULTY[d].name}</span>
              <strong>
                <IconCoin size={16} /> {DIFFICULTY[d].credits}
              </strong>
            </div>
          ))}
        </div>
        <h3 className="sub">Bonificación por racha</h3>
        <div className="bonus-row">
          {STREAK_BONUS.map((b) => (
            <div key={b.from}>
              <strong>+{b.percent} %</strong>
              <small>{b.from} seguidos</small>
            </div>
          ))}
        </div>
        <p className="muted small">
          La racha se cuenta en la frecuencia de cada hábito: días, semanas o meses cumplidos. Si se corta, solo cambia la bonificación de los siguientes.
        </p>
      </section>
    </>
  );
}
