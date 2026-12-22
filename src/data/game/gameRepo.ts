// Datos del juego en la base de datos local. Usa su propia tabla; no lee ni escribe nada de
// los hábitos. De momento no se guarda nada: queda preparado para la criatura.
import type { AppDB } from '../db';

export async function getGameValue<T>(db: AppDB, key: string): Promise<T | undefined> {
  return (await db.game.get(key))?.value as T | undefined;
}

export async function setGameValue(db: AppDB, key: string, value: unknown): Promise<void> {
  await db.game.put({ key, value });
}
