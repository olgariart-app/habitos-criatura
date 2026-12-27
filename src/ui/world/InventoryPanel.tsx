// Inventario: todo lo que se tiene, y qué hacer con cada cosa.
import { useState } from 'react';
import { ITEMS, SHOP_CATEGORIES, type FoodItem, type Item, type ShopCategory } from '../../core/game/catalog/items';
import { quantity, type Owned } from '../../core/game/shop';
import { Panel, Tabs, Thumb } from './Panel';

type Props = { owned: Owned; petName: string; onFeed: (food: FoodItem) => void; onWear: () => void; onPlace: (item: Item) => void; onShop: (c: ShopCategory) => void; onClose: () => void };

export function InventoryPanel({ owned, petName, onFeed, onWear, onPlace, onShop, onClose }: Props) {
  const [tab, setTab] = useState<ShopCategory>('comida');
  const mine = ITEMS.filter((i) => i.category === tab && i.kind !== 'conjunto' && quantity(owned, i.id) > 0);
  const use = (i: Item) => (i.kind === 'comida' ? onFeed(i) : i.kind === 'accesorio' ? onWear() : onPlace(i));
  return (
    <Panel title="Inventario" onClose={onClose} tabs={<Tabs label="Qué ver" value={tab} options={SHOP_CATEGORIES} onChange={setTab} />}>
      {mine.length ? (
        <div className="w-grid">
          {mine.map((i) => (
            <button key={i.id} type="button" className="w-item" onClick={() => use(i)}>
              {quantity(owned, i.id) > 1 && <span className="w-count">{quantity(owned, i.id)}</span>}
              <Thumb id={i.id} />
              <strong>{i.name}</strong>
              <small>{i.kind === 'comida' ? `Dar a ${petName}` : i.kind === 'accesorio' ? 'Poner' : i.kind === 'superficie' ? 'Usar' : 'Colocar'}</small>
            </button>
          ))}
        </div>
      ) : (
        <p className="muted w-note">Todavía no tienes nada aquí.</p>
      )}
      <button type="button" className="btn link" onClick={() => onShop(tab)}>
        Ver más en la tienda
      </button>
    </Panel>
  );
}
