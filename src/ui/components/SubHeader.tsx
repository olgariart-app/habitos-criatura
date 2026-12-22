// Cabecera de los submenús de Perfil, con vuelta a Perfil.
import { useNavigate } from 'react-router';
import { IconLeft } from './Icons';

export function SubHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const nav = useNavigate();
  return (
    <header className="screen-header with-back">
      <button className="back" onClick={() => nav('/perfil')}>
        <IconLeft size={18} /> Perfil
      </button>
      <h1>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
    </header>
  );
}
