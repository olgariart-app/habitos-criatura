// Personalizar una mascota: su nombre y sus accesorios. El pelo es el de su variedad y no se cambia.
import { useEffect, useState } from 'react';
import { ITEMS, type WearItem, type WearSlot } from '../../core/game/catalog/items';
import { speciesOf, varietyOf } from '../../core/game/catalog/species';
import { MAX_NAME, type Pet } from '../../core/game/pets';
import { quantity, type Owned } from '../../core/game/shop';
import { renamePet, wearItem } from '../../data/game/worldRepo';
import { Panel, Thumb } from './Panel';

const SLOTS: { id: WearSlot; name: string }[] = [
  { id: 'cabeza', name: 'Cabeza' },
  { id: 'gafas', name: 'Gafas' },
  { id: 'cuello', name: 'Cuello' },
];

export function PetPanel({ pet, owned, onClose, onShop, onError }: { pet: Pet; owned: Owned; onClose: () => void; onShop: () => void; onError: (m: string) => void }) {
  const [name, setName] = useState(pet.name);
  useEffect(() => setName(pet.name), [pet.id, pet.name]);
  const run = (p: Promise<unknown>) => p.catch((e: Error) => onError(e.message));
  const saveName = () => {
    if (!name.trim()) setName(pet.name);
    else if (name.trim() !== pet.name) run(renamePet(pet.id, name));
  };
  const wears = ITEMS.filter((i): i is WearItem => i.kind === 'accesorio' && quantity(owned, i.id) > 0);
  return (
    <Panel
      title={pet.name}
      onClose={() => {
        saveName();
        onClose();
      }}
    >
      <label className="field w-name">
        Nombre
        <input value={name} maxLength={MAX_NAME} onChange={(e) => setName(e.target.value)} onBlur={saveName} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} enterKeyHint="done" autoComplete="off" />
      </label>
      <p className="muted small w-note">
        {varietyOf(pet.variety).name} · {speciesOf(pet.species).about}
      </p>
      {wears.length ? (
        SLOTS.map((s) => {
          const list = wears.filter((w) => w.slot === s.id);
          if (!list.length) return null;
          return (
            <div key={s.id}>
              <h3 className="sub">{s.name}</h3>
              <div className="w-grid">
                {list.map((w) => {
                  const on = pet.worn[s.id] === w.id;
                  return (
                    <button key={w.id} type="button" className={`w-item ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => run(wearItem(pet.id, s.id, on ? null : w.id))}>
                      <Thumb id={w.id} />
                      <strong>{w.name}</strong>
                      <small>{on ? 'Puesto' : 'Poner'}</small>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })
      ) : (
        <div className="w-empty">
          <p>Aún no tienes accesorios.</p>
          <button type="button" className="btn primary small-btn" onClick={onShop}>
            Ver en la tienda
          </button>
        </div>
      )}
    </Panel>
  );
}
