// Reglas de la tienda y del inventario. Lógica pura.
import { itemOf, ITEMS, MAX_COPIES, STARTER, type Item, type ShopCategory } from './catalog/items';
import type { Grade } from './config/economy';

/** Unidades conseguidas (compradas menos consumidas) de cada producto, sin contar las iniciales. */
export type Owned = ReadonlyMap<string, number>;

export const quantity = (owned: Owned, id: string) => Math.max(0, (STARTER[id] ?? 0) + (owned.get(id) ?? 0));

/** Los consumibles y los muebles se pueden repetir; el resto se compra una vez. */
export function maxQuantity(item: Item): number {
  if (item.kind === 'comida') return 99;
  return item.kind === 'mueble' ? MAX_COPIES : 1;
}

export type ShopState = 'disponible' | 'bloqueado' | 'sin-creditos' | 'conseguido';

export function isOwned(item: Item, owned: Owned): boolean {
  if (item.kind === 'conjunto') return item.includes.every((id) => quantity(owned, id) > 0);
  return quantity(owned, item.id) >= maxQuantity(item);
}

export function shopState(item: Item, owned: Owned, credits: number, grade: Grade): ShopState {
  if (isOwned(item, owned)) return 'conseguido';
  if (grade < item.grade) return 'bloqueado';
  return credits < item.price ? 'sin-creditos' : 'disponible';
}

export const REFUSALS: Record<Exclude<ShopState, 'disponible'>, string> = {
  bloqueado: 'Todavía no has alcanzado el grado que lo desbloquea.',
  'sin-creditos': 'Aún no tienes suficientes créditos.',
  conseguido: 'Ya lo tienes.',
};

/** Lo que se añade al inventario al comprar: el producto, o las piezas que falten de un conjunto. */
export function contentsOf(item: Item, owned: Owned): string[] {
  if (item.kind !== 'conjunto') return [item.id];
  return item.includes.filter((id) => {
    const piece = itemOf(id);
    return !!piece && quantity(owned, id) < maxQuantity(piece);
  });
}

/** Productos de una sección: primero los más accesibles. */
export function catalogFor(category: ShopCategory): Item[] {
  const order = (i: Item) => i.grade * 10 + (i.kind === 'conjunto' ? 0 : 1);
  return ITEMS.filter((i) => i.category === category && !i.bundled).sort((a, b) => order(a) - order(b));
}
