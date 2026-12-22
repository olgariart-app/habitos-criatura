// Conecta los hábitos con la economía del juego. Lee los hábitos (nunca los modifica) y anota
// las recompensas en los datos del juego, todo en una sola transacción.
import { DEFAULT_DIFFICULTY, WELCOME_CREDITS, type Difficulty } from '../../core/game/config/economy';
import type { RewardEntry } from '../../core/game/wallet';
import { localDay } from '../../core/habits/dates';
import { reconcileRewards } from '../../core/rewards/completions';
import type { AppDB } from '../db';
import { getGameGroup, getGameValue, setGameValue } from '../game/gameRepo';
import { DIFFICULTY_KEY, REWARD, type Economy } from '../game/walletRepo';
import { getSettings } from '../settingsRepo';

export type RewardChange = { credits: number; xp: number; bonus: number; first: boolean };

/**
 * Pone al día las recompensas. Se puede llamar cuantas veces se quiera: solo anota lo que falta
 * y corrige lo desmarcado. Devuelve lo que ha cambiado, para mostrarlo.
 */
export async function syncRewards(db: AppDB, now = new Date()): Promise<RewardChange> {
  return db.transaction('rw', [db.habits, db.logs, db.settings, db.game], async () => {
    let economy = await getGameValue<Economy>(db, 'economy');
    const first = !economy;
    if (!economy) {
      economy = { since: localDay(now), welcome: WELCOME_CREDITS };
      await setGameValue(db, 'economy', economy);
    }
    const [habits, logs, settings, saved, difficulty] = await Promise.all([
      db.habits.toArray(),
      db.logs.toArray(),
      getSettings(db),
      getGameGroup<RewardEntry>(db, REWARD),
      getGameGroup<Difficulty>(db, DIFFICULTY_KEY),
    ]);
    const r = reconcileRewards({
      habits,
      logs,
      today: localDay(now),
      weekStartsOn: settings.weekStartsOn,
      saved,
      difficultyOf: (id) => difficulty.get(id) ?? DEFAULT_DIFFICULTY,
      since: economy.since,
      now: now.toISOString(),
    });
    if (r.changes.size) await db.game.bulkPut([...r.changes].map(([key, value]) => ({ key: REWARD + key, value })));
    const bonus = [...r.changes.values()].reduce((m, c) => (c.active ? Math.max(m, c.bonus) : m), 0);
    return { credits: r.credits, xp: r.xp, bonus, first };
  });
}
