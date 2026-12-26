// Saldo de créditos y experiencia: se calcula siempre a partir de los movimientos guardados.
import { useLiveQuery } from 'dexie-react-hooks';
import { DEFAULT_DIFFICULTY, DIFFICULTIES, type Difficulty } from '../../core/game/config/economy';
import { walletFrom, type PeriodBonus, type RewardEntry, type SpendEntry, type Wallet } from '../../core/game/wallet';
import { getDB, type AppDB } from '../db';
import { getGameGroup, getGameValue, setGameValue } from './gameRepo';

export const REWARD = 'reward:';
export const SPEND = 'spend:';
export const BONUS = 'bonus:';
export const DIFFICULTY_KEY = 'difficulty:';

/** Cuándo se activó la economía en este dispositivo y los créditos de bienvenida. */
export type Economy = { since: string; welcome: number };

export async function readWallet(db: AppDB): Promise<Wallet> {
  const [economy, rewards, spends, bonuses] = await Promise.all([
    getGameValue<Economy>(db, 'economy'),
    getGameGroup<RewardEntry>(db, REWARD),
    getGameGroup<SpendEntry>(db, SPEND),
    getGameGroup<PeriodBonus>(db, BONUS),
  ]);
  return walletFrom(economy?.welcome ?? 0, [...rewards.values()], [...spends.values()], [...bonuses.values()]);
}

export function useWallet(): Wallet | undefined {
  return useLiveQuery(() => readWallet(getDB()), []);
}

const valid = (d: unknown): d is Difficulty => (DIFFICULTIES as readonly unknown[]).includes(d);

export async function getDifficulty(habitId: string, db = getDB()): Promise<Difficulty> {
  const d = await getGameValue(db, DIFFICULTY_KEY + habitId);
  return valid(d) ? d : DEFAULT_DIFFICULTY;
}

/** Cambiarla solo afecta a los cumplimientos que se recompensen desde ahora. */
export async function setDifficulty(habitId: string, d: Difficulty, db = getDB()): Promise<void> {
  await setGameValue(db, DIFFICULTY_KEY + habitId, d);
}

export function useDifficulty(habitId: string | undefined): Difficulty | undefined {
  return useLiveQuery(async () => (habitId ? getDifficulty(habitId) : DEFAULT_DIFFICULTY), [habitId]);
}

/** Resultados de semanas y meses terminados, el más reciente primero. */
export function usePeriodBonuses(): PeriodBonus[] | undefined {
  return useLiveQuery(async () => [...(await getGameGroup<PeriodBonus>(getDB(), BONUS)).values()].sort((a, b) => (a.end < b.end ? 1 : -1)), []);
}
