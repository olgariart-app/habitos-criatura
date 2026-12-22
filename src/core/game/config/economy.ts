// ECONOMÍA DEL JUEGO. Todo lo que se puede equilibrar está en este archivo: créditos y
// experiencia por dificultad, bonificación por racha, grados y precios. Cambiar un valor solo
// afecta a lo que se gane o se compre desde entonces: lo ya concedido queda como estaba.

// --- Dificultad de los hábitos ----------------------------------------------------
export const DIFFICULTIES = ['muy-facil', 'facil', 'media', 'dificil', 'muy-dificil'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];
export const DEFAULT_DIFFICULTY: Difficulty = 'media';

export const DIFFICULTY: Record<Difficulty, { name: string; credits: number; xp: number }> = {
  'muy-facil': { name: 'Muy fácil', credits: 5, xp: 5 },
  facil: { name: 'Fácil', credits: 10, xp: 10 },
  media: { name: 'Media', credits: 20, xp: 20 },
  dificil: { name: 'Difícil', credits: 35, xp: 35 },
  'muy-dificil': { name: 'Muy difícil', credits: 50, xp: 50 },
};

// --- Rachas: solo se aplica el tramo más alto alcanzado, y solo a los créditos -------
export const STREAK_BONUS: { from: number; percent: number }[] = [
  { from: 3, percent: 5 },
  { from: 7, percent: 10 },
  { from: 14, percent: 15 },
  { from: 30, percent: 20 },
];

// --- Grados: se alcanzan con la experiencia total y desbloquean productos ------------
export type Grade = 1 | 2 | 3 | 4 | 5;
export const GRADES: { grade: Grade; roman: string; name: string; xp: number; unlocks: string }[] = [
  { grade: 1, roman: 'I', name: 'Iniciado', xp: 0, unlocks: 'Comida básica y accesorios iniciales' },
  { grade: 2, roman: 'II', name: 'Explorador', xp: 300, unlocks: 'Muebles y juguetes' },
  { grade: 3, roman: 'III', name: 'Cuidador', xp: 1200, unlocks: 'Nuevos accesorios y ambientes' },
  { grade: 4, roman: 'IV', name: 'Guardián', xp: 3500, unlocks: 'Decoraciones especiales' },
  { grade: 5, roman: 'V', name: 'Mentor', xp: 8000, unlocks: 'Colecciones exclusivas' },
];

// --- Precios, en créditos -------------------------------------------------------------
export const PRICES = {
  racionBasica: 5,
  comidaEspecial: 15,
  premio: 25,
  accesorioSencillo: 40,
  juguete: 60,
  detalle: 75, // piezas pequeñas de la habitación: plantas, cuencos, una pared o un suelo suelto
  accesorioElaborado: 100,
  mueble: 150,
  decoracionEspecial: 250,
  ambiente: 300,
  coleccion: 500,
} as const;

/** Créditos de bienvenida, una sola vez, para probar la tienda. */
export const WELCOME_CREDITS = 50;

/** Cuántas mascotas pueden vivir en la habitación en cada grado (adoptar es gratis). */
export const MAX_PETS: Record<Grade, number> = { 1: 2, 2: 3, 3: 4, 4: 5, 5: 6 };
