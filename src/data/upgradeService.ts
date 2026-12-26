// Puesta al día de los datos guardados en el iPhone al abrir una versión nueva de la app.
import { DEFAULT_CATEGORIES, isRetired } from '../core/habits/categories';
import { needsUpgrade, upgradeHabit } from '../core/habits/upgrade';
import type { Category } from '../core/types';
import { takeSnapshot } from './backupService';
import type { AppDB } from './db';
import { getMeta, setMeta } from './metaRepo';

/** Adapta los hábitos a la estructura actual. Antes guarda un punto de restauración. */
export async function upgradeLocalData(db: AppDB, appVersion: string): Promise<number> {
  const old = (await db.habits.toArray()).filter(needsUpgrade);
  if (old.length === 0) return 0;
  await takeSnapshot(db, 'antes-de-actualizar', appVersion);
  await db.habits.bulkPut(old.map(upgradeHabit));
  return old.length;
}

/**
 * Añade las categorías de serie que falten. Se hace una vez por instalación y, además,
 * siempre que no quede ninguna categoría (por ejemplo, tras borrar todos los datos).
 */
export async function ensureDefaultCategories(db: AppDB): Promise<void> {
  const all = await db.categories.toArray();
  const done = await getMeta<boolean>(db, 'defaultCategoriesV1');
  if (done && all.length > 0) return;
  const names = new Set(all.map((c) => c.name.toLowerCase()));
  const now = new Date().toISOString();
  let order = all.length;
  const add: Category[] = DEFAULT_CATEGORIES.filter((c) => !names.has(c.name.toLowerCase())).map((c) => ({
    id: `cat-${c.name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[^a-z]/g, '')}`,
    name: c.name,
    color: c.color,
    icon: c.icon,
    order: order++,
    createdAt: now,
  }));
  // Si ya existe una categoría con ese id (p. ej. de los datos de prueba), se respeta.
  const free = [];
  for (const c of add) if (!(await db.categories.get(c.id))) free.push(c);
  if (free.length) await db.categories.bulkAdd(free);
  await setMeta(db, 'defaultCategoriesV1', true);
}

/**
 * Retira la antigua categoría «Bienestar» solo si está vacía. Si tiene hábitos (también
 * archivados) no se toca nada: la pantalla de Hábitos ofrece elegir a dónde pasa cada uno.
 */
export async function retireOldCategories(db: AppDB): Promise<void> {
  await db.transaction('rw', db.categories, db.habits, async () => {
    for (const c of (await db.categories.toArray()).filter(isRetired)) {
      if ((await db.habits.where('categoryId').equals(c.id).count()) === 0) await db.categories.delete(c.id);
    }
  });
}
