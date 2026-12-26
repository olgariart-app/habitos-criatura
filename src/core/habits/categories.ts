// Categorías de los hábitos: las de serie, sus colores y sus iconos.
import type { Category } from '../types';

/** Iconos disponibles (el dibujo de cada uno está en ui/components/Icons). */
export const CATEGORY_ICONS = [
  'corazon', 'pesas', 'libro', 'maletin', 'chispa', 'casa', 'hoja', 'luna', 'gota', 'cubiertos', 'nota', 'lapiz',
  'dinero', 'personas', 'dialogo', 'sol', 'pasos', 'avion', 'huella', 'reloj', 'diana',
] as const;
export type CategoryIconId = (typeof CATEGORY_ICONS)[number];

/** Categorías de serie. Se pueden cambiar, borrar o añadir otras desde Perfil. */
export const DEFAULT_CATEGORIES: { name: string; color: string; icon: CategoryIconId }[] = [
  { name: 'Salud', color: '#37805f', icon: 'corazon' },
  { name: 'Deporte', color: '#e08c73', icon: 'pesas' },
  { name: 'Aprendizaje', color: '#4f7dbb', icon: 'libro' },
  { name: 'Trabajo', color: '#8c6446', icon: 'maletin' },
  { name: 'Creatividad', color: '#a58ed8', icon: 'chispa' },
  { name: 'Hogar', color: '#d6a642', icon: 'casa' },
];

/** Colores para categorías nuevas. */
export const CATEGORY_COLORS = DEFAULT_CATEGORIES.map((c) => c.color);

/** Paleta para elegir el color de una categoría. */
export const CATEGORY_PALETTE = [...CATEGORY_COLORS, '#3f8d95', '#c77594', '#8a9a45', '#77736b'];

/** Colores de las paletas anteriores y su equivalente en la actual. */
const LEGACY: Record<string, string> = {
  // versión 0.2 a 0.8
  '#70c9ae': '#37805f',
  '#f39486': '#e08c73',
  '#7195f5': '#4f7dbb',
  '#8b93b8': '#8c6446',
  '#a98ae8': '#a58ed8',
  '#f3c46b': '#d6a642',
  '#5fb7d4': '#3f8d95',
  '#e58bb0': '#c77594',
  '#9ac46a': '#8a9a45',
  '#e8a15f': '#77736b',
  // app original
  '#7f9a6e': '#37805f',
  '#b5684a': '#e08c73',
  '#8a9bb0': '#4f7dbb',
  '#a28a68': '#8c6446',
  '#a5809a': '#a58ed8',
  '#c9a66b': '#d6a642',
  '#6f8f86': '#3f8d95',
  '#c98b6b': '#77736b',
  '#7d8c5a': '#8a9a45',
  '#9a6f5a': '#c77594',
};

/**
 * Color con el que se muestra una categoría. Lo guardado no se toca: las categorías creadas con
 * una paleta anterior solo se ven con el tono equivalente de la actual.
 */
export function categoryColor(stored: string): string {
  return LEGACY[stored.toLowerCase()] ?? stored;
}

const BY_NAME: [RegExp, CategoryIconId][] = [
  [/salud|medic|nutri/i, 'corazon'],
  [/deport|ejerc|gim|entren/i, 'pesas'],
  [/aprend|estud|lect|leer/i, 'libro'],
  [/trabaj|laboral|negocio/i, 'maletin'],
  [/creativ|arte|dibuj/i, 'chispa'],
  [/hogar|casa/i, 'casa'],
  [/bienest|medit|relax|calma|natur/i, 'hoja'],
  [/sueño|dormir|descans/i, 'luna'],
  [/comida|cocin|aliment/i, 'cubiertos'],
  [/músic|music/i, 'nota'],
  [/finan|ahorr|dinero/i, 'dinero'],
  [/famil|amig|social|pareja/i, 'personas'],
  [/idiom/i, 'dialogo'],
];

/** Icono de una categoría: el elegido o, en las creadas antes de poder elegirlo, uno según su nombre. */
export function categoryIcon(c: Pick<Category, 'name' | 'icon'> | undefined): CategoryIconId {
  if (!c) return 'diana';
  if ((CATEGORY_ICONS as readonly string[]).includes(c.icon ?? '')) return c.icon as CategoryIconId;
  return BY_NAME.find(([re]) => re.test(c.name))?.[1] ?? 'diana';
}

/**
 * «Bienestar» dejó de ser una categoría de serie en la 0.9. Reconoce la que venía de serie; una
 * creada después por la persona con ese nombre (siempre lleva icono) es una categoría normal.
 */
export const isRetired = (c: Category) => !c.icon && c.name.trim().toLowerCase() === 'bienestar';
