// Iconos de la app: un solo estilo (trazo redondeado de 1,8 y un relleno suave del mismo color).
// Cada icono es una lista de trazos y, opcionalmente, las formas que llevan relleno.
import type { ReactNode } from 'react';

type Props = { size?: number; className?: string };

function icon(strokes: ReactNode, soft?: ReactNode, strokeWidth = 1.8) {
  return function Icon({ size = 24, className = '' }: Props) {
    return (
      <svg
        className={`icon ${className}`}
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {soft && (
          <g fill="currentColor" stroke="none" opacity="0.2">
            {soft}
          </g>
        )}
        {strokes}
      </svg>
    );
  };
}

// --- Secciones ------------------------------------------------------------------
const square = <rect x="3.5" y="3.5" width="17" height="17" rx="5.5" />;
export const IconHabits = icon(
  <>
    {square}
    <path d="M8.2 12.3l2.6 2.6 5-5.4" />
  </>,
  square,
);
const paw = <path d="M12 12.2c-2.9 0-5.2 2.6-5.2 4.9 0 1.6 1.2 2.4 2.6 2.4 1 0 1.7-.5 2.6-.5s1.6.5 2.6.5c1.4 0 2.6-.8 2.6-2.4 0-2.3-2.3-4.9-5.2-4.9z" />;
const toes = (
  <>
    <ellipse cx="9.2" cy="6.6" rx="1.7" ry="2.3" />
    <ellipse cx="14.8" cy="6.6" rx="1.7" ry="2.3" />
    <ellipse cx="4.9" cy="11" rx="1.5" ry="2" />
    <ellipse cx="19.1" cy="11" rx="1.5" ry="2" />
  </>
);
export const IconWorld = icon(
  <>
    {paw}
    {toes}
  </>,
  <>
    {paw}
    {toes}
  </>,
);
const columns = (
  <>
    <rect x="3.8" y="11.5" width="4.2" height="8.5" rx="1.8" />
    <rect x="9.9" y="4" width="4.2" height="16" rx="1.8" />
    <rect x="16" y="8.5" width="4.2" height="11.5" rx="1.8" />
  </>
);
export const IconStats = icon(columns, columns);
const bust = (
  <>
    <circle cx="12" cy="8.2" r="4" />
    <path d="M4.5 20c.8-3.7 3.8-5.6 7.5-5.6s6.7 1.9 7.5 5.6z" />
  </>
);
export const IconProfile = icon(bust, bust);
export const IconUser = IconProfile;

// --- Perfil ----------------------------------------------------------------------
const tag = <path d="M4 12.4V6a2 2 0 0 1 2-2h6.4a2 2 0 0 1 1.4.6l5.6 5.6a2 2 0 0 1 0 2.8l-6.4 6.4a2 2 0 0 1-2.8 0l-5.6-5.6a2 2 0 0 1-.6-1.4z" />;
export const IconTags = icon(
  <>
    {tag}
    <circle cx="8.5" cy="8.5" r="1.2" />
  </>,
  tag,
);
const bell = <path d="M6.3 16.6V11a5.7 5.7 0 0 1 11.4 0v5.6l1.4 1.4H4.9z" />;
export const IconBell = icon(
  <>
    {bell}
    <path d="M10 21a2.4 2.4 0 0 0 4 0" />
  </>,
  bell,
);
export const IconData = icon(
  <>
    <ellipse cx="12" cy="6" rx="7.2" ry="2.8" />
    <path d="M4.8 6v6c0 1.5 3.2 2.8 7.2 2.8s7.2-1.3 7.2-2.8V6" />
    <path d="M4.8 12v6c0 1.5 3.2 2.8 7.2 2.8s7.2-1.3 7.2-2.8v-6" />
  </>,
  <path d="M4.8 6v12c0 1.5 3.2 2.8 7.2 2.8s7.2-1.3 7.2-2.8V6c0 1.5-3.2 2.8-7.2 2.8S4.8 7.5 4.8 6z" />,
);
const palette = <path d="M12 3.8a8.2 8.2 0 1 0 0 16.4c1.2 0 1.9-.8 1.9-1.8 0-1.2-1-1.6-1-2.6 0-.9.7-1.6 1.7-1.6h2.6a3 3 0 0 0 3-3c0-4.2-3.7-7.4-8.2-7.4z" />;
export const IconPalette = icon(
  <>
    {palette}
    <path d="M7.8 11.4h.01M10.6 7.8h.01M15 8h.01" strokeWidth="2.4" />
  </>,
  palette,
);

