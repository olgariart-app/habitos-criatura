// Modelo de datos del MVP. Solo tipos: sin React, sin base de datos, sin navegador.
// Las reglas de frecuencia se completan y prueban en la Fase 3.

export type ISODate = string; // 'YYYY-MM-DD' (día local)
export type ISODateTime = string; // fecha y hora en formato ISO 8601

export type Category = {
  id: string;
  name: string;
  color: string;
  /** Falta en las categorías anteriores a la 0.9: se deduce del nombre. */
  icon?: string;
  order: number;
  createdAt: ISODateTime;
};

export type Frequency =
  | { kind: 'daily' }
  | { kind: 'weekdays'; days: number[] } // 1 = lunes … 7 = domingo
  | { kind: 'timesPerWeek'; times: number } // antigua: ya no se ofrece; se convierte en daysPerWeek
  | { kind: 'daysPerWeek'; days: number }
  | { kind: 'timesPerMonth'; times: number }
  | { kind: 'everyNDays'; n: number };

export type Target = { amount: number; unit: string };

/** Regla que tuvo el hábito hasta un día (incluido). La regla actual es `frequency` + `target`. */
export type PastRule = { until: ISODate; frequency: Frequency; target: Target };

/** Pausa voluntaria: días desde `from` hasta `to` incluidos (`to` null = sigue en pausa). */
export type Pause = { from: ISODate; to: ISODate | null };

export type Habit = {
  id: string;
  name: string;
  description: string;
  categoryId: string | null;
  frequency: Frequency;
  target: Target; // p. ej. 1 vez, 30 minutos
  startDate: ISODate;
  pastRules: PastRule[]; // reglas anteriores, para que el pasado se calcule con la regla de entonces
  pauses: Pause[]; // los días en pausa no cuentan ni en estadísticas ni en rachas
  order: number;
  archivedAt: ISODateTime | null; // eliminar = archivar, para poder recuperarlo
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
};

/** Un registro por hábito y día: el id es `${habitId}:${date}`, así no hay duplicados. */
export type HabitLog = {
  id: string;
  habitId: string;
  date: ISODate;
  amount: number;
  updatedAt: ISODateTime;
};

// Los tipos del juego viven en su propio sistema (core/game); aquí solo se reúnen para la copia.
import type { GameEntry } from './game/types';
export type { GameEntry };

export type Setting = {
  key: string;
  value: unknown;
};

/** Todos los datos del usuario que se guardan en una copia de seguridad: hábitos y juego. */
export type AppData = {
  // Hábitos
  categories: Category[];
  habits: Habit[];
  logs: HabitLog[];
  // Ajustes generales de la app
  settings: Setting[];
  // Juego (vacía hasta que se definan las mecánicas de la criatura)
  game: GameEntry[];
};

export type TableName = keyof AppData;

/** Campo que identifica cada fila en cada tabla. */
export const TABLE_KEYS: Record<TableName, string> = {
  categories: 'id',
  habits: 'id',
  logs: 'id',
  settings: 'key',
  game: 'key',
};

export const TABLE_NAMES = Object.keys(TABLE_KEYS) as TableName[];

export function emptyData(): AppData {
  return { categories: [], habits: [], logs: [], settings: [], game: [] };
}

/** Tablas de cada sistema. Los ajustes son de la app y van con los hábitos. */
export const HABIT_TABLES: TableName[] = ['categories', 'habits', 'logs', 'settings'];
export const GAME_TABLES: TableName[] = ['game'];
