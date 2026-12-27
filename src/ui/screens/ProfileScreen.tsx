// Perfil: centro de configuración. Una pantalla principal compacta con cinco secciones
// y un submenú para cada una.
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { DEFAULT_REMINDER_DAYS } from '../../core/backup/reminder';
import type { Category } from '../../core/types';
import { getDB } from '../../data/db';
import { useCategories, useHabits } from '../../data/habitsRepo';
import { CategoryCard, CategoryEditor, DissolveCategory, NewCategoryCard } from '../components/Categories';
import { COLORS, setSetting, type AppColor, type Theme } from '../../data/settingsRepo';
import { APP_VERSION, BUILD_TIME, useAppStatus } from '../appStatus';
import { IconBell, IconData, IconPalette, IconRight, IconTags, IconUser } from '../components/Icons';
import { SubHeader } from '../components/SubHeader';
import { ScreenHeader } from './Placeholders';
import { GradeCard } from './ProgressScreen';

const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

function MenuRow({ to, icon, title, desc }: { to: string; icon: ReactNode; title: string; desc: string }) {
  return (
    <li>
      <Link to={to} className="menu-row">
        <span className="menu-icon">{icon}</span>
        <span className="menu-text">
          <strong>{title}</strong>
          <small>{desc}</small>
        </span>
        <IconRight size={18} className="menu-go" />
      </Link>
    </li>
  );
}

export function ProfileScreen() {
  const s = useAppStatus();
  const categories = useCategories();
  const name = s.settings.userName;
  return (
    <>
      <ScreenHeader title="Perfil" subtitle={name ? `Hola, ${name}` : undefined} />
      <Link to="/perfil/progreso" className="grade-card-link" aria-label="Créditos y grados">
        <GradeCard />
      </Link>
      <ul className="menu card">
        <MenuRow to="/perfil/cuenta" icon={<IconUser />} title="Mi perfil" desc="Nombre y día de inicio de la semana" />
        <MenuRow
          to="/perfil/habitos"
          icon={<IconTags />}
          title="Categorías"
          desc={`Categorías y colores${categories ? ` · ${categories.length}` : ''}`}
        />
        <MenuRow to="/perfil/notificaciones" icon={<IconBell />} title="Notificaciones" desc="Aviso de copia de seguridad" />
        <MenuRow
          to="/perfil/datos"
          icon={<IconData />}
          title="Datos y copias de seguridad"
          desc={s.lastExportAt ? `Última copia: ${fmtDateTime(s.lastExportAt)}` : 'Aún no has exportado ninguna copia'}
        />
        <MenuRow to="/perfil/apariencia" icon={<IconPalette />} title="Apariencia" desc="Color de la app, claro u oscuro" />
      </ul>
      {s.backupDue && (
        <p className="muted small center">
          <Link to="/perfil/datos" className="warn">
            Toca hacer una copia de seguridad
          </Link>
        </p>
      )}
      <p className="muted small center version">
        Versión {APP_VERSION} · {fmtDateTime(BUILD_TIME)}
      </p>
    </>
  );
}

// --- A. Mi perfil ---------------------------------------------------------------

export function ProfileAccountScreen() {
  const s = useAppStatus();
  const db = getDB();
  const [name, setName] = useState('');
  useEffect(() => {
    if (s.loaded) setName(s.settings.userName);
  }, [s.loaded, s.settings.userName]);
  return (
    <>
      <SubHeader title="Mi perfil" />
      <section className="card">
        <label className="field">
          <span>Nombre</span>
          <input
            value={name}
            placeholder="Cómo quieres que te llame la app"
            onChange={(e) => setName(e.target.value)}
            onBlur={() => name.trim() !== s.settings.userName && void setSetting(db, 'userName', name.trim())}
          />
        </label>
        <label className="field inline">
          <span>La semana empieza el</span>
          <select value={s.settings.weekStartsOn} onChange={(e) => void setSetting(db, 'weekStartsOn', Number(e.target.value) as 1 | 7)}>
            <option value={1}>lunes</option>
            <option value={7}>domingo</option>
          </select>
        </label>
        <p className="muted small">El día de inicio se usa en la tira semanal, las estadísticas semanales y las rachas.</p>
      </section>
    </>
  );
}

// --- B. Configuración de hábitos --------------------------------------------------

