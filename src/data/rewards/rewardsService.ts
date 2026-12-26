// Conecta los hábitos con la economía del juego. Lee los hábitos (nunca los modifica) y anota
// las recompensas en los datos del juego, todo en una sola transacción.
import { DEFAULT_DIFFICULTY, WELCOME_CREDITS, type Difficulty } from '../../core/game/config/economy';
import type { PeriodBonus, RewardEntry } from '../../core/game/wallet';
import { localDay } from '../../core/habits/dates';
import { reconcileRewards } from '../../core/rewards/completions';
import { periodBonuses } from '../../core/rewards/periods';
import type { AppDB } from '../db';
import { getGameGroup, getGameValue, setGameValue } from '../game/gameRepo';
import { BONUS, DIFFICULTY_KEY, REWARD, type Economy } from '../game/walletRepo';
import { getSettings } from '../settingsRepo';

export type RewardChange = { credits: number; xp: number; bonus: number; first: boolean; /** Semanas o meses que se acaban de cerrar con extra. */ periods: PeriodBonus[]; /** Algo contó menos (o nada) por el límite de créditos del día. */ limited: boolean };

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
    const [habits, logs, settings, saved, difficulty, closed] = await Promise.all([
      db.habits.toArray(),
      db.logs.toArray(),
      getSettings(db),
      getGameGroup<RewardEntry>(db, REWARD),
      getGameGroup<Difficulty>(db, DIFFICULTY_KEY),
      getGameGroup<PeriodBonus>(db, BONUS),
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
    const extra = periodBonuses({
      habits,
      logs,
      today: localDay(now),
      weekStartsOn: settings.weekStartsOn,
      rewards: new Map([...saved, ...r.changes]).values(),
      saved: closed,
      now: now.toISOString(),
    });
    if (extra.size) await db.game.bulkPut([...extra].map(([key, value]) => ({ key: BONUS + key, value })));
    const extraCredits = [...extra].reduce((s, [key, b]) => s + b.credits - (closed.get(key)?.credits ?? 0), 0);
    const bonus = [...r.changes.values()].reduce((m, c) => (c.active ? Math.max(m, c.bonus) : m), 0);
    return {
      credits: r.credits + extraCredits,
      xp: r.xp,
      bonus,
      first,
      limited: [...r.changes.values()].some((c) => c.active && c.base !== undefined && c.credits < c.base),
      periods: [...extra].filter(([key, b]) => !closed.has(key) && b.credits > 0).map(([, b]) => b),
    };
  });
}