// --- Acciones ----------------------------------------------------------------------
export const IconPlus = icon(<path d="M12 5v14M5 12h14" />, undefined, 2.4);
export const IconMinus = icon(<path d="M6 12h12" />, undefined, 2.4);
export const IconCheck = icon(<path d="M5.5 12.8l4.3 4.2 8.7-9.6" />, undefined, 2.8);
export const IconClose = icon(<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />, undefined, 2.2);
export const IconLeft = icon(<path d="M14.5 5.5L8 12l6.5 6.5" />, undefined, 2.2);
export const IconRight = icon(<path d="M9.5 5.5L16 12l-6.5 6.5" />, undefined, 2.2);
export const IconDown = icon(<path d="M5.5 9.5L12 16l6.5-6.5" />, undefined, 2.2);
export const IconDone = icon(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M8.3 12.3l2.5 2.5 4.9-5.3" />
  </>,
  <circle cx="12" cy="12" r="8.5" />,
);
export const IconPending = icon(<circle cx="12" cy="12" r="8.5" />);

// --- Categorías de hábitos -----------------------------------------------------------
const heart = <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" />;
const IconHealth = icon(
  <>
    {heart}
    <path d="M7.6 12.2h2.2l1.4-2.4 1.8 4.2 1.2-1.8h2.2" strokeWidth="1.6" />
  </>,
  heart,
);
const IconSport = icon(
  <>
    <path d="M8 12h8" />
    <rect x="5" y="7" width="3.2" height="10" rx="1.5" />
    <rect x="15.8" y="7" width="3.2" height="10" rx="1.5" />
    <path d="M2.8 10v4M21.2 10v4" />
  </>,
  <>
    <rect x="5" y="7" width="3.2" height="10" rx="1.5" />
    <rect x="15.8" y="7" width="3.2" height="10" rx="1.5" />
  </>,
);
const book = <path d="M12 6.8C10.2 5.4 7.6 4.9 4.2 5v13c3.4-.1 6 .4 7.8 1.8 1.8-1.4 4.4-1.9 7.8-1.8V5c-3.4-.1-6 .4-7.8 1.8z" />;
const IconLearn = icon(
  <>
    {book}
    <path d="M12 6.8v13" />
  </>,
  book,
);
const caseShape = <rect x="3.8" y="7.8" width="16.4" height="11.8" rx="3" />;
const IconWork = icon(
  <>
    {caseShape}
    <path d="M9 7.8V6.4A1.9 1.9 0 0 1 10.9 4.5h2.2A1.9 1.9 0 0 1 15 6.4v1.4M3.8 12.6h16.4M12 12v1.6" />
  </>,
  caseShape,
);
const spark = <path d="M12 3.8l1.9 5.1a2 2 0 0 0 1.2 1.2l5.1 1.9-5.1 1.9a2 2 0 0 0-1.2 1.2L12 20.2l-1.9-5.1a2 2 0 0 0-1.2-1.2L3.8 12l5.1-1.9a2 2 0 0 0 1.2-1.2z" />;
export const IconSpark = icon(spark, spark);
const house = <path d="M4.2 11.3L12 4.5l7.8 6.8V18a2 2 0 0 1-2 2H6.2a2 2 0 0 1-2-2z" />;
const IconHome = icon(
  <>
    {house}
    <path d="M9.8 20v-4.5h4.4V20" />
  </>,
  house,
);
const leaf = <path d="M5 19c-1.5-8 3.5-14 14.5-14C20 15 14.5 20.5 7.5 18.5" />;
export const IconLeaf = icon(
  <>
    {leaf}
    <path d="M4.5 20.5C6.5 15.5 10 12 14 10.2" />
  </>,
  leaf,
);
const target = <circle cx="12" cy="12" r="8.2" />;
const IconGoal = icon(
  <>
    {target}
    <circle cx="12" cy="12" r="3.6" />
  </>,
  target,
);

const CATEGORY_ICONS: [RegExp, typeof IconGoal][] = [
  [/salud|medic|sueño|comida|nutri/i, IconHealth],
  [/deport|ejerc|gim|entren/i, IconSport],
  [/aprend|estud|lect|leer|idiom/i, IconLearn],
  [/trabaj|laboral|negocio|finan/i, IconWork],
  [/creativ|arte|músic|music|dibuj/i, IconSpark],
  [/hogar|casa|famil/i, IconHome],
  [/bienest|medit|relax|calma|natur/i, IconLeaf],
];

/** Icono de una categoría según su nombre; las que no se reconocen llevan una diana. */
export function CategoryIcon({ name, size = 20 }: { name?: string; size?: number }) {
  const Found = CATEGORY_ICONS.find(([re]) => name && re.test(name))?.[1] ?? IconGoal;
  return <Found size={size} />;
}

// --- Economía ------------------------------------------------------------------------
export const IconCoin = icon(<path d="M12 5.5l1.7 4.1 4.4.4-3.3 2.9 1 4.3L12 14.9l-3.8 2.3 1-4.3L5.9 10l4.4-.4z" />, <path d="M12 5.5l1.7 4.1 4.4.4-3.3 2.9 1 4.3L12 14.9l-3.8 2.3 1-4.3L5.9 10l4.4-.4z" />);
export const IconLock = icon(
  <>
    <rect x="5" y="10.5" width="14" height="9.5" rx="3" />
    <path d="M8.3 10.5V8a3.7 3.7 0 0 1 7.4 0v2.5" />
  </>,
  <rect x="5" y="10.5" width="14" height="9.5" rx="3" />,
);
