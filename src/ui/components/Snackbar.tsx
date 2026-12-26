// Aviso breve sobre la barra de secciones. No tapa los controles: solo se puede tocar «Deshacer».
import { useEffect, useState } from 'react';
import { LEVELS } from '../../core/game/config/economy';
import { useAppStatus } from '../appStatus';
import { snackCredits, useSnack, type Snack } from '../snackbar';
import { IconCoin } from './Icons';

const signed = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}`;

export function Snackbar() {
  const { lastReward, lastSavedAt } = useAppStatus();
  const snack = useSnack();
  // Se conserva el último para que el texto no desaparezca antes de terminar de desvanecerse.
  const [last, setLast] = useState<Snack | null>(null);
  useEffect(() => {
    if (snack) setLast(snack);
  }, [snack]);

  useEffect(() => {
    if (!lastReward) return;
    const { credits, xp, bonus, first, periods, limited } = lastReward;
    const period = periods[0];
    if (first) snackCredits(credits, 'Créditos de bienvenida', xp > 0 ? `Y ${xp} de experiencia por tu historial` : undefined);
    else if (period) {
      const level = LEVELS.find((l) => l.level === period.level)!.name.toLowerCase();
      snackCredits(credits, period.kind === 'week' ? `Semana ${level}` : `Mes: constancia ${level}`, `${period.rate} % de cumplimiento`);
    } else if (credits !== 0 || limited)
      snackCredits(credits, 'Créditos', limited ? 'Límite de créditos del día' : credits > 0 && bonus > 0 ? `Constancia +${bonus} %` : undefined);
  }, [lastReward]);

  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!lastSavedAt) return;
    setSaved(true);
    const t = setTimeout(() => setSaved(false), 1400);
    return () => clearTimeout(t);
  }, [lastSavedAt]);

  const s = snack ?? last;
  return (
    <>
      <div className={`snack ${snack ? 'show' : ''}`} role="status">
        {s && (
          <>
            <span className="snack-text">
              <strong>{s.text}</strong>
              {s.detail && <small>{s.detail}</small>}
            </span>
            {s.credits !== undefined && (
              <span className="snack-credits" aria-label={`${signed(s.credits)} créditos`}>
                {signed(s.credits)} <IconCoin size={15} />
              </span>
            )}
            {s.undo && (
              <button onClick={s.undo} disabled={!snack}>
                Deshacer
              </button>
            )}
          </>
        )}
      </div>
      <div className={`saved-pill ${saved && !snack ? 'show' : ''}`} aria-hidden="true">
        Guardado
      </div>
    </>
  );
}
