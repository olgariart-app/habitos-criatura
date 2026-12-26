// ECONOMÍA DEL JUEGO. Todo lo que se puede equilibrar está en este archivo: créditos y
// experiencia por dificultad, frecuencia, constancia, límite diario, niveles, grados y precios. Cambiar un valor solo
// afecta a lo que se gane o se compre desde entonces: lo ya concedido queda como estaba.

// --- Dificultad de los hábitos ----------------------------------------------------
export const DIFFICULTIES = ['muy-facil', 'facil', 'media', 'dificil', 'muy-dificil'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];
export const DEFAULT_DIFFICULTY: Difficulty = 'media';

/** `credits`: valor de una vez, antes de tener en cuenta la frecuencia, la racha y el límite del día. */
export const DIFFICULTY: Record<Difficulty, { name: string; credits: number; xp: number }> = {
  'muy-facil': { name: 'Muy fácil', credits: 2, xp: 5 },
  facil: { name: 'Fácil', credits: 4, xp: 10 },
  media: { name: 'Media', credits: 7, xp: 20 },
  dificil: { name: 'Difícil', credits: 12, xp: 35 },
  'muy-dificil': { name: 'Muy difícil', credits: 18, xp: 50 },
};

// --- Frecuencia: cuanto menos se repite un hábito, más vale cada vez -------------------
// `from`: veces por semana (de media) desde las que se aplica cada tramo.
export const FREQUENCY: { from: number; factor: number; name: string }[] = [
  { from: 6, factor: 1, name: 'Cada día' },
  { from: 3.5, factor: 1.15, name: '4 o 5 veces por semana' },
  { from: 1.5, factor: 1.35, name: '2 o 3 veces por semana' },
  { from: 0.9, factor: 1.7, name: 'Una vez por semana' },
  { from: 0.35, factor: 2.2, name: '2 o 3 veces al mes' },
  { from: 0, factor: 3, name: 'Una vez al mes' },
];

// --- Constancia: solo se aplica el tramo más alto alcanzado, y solo a los créditos -----
// La racha se cuenta en la unidad de cada hábito.
export type StreakUnit = 'dias' | 'semanas' | 'meses';
export const STREAK_BONUS: Record<StreakUnit, { from: number; percent: number }[]> = {
  dias: [
    { from: 7, percent: 10 },
    { from: 21, percent: 20 },
    { from: 60, percent: 30 },
  ],
  semanas: [
    { from: 3, percent: 10 },
    { from: 8, percent: 20 },
    { from: 16, percent: 30 },
  ],
  meses: [
    { from: 2, percent: 10 },
    { from: 4, percent: 20 },
    { from: 8, percent: 30 },
  ],
};

// --- Límite del día: hasta `full` cuenta todo; de ahí en adelante, la mitad; nunca más de `max` ---
export const DAILY_LIMIT = { full: 30, max: 45 };

// --- Resultado de la semana y del mes -------------------------------------------------
// Al terminar, según el cumplimiento, se añade un porcentaje de lo ganado con hábitos en ese
// periodo. Por debajo del primer nivel no se pierde nada: simplemente no hay extra.
export type Level = 'basica' | 'buena' | 'excelente' | 'extraordinaria';
export const LEVELS: { level: Level; name: string; rate: number; week: number; month: number }[] = [
  { level: 'basica', name: 'Básica', rate: 40, week: 5, month: 3 },
  { level: 'buena', name: 'Buena', rate: 60, week: 10, month: 6 },
  { level: 'excelente', name: 'Excelente', rate: 80, week: 15, month: 10 },
  { level: 'extraordinaria', name: 'Extraordinaria', rate: 95, week: 20, month: 15 },
];

// --- Grados: se alcanzan con la experiencia total y desbloquean productos ------------
export type Grade = 1 | 2 | 3 | 4 | 5;
export const GRADES: { grade: Grade; roman: string; name: string; xp: number; unlocks: string }[] = [
  { grade: 1, roman: 'I', name: 'Iniciado', xp: 0, unlocks: 'Comida básica y accesorios iniciales' },
  { grade: 2, roman: 'II', name: 'Explorador', xp: 300, unlocks: 'Muebles, juguetes y el zorro' },
  { grade: 3, roman: 'III', name: 'Cuidador', xp: 1200, unlocks: 'Nuevos accesorios, ambientes y el oso' },
  { grade: 4, roman: 'IV', name: 'Guardián', xp: 3500, unlocks: 'Decoraciones especiales y el dragón' },
  { grade: 5, roman: 'V', name: 'Mentor', xp: 8000, unlocks: 'Colecciones exclusivas' },
];

// --- Precios, en créditos -------------------------------------------------------------
export const PRICES = {
  racionBasica: 3,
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

/** Mascotas exóticas: grado desde el que se pueden adoptar y precio. Las demás son gratis. */
export const EXOTIC: Record<'boro' | 'zuri' | 'tiko', { grade: Grade; price: number }> = {
  zuri: { grade: 2, price: 400 },
  boro: { grade: 3, price: 600 },
  tiko: { grade: 4, price: 900 },
};

/** Cuántas mascotas pueden vivir en la habitación en cada grado. */
export const MAX_PETS: Record<Grade, number> = { 1: 2, 2: 3, 3: 4, 4: 5, 5: 6 };
