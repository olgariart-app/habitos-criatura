// Iconos de la app: un solo estilo (trazo redondeado de 1,8 y un relleno suave del mismo color).
// Cada icono es una lista de trazos y, opcionalmente, las formas que llevan relleno.
import type { ReactNode } from 'react';
import type { CategoryIconId } from '../../core/habits/categories';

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

// Versiones macizas para la barra de secciones
const solid = (d: ReactNode) =>
  function Icon({ size = 24, className = '' }: Props) {
    return (
      <svg className={`icon ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        {d}
      </svg>
    );
  };
export const TabHabits = solid(
  <>
    <mask id="tab-check">
      <rect width="24" height="24" fill="#fff" />
      <path d="M7.8 12.4l2.9 2.8 5.5-6" fill="none" stroke="#000" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </mask>
    <circle cx="12" cy="12" r="9.6" mask="url(#tab-check)" />
  </>,
);
export const TabWorld = solid(
  <g stroke="currentColor" strokeWidth="1.2">
    {paw}
    {toes}
  </g>,
);
export const TabStats = solid(columns);
export const TabProfile = solid(bust);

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

const drop = <path d="M12 3.8c3.6 4.2 5.8 7.200 5.800 10.200a5.800 5.800 0 0 1-11.600 0c0-3 2.200-6 5.800-10.200z" />;
const IconDrop = icon(drop, drop);
const IconFood = icon(<path d="M7 4v5.500M4.500 4v3.500a2.500 2.500 0 0 0 5 0V4M7 10v10M16.500 20v-6M16.500 14c-1.900 0-2.900-1.800-2.900-4.700S14.800 4 16.500 4z" />);
const IconMusic = icon(
  <>
    <path d="M9.500 17V6l9-1.800v10.600" />
    <circle cx="7.200" cy="17" r="2.300" />
    <circle cx="16.200" cy="14.800" r="2.300" />
  </>,
);
const banknote = <rect x="3.500" y="6.500" width="17" height="11" rx="2.500" />;
const IconMoney = icon(
  <>
    {banknote}
    <circle cx="12" cy="12" r="2.500" />
    <path d="M6.500 9.500v.01M17.500 14.500v.01" strokeWidth="2.200" />
  </>,
  banknote,
);
const IconPeople = icon(
  <>
    <circle cx="9" cy="8.500" r="3.200" />
    <path d="M3.500 19c.5-3.200 2.700-5 5.500-5s5 1.800 5.500 5M15.200 5.700a3.200 3.200 0 0 1 0 5.600M17 14.300c2 .6 3.200 2.300 3.500 4.700" />
  </>,
);
const bubble = <path d="M4 7a2.500 2.500 0 0 1 2.500-2.500h11A2.500 2.500 0 0 1 20 7v7a2.500 2.500 0 0 1-2.500 2.500H11L7 20v-3.500h-.5A2.500 2.500 0 0 1 4 14z" />;
const IconTalk = icon(
  <>
    {bubble}
    <path d="M8 9h8M8 12.300h5" />
  </>,
  bubble,
);
const IconSun = icon(
  <>
    <circle cx="12" cy="12" r="3.800" />
    <path d="M12 3.500v1.700M12 18.800v1.700M3.500 12h1.700M18.800 12h1.700M6 6l1.200 1.200M16.800 16.800L18 18M18 6l-1.200 1.200M7.200 16.800L6 18" />
  </>,
  <circle cx="12" cy="12" r="3.800" />,
);
const plane = <path d="M20 4L3.800 10.500l6.200 3.300L13.500 20z" />;
const IconPlane = icon(
  <>
    {plane}
    <path d="M10 13.800L20 4" />
  </>,
  plane,
);

/** Dibujo de cada icono de categoría. */
const DRAWN: Record<CategoryIconId, typeof IconGoal> = {
  corazon: IconHealth,
  pesas: IconSport,
  libro: IconLearn,
  maletin: IconWork,
  chispa: IconSpark,
  casa: IconHome,
  hoja: IconLeaf,
  luna: (p) => <IconRest {...p} />,
  gota: IconDrop,
  cubiertos: IconFood,
  nota: IconMusic,
  lapiz: (p) => <IconEdit {...p} />,
  dinero: IconMoney,
  personas: IconPeople,
  dialogo: IconTalk,
  sol: IconSun,
  pasos: (p) => <IconWalk {...p} />,
  avion: IconPlane,
  huella: IconWorld,
  reloj: (p) => <IconTimer {...p} />,
  diana: IconGoal,
};

export function CategoryIcon({ id, size = 20 }: { id: CategoryIconId; size?: number }) {
  const Found = DRAWN[id];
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

// --- Mi mundo -------------------------------------------------------------------
const bowl = <path d="M4 12.5h16l-1.6 5.2a2 2 0 0 1-1.9 1.4H7.5a2 2 0 0 1-1.9-1.4z" />;
export const IconCare = icon(
  <>
    {bowl}
    <path d="M7 12.3a5 5 0 0 1 10 0M10 5.2c-.7-.8-.7-1.6 0-2.4M14 5.2c-.7-.8-.7-1.6 0-2.4" />
  </>,
  bowl,
);
export const IconBall = icon(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M5.8 6.3c3 2.6 3.6 8 .3 11.6M18.2 6.3c-3 2.6-3.6 8-.3 11.6" />
  </>,
  <circle cx="12" cy="12" r="8.5" />,
);
const seat = <path d="M4 11.5a2 2 0 0 1 4 0V14h8v-2.500a2 2 0 0 1 4 0V18H4z" />;
export const IconDecorate = icon(
  <>
    {seat}
    <path d="M6 9.500V8a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v1.500M6 18v1.500M18 18v1.500" />
  </>,
  seat,
);
export const IconTimer = icon(
  <>
    <circle cx="12" cy="13.500" r="7.500" />
    <path d="M12 9.500v4l2.600 1.700M9.500 3h5" />
  </>,
  <circle cx="12" cy="13.500" r="7.500" />,
);
const bag = <path d="M5.500 8.500h13l.9 9.300a2 2 0 0 1-2 2.200H6.600a2 2 0 0 1-2-2.200z" />;
export const IconShop = icon(
  <>
    {bag}
    <path d="M8.500 11V7.500a3.500 3.500 0 0 1 7 0V11" />
  </>,
  bag,
);
export const IconSettings = icon(
  <>
    <path d="M4 7.500h9M17.500 7.500H20M4 16.500h2.500M11 16.500h9" />
    <circle cx="15.200" cy="7.500" r="2.300" />
    <circle cx="8.700" cy="16.500" r="2.300" />
  </>,
);
export const IconRotate = icon(<path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.500 4v4h-4" />, undefined, 2.1);
const boxShape = <path d="M4.500 9h15v9a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2z" />;
export const IconStore = icon(
  <>
    {boxShape}
    <path d="M4.500 9L6 4.500h12L19.500 9M9.500 13h5" />
  </>,
  boxShape,
);
export const IconCall = icon(<path d="M4 10v4h3.500L13 18.500v-13L7.500 10zM16.500 9a4.200 4.200 0 0 1 0 6M18.800 6.500a7.800 7.800 0 0 1 0 11" />, <path d="M4 10v4h3.500L13 18.500v-13L7.500 10z" />);
export const IconWalk = icon(
  <>
    <ellipse cx="8" cy="8.500" rx="3" ry="4.200" />
    <path d="M6.300 15.500h3.400a1.700 1.700 0 0 1-3.400 0z" />
    <ellipse cx="16" cy="11.500" rx="3" ry="4.200" />
    <path d="M14.300 18.500h3.400a1.700 1.700 0 0 1-3.400 0z" />
  </>,
);
export const IconEdit = icon(<path d="M5 19l.8-3.600L15.600 5.600a2 2 0 0 1 2.800 2.800L8.600 18.200z" />, <path d="M5 19l.8-3.600L15.600 5.600a2 2 0 0 1 2.800 2.800L8.600 18.200z" />);
const moon = <path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1z" />;
export const IconRest = icon(moon, moon);
