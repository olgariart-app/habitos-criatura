// Datos del juego en la base de datos local. Usa su propia tabla (`game`, clave y valor), que
// entra entera en las copias de seguridad; no lee ni escribe nada de los hábitos.
//
// Claves: `economy`, `difficulty:<hábito>`, `reward:<cumplimiento>`, `spend:<id>`.
import type { AppDB } from '../db';

export async function getGameValue<T>(db: AppDB, key: string): Promise<T | undefined> {
  return (await db.game.get(key))?.value as T | undefined;
}

export async function setGameValue(db: AppDB, key: string, value: unknown): Promise<void> {
  await db.game.put({ key, value });
}

/** Todas las entradas cuya clave empieza por `prefix`; el mapa lleva la clave sin el prefijo. */
export async function getGameGroup<T>(db: AppDB, prefix: string): Promise<Map<string, T>> {
  const rows = await db.game.where('key').startsWith(prefix).toArray();
  return new Map(rows.map((r) => [r.key.slice(prefix.length), r.value as T]));
}
