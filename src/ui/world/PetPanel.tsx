// Personalizar una mascota: nombre, color, marcas y accesorios.
import { useEffect, useState } from 'react';
import { ITEMS, type WearItem, type WearSlot } from '../../core/game/catalog/items';
import { MARK_COLORS, MARKS, PET_COLORS, speciesOf } from '../../core/game/catalog/species';
import { MAX_NAME, type Pet } from '../../core/game/pets';
import { quantity, type Owned } from '../../core/game/shop';
import { renamePet, setLook, wearItem } from '../../data/game/worldRepo';
import { Panel, Tabs, Thumb } from './Panel';
import { Swatches } from './Swatches';

const SLOTS: { id: WearSlot; name: string }[] = [
  { id: 'cabeza', name: 'Cabeza' },
  { id: 'gafas', name: 'Gafas' },
  { id: 'cuello', name: 'Cuello' },
];

export function PetPanel({ pet, owned, onClose, onShop, onError }: { pet: Pet; owned: Owned; onClose: () => void; onShop: () => void; onError: (m: string) => void }) {
  const [tab, setTab] = useState<'aspecto' | 'accesorios'>('aspecto');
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
      tabs={<Tabs label="Personalizar" value={tab} onChange={setTab} options={[{ id: 'aspecto', name: 'Aspecto' }, { id: 'accesorios', name: 'Accesorios' }]} />}
    >
      {tab === 'aspecto' ? (
        <>
          <label className="field w-name">
            Nombre
            <input value={name} maxLength={MAX_NAME} onChange={(e) => setName(e.target.value)} onBlur={saveName} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} enterKeyHint="done" autoComplete="off" />
          </label>
          <h3 className="sub">Color</h3>
          <Swatches label="Color" colors={PET_COLORS} value={pet.look.color} onChange={(color) => run(setLook(pet.id, { color }))} />
          <h3 className="sub">Marcas</h3>
          <div className="w-marks">
            {MARKS.map((m) => (
              <button key={m.id} type="button" className={`chip ${pet.look.mark === m.id ? 'on' : ''}`} aria-pressed={pet.look.mark === m.id} onClick={() => run(setLook(pet.id, { mark: m.id }))}>
                {m.name}
              </button>
            ))}
          </div>
          {pet.look.mark !== 'liso' && <Swatches label="Color de las marcas" colors={MARK_COLORS} value={pet.look.markColor} onChange={(markColor) => run(setLook(pet.id, { markColor }))} />}
          <p className="muted small w-note">
            {speciesOf(pet.species).name} · {speciesOf(pet.species).about}
          </p>
        </>
      ) : wears.length ? (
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