export function ProfileHabitsScreen() {
  const categories = useCategories();
  const habits = useHabits();
  const [editing, setEditing] = useState<Category | 'new' | null>(null);
  const [toDelete, setToDelete] = useState<Category | null>(null);
  if (!categories || !habits) return null;
  // Se cuentan todos los hábitos de la categoría (también archivados o en pausa), porque se reasignan todos.
  const countOf = (id: string) => habits.filter((h) => h.categoryId === id).length;

  return (
    <>
      <SubHeader title="Categorías" />
      <p className="muted">Toca una para cambiar su nombre, icono o color, o para borrarla.</p>
      <div className="cat-grid">
        {categories.map((c) => {
          const n = countOf(c.id);
          return <CategoryCard key={c.id} category={c} detail={`${n} ${n === 1 ? 'hábito' : 'hábitos'}`} onClick={() => setEditing(c)} />;
        })}
        <NewCategoryCard onClick={() => setEditing('new')} />
      </div>
      {editing && (
        <CategoryEditor
          category={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
          onDelete={
            editing === 'new'
              ? undefined
              : () => {
                  setToDelete(editing);
                  setEditing(null);
                }
          }
        />
      )}
      {toDelete && <DissolveCategory category={toDelete} habits={habits} categories={categories} onClose={() => setToDelete(null)} />}
    </>
  );
}

// --- C. Notificaciones --------------------------------------------------------------

export function ProfileNotificationsScreen() {
  const s = useAppStatus();
  return (
    <>
      <SubHeader title="Notificaciones" />
      <section className="card">
        <h2>Aviso de copia de seguridad</h2>
        <p className="muted small">Cuando pasan los días elegidos sin exportar una copia, al abrir la app aparece un aviso arriba.</p>
        <div className="kv">
          <span>Avisarme cada</span>
          <strong>{s.settings.backupReminderDays ?? DEFAULT_REMINDER_DAYS} días</strong>
        </div>
        <Link className="btn secondary block-btn" to="/perfil/datos">
          Cambiarlo en Datos y copias
        </Link>
      </section>

      <section className="card">
        <h2>Recordatorios de hábitos</h2>
        <p className="muted small">
          Por ahora no hay recordatorios a una hora concreta. Una app web instalada en el iPhone no puede programar avisos en el propio teléfono; solo podría
          recibirlos desde un servidor externo, y preferimos que tus datos no salgan del iPhone.
        </p>
        <p className="muted small">Si más adelante los quieres, la opción sin servidor es crear una automatización con la app Atajos de Apple.</p>
      </section>
    </>
  );
}

// --- E. Apariencia ----------------------------------------------------------------

const THEMES: { id: Theme; name: string }[] = [
  { id: 'auto', name: 'Automático' },
  { id: 'claro', name: 'Claro' },
  { id: 'oscuro', name: 'Oscuro' },
];

const COLOR_NAMES: Record<AppColor, string> = { verde: 'Verde', azul: 'Azul', violeta: 'Violeta', malva: 'Malva', arcilla: 'Arcilla', grafito: 'Grafito' };

/** Miniatura de la app con un color y un modo: usa los mismos tonos que la app de verdad. */
function Mini({ color, dark }: { color: AppColor; dark: boolean }) {
  return (
    <span className="mini" data-color={color} data-theme={dark ? 'oscuro' : 'claro'}>
      <i />
      <i />
      <i />
    </span>
  );
}

export function ProfileAppearanceScreen() {
  const { settings } = useAppStatus();
  const dark = document.documentElement.dataset.theme === 'oscuro';
  return (
    <>
      <SubHeader title="Apariencia" />
      <section className="card">
        <h2>Color</h2>
        <div className="looks" role="radiogroup" aria-label="Color">
          {COLORS.map((c) => (
            <button key={c} role="radio" aria-checked={settings.color === c} className={`look ${settings.color === c ? 'on' : ''}`} onClick={() => void setSetting(getDB(), 'color', c)}>
              <Mini color={c} dark={dark} />
              {COLOR_NAMES[c]}
            </button>
          ))}
        </div>
      </section>
      <section className="card">
        <h2>Claro u oscuro</h2>
        <div className="looks" role="radiogroup" aria-label="Claro u oscuro">
          {THEMES.map((t) => (
            <button key={t.id} role="radio" aria-checked={settings.theme === t.id} className={`look ${settings.theme === t.id ? 'on' : ''}`} onClick={() => void setSetting(getDB(), 'theme', t.id)}>
              <span className="mini-pair">
                {t.id !== 'oscuro' && <Mini color={settings.color} dark={false} />}
                {t.id !== 'claro' && <Mini color={settings.color} dark />}
              </span>
              {t.name}
            </button>
          ))}
        </div>
        <p className="muted small">En automático, la app cambia a la vez que el modo claro u oscuro del iPhone.</p>
      </section>
    </>
  );
}
