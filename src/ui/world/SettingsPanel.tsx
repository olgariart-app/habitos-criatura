// Ajustes de Mi mundo: cómo se mira la habitación y una ayuda breve.
import { Link } from 'react-router';
import { Panel } from './Panel';

export type WorldView = 'seguir' | 'amplia';

export function SettingsPanel({ view, onView, onClose }: { view: WorldView; onView: (v: WorldView) => void; onClose: () => void }) {
  return (
    <Panel title="Ajustes" onClose={onClose}>
      <div className="w-toggle">
        <strong>Cámara</strong>
        <div className="segmented">
          <button type="button" className={view === 'seguir' ? 'on' : ''} aria-pressed={view === 'seguir'} onClick={() => onView('seguir')}>
            Cercana
          </button>
          <button type="button" className={view === 'amplia' ? 'on' : ''} aria-pressed={view === 'amplia'} onClick={() => onView('amplia')}>
            Amplia
          </button>
        </div>
      </div>
      <ul className="w-help">
        <li>
          <strong>Acariciar</strong> Pasa el dedo por encima de la mascota.
        </li>
        <li>
          <strong>Llamar</strong> Toca el suelo y la mascota elegida irá hasta ahí.
        </li>
        <li>
          <strong>Mirar alrededor</strong> Arrastra el dedo por la habitación.
        </li>
        <li>
          <strong>Bienestar</strong> Baja despacio con las horas y se recupera comiendo. Tus mascotas nunca se van ni pierden nada, y siempre hay una ración gratuita si la necesitan.
        </li>
      </ul>
      <Link to="/perfil/progreso" className="btn secondary block-btn">
        Créditos y grados
      </Link>
    </Panel>
  );
}
