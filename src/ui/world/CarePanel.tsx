// Cuidar: cómo está la mascota y qué se le puede dar de comer.
import { ITEMS, type FoodItem } from '../../core/game/catalog/items';
import type { Pet } from '../../core/game/pets';
import { quantity, type Owned } from '../../core/game/shop';
import { canRescue, isSated, isTreated, MOOD_TEXT, moodOf, wellbeingAt } from '../../core/game/wellbeing';
import { IconCall, IconCare, IconEdit } from '../components/Icons';
import { foodBrief, FoodSections } from './FoodSections';
import { Panel, Thumb } from './Panel';

const FOODS = ITEMS.filter((i): i is FoodItem => i.kind === 'comida');

export function Wellbeing({ pet, now, compact = false }: { pet: Pet; now: Date; compact?: boolean }) {
  const level = wellbeingAt(pet.fed, now);
  const mood = moodOf(level);
  return (
    <div className={`w-well ${mood}`}>
      <span className="w-mood">
        <i />
        {MOOD_TEXT[mood].name}
      </span>
      <span className="bar" role="meter" aria-label="Bienestar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(level)}>
        <span style={{ width: `${level}%` }} />
      </span>
      {!compact && <small>{isTreated(pet.fed, now) ? 'Está de muy buen humor' : mood === 'activo' && isSated(pet.fed, now) ? 'Ha comido muy bien y tardará más en tener hambre' : MOOD_TEXT[mood].hint}</small>}
    </div>
  );
}

type Props = { pet: Pet; owned: Owned; now: Date; onFeed: (food: FoodItem) => void; onRescue: () => void; onCall: () => void; onCustomize: () => void; onShop?: () => void; onClose: () => void };

export function CarePanel({ pet, owned, now, onFeed, onRescue, onCall, onCustomize, onShop, onClose }: Props) {
  const have = FOODS.filter((f) => quantity(owned, f.id) > 0);
  return (
    <Panel title={`Cuidar a ${pet.name}`} onClose={onClose}>
      <Wellbeing pet={pet} now={now} />
      {canRescue(pet.fed, now) && (
        <button type="button" className="w-rescue" onClick={onRescue}>
          <IconCare size={22} />
          <span>
            <strong>Ración de recuperación</strong>
            <small>Gratis siempre que la necesite</small>
          </span>
        </button>
      )}
      <FoodSections
        foods={have}
        tile={(f) => (
          <button key={f.id} type="button" className="w-item" onClick={() => onFeed(f)} aria-label={`Dar ${f.name}, quedan ${quantity(owned, f.id)}`}>
            <span className="w-count">{quantity(owned, f.id)}</span>
            <Thumb id={f.id} size={76} />
            <strong>{f.name}</strong>
            <small>{foodBrief(f)}</small>
          </button>
        )}
      />
      {!have.length && <p className="muted small">No queda comida en el inventario.</p>}
      <div className="row-actions w-actions">
        <button type="button" className="btn secondary small-btn" onClick={onCall}>
          <IconCall size={18} /> Llamar
        </button>
        <button type="button" className="btn secondary small-btn" onClick={onCustomize}>
          <IconEdit size={18} /> Personalizar
        </button>
        {onShop && (
          <button type="button" className="btn link" onClick={onShop}>
            Conseguir comida
          </button>
        )}
      </div>
    </Panel>
  );
}
