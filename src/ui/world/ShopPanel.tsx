// Tienda. Al elegir un producto se prueba en la mascota o en la habitación antes de comprarlo.
import { useState } from 'react';
import { itemOf, SHOP_CATEGORIES, type Item, type ShopCategory } from '../../core/game/catalog/items';
import { GRADES, type Grade } from '../../core/game/config/economy';
import { catalogFor, quantity, shopState, type Owned } from '../../core/game/shop';
import { buyItem } from '../../data/game/worldRepo';
import { IconCheck, IconCoin, IconLeft, IconLock } from '../components/Icons';
import { num } from '../components/WalletPill';
import { Panel, Tabs, Thumb } from './Panel';

const gradeOf = (g: Grade) => GRADES.find((x) => x.grade === g)!;

function about(item: Item): string {
  switch (item.kind) {
    case 'comida':
      return item.treat ? `Un premio: +${item.points} de bienestar y unas horas de muy buen humor.` : `Sube ${item.points} puntos el bienestar.`;
    case 'accesorio':
      return 'Se queda para siempre y lo puede llevar cualquiera de tus mascotas.';
    case 'conjunto':
      return `${item.about} Incluye ${item.includes.map((id) => itemOf(id)!.name.toLowerCase()).join(', ')}.`;
    case 'superficie':
      return 'Se queda en tu inventario; cámbiala cuando quieras desde Decorar.';
    default:
      if (item.use?.how === 'encima') return 'Tus mascotas se suben a descansar. Se coloca desde Decorar.';
      if (item.group === 'juguetes') return 'Tus mascotas juegan solas con esto. Se coloca desde Decorar.';
      return 'Se queda en tu inventario y se coloca desde Decorar.';
  }
}

type Props = {
  owned: Owned;
  credits: number;
  grade: Grade;
  initial: ShopCategory;
  onPreview: (item: Item | null) => void;
  onBought: (item: Item) => void;
  onError: (m: string) => void;
  onClose: () => void;
};

export function ShopPanel({ owned, credits, grade, initial, onPreview, onBought, onError, onClose }: Props) {
  const [category, setCategory] = useState(initial);
  const [item, setItem] = useState<Item | null>(null);
  const [busy, setBusy] = useState(false);
  const show = (i: Item | null) => {
    setItem(i);
    onPreview(i);
  };
  const balance = (
    <span className="w-balance">
      <IconCoin size={16} />
      {num(credits)}
    </span>
  );
  if (item) {
    const state = shopState(item, owned, credits, grade);
    const g = gradeOf(item.grade);
    return (
      <Panel title={item.name} onClose={onClose} aside={balance}>
        <div className="w-detail">
          <Thumb id={item.id} size={92} />
          <p>{about(item)}</p>
        </div>
        {(item.kind === 'comida' || item.kind === 'mueble') && <p className="muted small w-note">Tienes {quantity(owned, item.id)}</p>}
        <div className="w-buy">
          <button type="button" className="icon-btn" aria-label="Volver a la tienda" onClick={() => show(null)}>
            <IconLeft size={20} />
          </button>
          <button
            type="button"
            className="btn primary"
            disabled={state !== 'disponible' || busy}
            onClick={() => {
              setBusy(true);
              buyItem(item.id)
                .then(
                  () => onBought(item),
                  (e: Error) => onError(e.message),
                )
                .finally(() => setBusy(false));
            }}
          >
            {state === 'conseguido' ? (
              <>
                <IconCheck size={18} /> Ya lo tienes
              </>
            ) : state === 'bloqueado' ? (
              <>
                <IconLock size={18} /> Grado {g.roman}, {g.name}
              </>
            ) : state === 'sin-creditos' ? (
              `Te faltan ${num(item.price - credits)} créditos`
            ) : (
              <>
                Comprar por {num(item.price)} <IconCoin size={18} />
              </>
            )}
          </button>
        </div>
      </Panel>
    );
  }
  return (
    <Panel title="Tienda" onClose={onClose} aside={balance} tabs={<Tabs label="Secciones de la tienda" value={category} options={SHOP_CATEGORIES} onChange={setCategory} />}>
      <div className="w-grid">
        {catalogFor(category).map((i) => {
          const state = shopState(i, owned, credits, grade);
          return (
            <button key={i.id} type="button" className={`w-item ${state}`} onClick={() => show(i)}>
              {state === 'conseguido' && (
                <span className="w-count ok" aria-label="Conseguido">
                  <IconCheck size={13} />
                </span>
              )}
              {i.kind !== 'conjunto' && state !== 'conseguido' && quantity(owned, i.id) > 0 && <span className="w-count">{quantity(owned, i.id)}</span>}
              <Thumb id={i.id} />
              <strong>{i.name}</strong>
              {state === 'bloqueado' ? (
                <small className="w-price">
                  <IconLock size={13} /> Grado {gradeOf(i.grade).roman} · {i.price}
                </small>
              ) : (
                <small className="w-price">
                  <IconCoin size={14} /> {i.price}
                </small>
              )}
            </button>
          );
        })}
      </div>
    </Panel>
  );
}
