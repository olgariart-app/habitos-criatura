// Copias hechas con la app original (habitos-jardin): cómo eran, para poder traer los hábitos
// a esta app. Solo lectura: esta app nunca escribe archivos con ese formato, y la original
// rechaza los de esta.
import { upgradeHabit } from '../habits/upgrade';
import { emptyData, type AppData } from '../types';

export const ORIGINAL_FORMAT = 'habitos-jardin-backup';
/** Última estructura conocida de la app original (versión 0.12.0). */
export const ORIGINAL_SCHEMA_VERSION = 6;

/** Tablas de la app original y el campo que identifica cada fila. */
export const ORIGINAL_TABLE_KEYS: Record<string, string> = {
  categories: 'id',
  habits: 'id',
  logs: 'id',
  plots: 'id',
  inventory: 'itemId',
  settings: 'key',
  world: 'id',
  progress: 'key',
  ledger: 'id',
  layout: 'sceneId',
  collection: 'itemId',
};

/** Versión de la estructura en la que apareció cada tabla (las demás, desde la 1). */
const SINCE: Record<string, number> = { world: 3, progress: 3, ledger: 4, layout: 5, collection: 6 };

export function originalTablesInSchema(schemaVersion: number): string[] {
  return Object.keys(ORIGINAL_TABLE_KEYS).filter((t) => (SINCE[t] ?? 1) <= schemaVersion);
}

/** Se queda con los hábitos y los ajustes; los datos del jardín se ignoran. */
export function habitsFromOriginal(data: Record<string, unknown>): AppData {
  const d = data as Partial<AppData>;
  return {
    ...emptyData(),
    categories: d.categories ?? [],
    habits: (d.habits ?? []).map(upgradeHabit),
    logs: d.logs ?? [],
    settings: d.settings ?? [],
  };
}
