// Comida agrupada en básica, premium y golosinas: igual en la tienda, al cuidar y en el inventario.
import type { ReactNode } from 'react';
import { FOOD_TIERS, type FoodItem, type Item } from '../../core/game/catalog/items';
import { WELLBEING } from '../../core/game/config/wellbeing';

export function foodEffect(f: FoodItem): string {
  if (f.tier === 'premium') return `Sube ${f.points} puntos el bienestar y, durante ${WELLBEING.satedHours} horas, baja a la mitad de ritmo.`;
  if (f.tier === 'golosina') return `Unas horas de muy buen humor y ${f.points} puntos de bienestar. No sustituye a una comida.`;
  return `Sube ${f.points} puntos el bienestar.`;
}
export const foodBrief = (f: FoodItem) => (f.tier === 'golosina' ? 'Le alegra' : f.tier === 'premium' ? `+${f.points} y sacia` : `+${f.points}`);

export function FoodSections({ foods, tile, about = false }: { foods: Item[]; tile: (f: FoodItem) => ReactNode; about?: boolean }) {
  return FOOD_TIERS.map((t) => {
    const mine = foods.filter((f): f is FoodItem => f.kind === 'comida' && f.tier === t.id);
    if (!mine.length) return null;
    return (
      <section key={t.id} className={`w-tier ${t.id}`} aria-label={t.name}>
        <h3>{t.name}</h3>
        {about && <p>{t.about}</p>}
        <div className="w-grid">{mine.map(tile)}</div>
      </section>
    );
  });
}
