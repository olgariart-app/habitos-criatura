// Formato del archivo de copia de seguridad: crear, comprobar y resumir.
// Lógica pura: no lee ni escribe en la base de datos.
import { HABIT_TABLES, TABLE_KEYS, TABLE_NAMES, type AppData, type ISODateTime, type TableName } from '../types';
import { ORIGINAL_FORMAT, ORIGINAL_SCHEMA_VERSION, ORIGINAL_TABLE_KEYS, habitsFromOriginal, originalTablesInSchema } from './original';

export const BACKUP_FORMAT = 'habitos-criatura-backup';
export const BACKUP_FORMAT_VERSION = 1;
/** Versión de la estructura de datos. Sube cuando cambian las tablas. */
export const SCHEMA_VERSION = 1;

export type BackupCounts = Record<TableName, number>;

export type Backup = {
  format: typeof BACKUP_FORMAT;
  formatVersion: number;
  schemaVersion: number;
  appVersion: string;
  exportedAt: ISODateTime;
  counts: BackupCounts;
  checksum: string; // 'sha256:<hex>' de los datos
  data: AppData;
  /**
   * Solo en memoria, nunca en el archivo: tablas que esta copia sustituye al importarla.
   * Una copia de la app original (habitos-jardin) solo trae hábitos y no toca el juego.
   */
  scope?: TableName[];
};

export type BackupSummary = {
  exportedAt: ISODateTime;
  appVersion: string;
  counts: BackupCounts;
  firstLogDate: string | null;
  lastLogDate: string | null;
  fingerprint: string; // huella de las tablas que se importan (scope)
  scope: TableName[];
};

export type ValidationResult = { ok: true; backup: Backup; summary: BackupSummary } | { ok: false; error: string };

/** JSON con las claves ordenadas: el mismo contenido produce siempre el mismo texto. */
export function canonicalStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return `[${value.map(canonicalStringify).join(',')}]`;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalStringify(obj[k])}`).join(',')}}`;
}

/** Ordena las filas de cada tabla por su clave, para que el orden no afecte a la huella. */
function sortTables(data: Record<string, unknown>, keys: Record<string, string>, tables: string[]): Record<string, unknown[]> {
  const out: Record<string, unknown[]> = {};
  for (const t of tables) {
    const key = keys[t];
    const rows = [...((data[t] ?? []) as Record<string, unknown>[])];
    rows.sort((a, b) => String(a[key]).localeCompare(String(b[key])));
    out[t] = rows;
  }
  return out;
}

