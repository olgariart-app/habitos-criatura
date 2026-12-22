// Categorías que vienen de serie. Se pueden renombrar, borrar o añadir otras desde Perfil.
export const DEFAULT_CATEGORIES: { name: string; color: string }[] = [
  { name: 'Salud', color: '#70c9ae' },
  { name: 'Deporte', color: '#f39486' },
  { name: 'Aprendizaje', color: '#7195f5' },
  { name: 'Trabajo', color: '#8b93b8' },
  { name: 'Creatividad', color: '#a98ae8' },
  { name: 'Hogar', color: '#f3c46b' },
  { name: 'Bienestar', color: '#5fb7d4' },
];

/** Colores para categorías nuevas. */
export const CATEGORY_COLORS = DEFAULT_CATEGORIES.map((c) => c.color);

/** Paleta para elegir el color de una categoría (tonos de la app). */
export const CATEGORY_PALETTE = [...CATEGORY_COLORS, '#e58bb0', '#9ac46a', '#e8a15f'];

/** Colores de la paleta antigua y su equivalente en la actual. */
const LEGACY: Record<string, string> = {
  '#7f9a6e': '#70c9ae',
  '#b5684a': '#f39486',
  '#8a9bb0': '#7195f5',
  '#a28a68': '#8b93b8',
  '#a5809a': '#a98ae8',
  '#c9a66b': '#f3c46b',
  '#6f8f86': '#5fb7d4',
  '#c98b6b': '#e8a15f',
  '#7d8c5a': '#9ac46a',
  '#9a6f5a': '#e58bb0',
};

/**
 * Color con el que se muestra una categoría. Lo guardado no se toca: las categorías creadas con
 * la paleta antigua solo se ven con el tono equivalente de la nueva.
 */
export function categoryColor(stored: string): string {
  return LEGACY[stored.toLowerCase()] ?? stored;
}
