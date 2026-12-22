// Aviso de recompensa al completar (o desmarcar) un hábito. Sustituye al de «Guardado».
import { useEffect, useState } from 'react';
import { useAppStatus } from '../appStatus';
import { IconCoin } from './Icons';

export function RewardToast() {
  const { lastReward } = useAppStatus();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!lastReward) return;
    setVisible(true);
    const t = setTimeout(() => setVisible(false), lastReward.first ? 4500 : 2200);
    return () => clearTimeout(t);
  }, [lastReward]);
  if (!lastReward) return null;
  const { credits, xp, bonus, first } = lastReward;
  const up = first || credits > 0 || (credits === 0 && xp > 0);
  const sign = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;
  const title = first ? `${credits} créditos de bienvenida` : credits !== 0 ? `${sign(credits)} créditos` : `${sign(xp)} de experiencia`;
  const detail = first
    ? xp > 0
      ? `Y ${xp} de experiencia por tu historial`
      : 'Completa hábitos para conseguir más'
    : bonus > 0
      ? `Incluye un ${bonus} % por tu racha`
      : up && credits !== 0
        ? `+${xp} de experiencia`
        : null;
  return (
    <div className={`reward-toast ${visible ? 'show' : ''} ${up ? 'up' : ''}`} aria-live="polite">
      <span className="coin">
        <IconCoin size={20} />
      </span>
      <span>
        <strong>{title}</strong>
        {detail && <small>{detail}</small>}
      </span>
    </div>
  );
}