/** Datos con las filas ordenadas. Con `tables` solo incluye esas tablas. */
export function normalizeData(data: AppData, tables: TableName[] = TABLE_NAMES): AppData {
  return sortTables(data, TABLE_KEYS, tables) as unknown as AppData;
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function countsOf(data: AppData): BackupCounts {
  return Object.fromEntries(TABLE_NAMES.map((t) => [t, data[t].length])) as BackupCounts;
}

/** Suma de control: incluye la versión de la estructura y todas sus tablas ya ordenadas. */
async function checksumOf(schemaVersion: number, sorted: unknown): Promise<string> {
  return `sha256:${await sha256Hex(canonicalStringify({ schemaVersion, data: sorted }))}`;
}

/**
 * Huella corta de los datos: si dos huellas coinciden, los datos son idénticos.
 * Por defecto: las tablas de hábitos y las del juego solo si tienen algo (así la huella de
 * quien no ha usado el juego no cambia al ampliarlo). Con `tables` (parte de las tablas),
 * solo esas: sirve para comprobar una importación que no trae datos del juego.
 */
export async function fingerprint(data: AppData, tables?: TableName[]): Promise<string> {
  const all = !tables || TABLE_NAMES.every((t) => tables.includes(t));
  const use = !all ? tables : TABLE_NAMES.filter((t) => HABIT_TABLES.includes(t) || (data[t]?.length ?? 0) > 0);
  return (await sha256Hex(canonicalStringify(normalizeData(data, use)))).slice(0, 12);
}

export async function buildBackup(data: AppData, appVersion: string, exportedAt: ISODateTime): Promise<Backup> {
  const normalized = normalizeData(data);
  return {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    schemaVersion: SCHEMA_VERSION,
    appVersion,
    exportedAt,
    counts: countsOf(normalized),
    checksum: await checksumOf(SCHEMA_VERSION, normalized),
    data: normalized,
  };
}

export function backupFileName(exportedAt: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  const d = exportedAt;
  return `habitos-criatura-copia-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.json`;
}

/**
 * Migraciones entre versiones de la estructura de datos.
 * migrations[n] convierte datos de la versión n a la n + 1.
 */
const migrations: Record<number, (data: AppData) => AppData> = {};

export function migrate(data: AppData, fromVersion: number): AppData {
  let out = data;
  for (let v = fromVersion; v < SCHEMA_VERSION; v++) {
    const step = migrations[v];
    if (!step) throw new Error(`Falta la migración de la versión ${v} a la ${v + 1}`);
    out = step(out);
  }
  return out;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Comprueba un archivo de copia antes de importarlo. No modifica nada.
 * También admite las copias de la app original (habitos-jardin): se comprueban enteras y se
 * recuperan solo los hábitos y los ajustes, sin los datos del jardín.
 */
export async function validateBackup(text: string): Promise<ValidationResult> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'El archivo no es una copia de seguridad válida (no se puede leer).' };
  }
  const original = isObject(parsed) && parsed.format === ORIGINAL_FORMAT;
  if (!isObject(parsed) || (parsed.format !== BACKUP_FORMAT && !original)) {
    return { ok: false, error: 'Este archivo no es una copia de seguridad de esta app.' };
  }
  const { formatVersion, schemaVersion, data } = parsed;
  if (typeof formatVersion !== 'number' || formatVersion > BACKUP_FORMAT_VERSION) {
    return { ok: false, error: 'La copia es de una versión más nueva de la app. Actualiza la app e inténtalo de nuevo.' };
  }
  if (typeof schemaVersion !== 'number' || schemaVersion < 1 || schemaVersion > (original ? ORIGINAL_SCHEMA_VERSION : SCHEMA_VERSION)) {
    return { ok: false, error: 'La versión de los datos de la copia no es compatible.' };
  }
  if (!isObject(data)) return { ok: false, error: 'La copia está incompleta: faltan los datos.' };

  const keys: Record<string, string> = original ? ORIGINAL_TABLE_KEYS : TABLE_KEYS;
  const tables: string[] = original ? originalTablesInSchema(schemaVersion) : TABLE_NAMES;
  for (const t of tables) {
    const rows = data[t];
    if (!Array.isArray(rows)) return { ok: false, error: `La copia está incompleta: falta la tabla «${t}».` };
    const key = keys[t];
    const seen = new Set<string>();
    for (const r of rows) {
      if (!isObject(r) || (typeof r[key] !== 'string' && typeof r[key] !== 'number')) {
        return { ok: false, error: `La copia tiene una fila dañada en «${t}».` };
      }
      const k = String(r[key]);
      if (seen.has(k)) return { ok: false, error: `La copia tiene filas duplicadas en «${t}».` };
      seen.add(k);
    }
  }

  if (parsed.checksum !== (await checksumOf(schemaVersion, sortTables(data, keys, tables)))) {
    return {
      ok: false,
      error: 'La copia está dañada o ha sido modificada (la suma de control no coincide). No se ha importado nada.',
    };
  }

  let current: AppData;
  const scope = original ? HABIT_TABLES : TABLE_NAMES;
  try {
    current = normalizeData(original ? habitsFromOriginal(data) : migrate(data as unknown as AppData, schemaVersion));
  } catch (e) {
    return { ok: false, error: `No se pudo actualizar la copia: ${(e as Error).message}` };
  }

  const backup: Backup = {
    format: BACKUP_FORMAT,
    formatVersion,
    schemaVersion: SCHEMA_VERSION,
    appVersion: String(parsed.appVersion ?? 'desconocida'),
    exportedAt: String(parsed.exportedAt ?? ''),
    counts: countsOf(current),
    checksum: await checksumOf(SCHEMA_VERSION, current),
    data: current,
    scope,
  };
  const dates = current.logs.map((l) => l.date).sort();
  return {
    ok: true,
    backup,
    summary: {
      exportedAt: backup.exportedAt,
      appVersion: backup.appVersion,
      counts: backup.counts,
      firstLogDate: dates[0] ?? null,
      lastLogDate: dates.at(-1) ?? null,
      fingerprint: await fingerprint(current, scope),
      scope,
    },
  };
}
