// Saldo de créditos y grado, en la cabecera de Hábitos y en Mi mundo.
import { Link } from 'react-router';
import { gradeFor } from '../../core/game/wallet';
import { useWallet } from '../../data/game/walletRepo';
import { IconCoin } from './Icons';

export const num = (n: number) => n.toLocaleString('es-ES');

export function WalletPill() {
  const w = useWallet();
  if (!w) return null;
  const g = gradeFor(w.xp);
  return (
    <Link to="/perfil/progreso" className="wallet-pill" aria-label={`${num(w.credits)} créditos, grado ${g.current.roman}, ${g.current.name}`}>
      <span className="coin">
        <IconCoin size={17} />
      </span>
      <strong>{num(w.credits)}</strong>
      <span className="grade-chip">{g.current.roman}</span>
    </Link>
  );
}
