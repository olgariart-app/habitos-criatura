// Elegir una mascota nueva: especie, color y nombre. Se ve en la habitación mientras se elige.
import { useState } from 'react';
import { defaultLook, PET_COLORS, SPECIES, type Look, type SpeciesId } from '../../core/game/catalog/species';
import { GRADES, type Grade } from '../../core/game/config/economy';
import { adoptState, exoticOf, MAX_NAME } from '../../core/game/pets';
import { IconCoin, IconLock } from '../components/Icons';
import { PetFace } from './PetFace';
import { Panel } from './Panel';
import { Swatches } from './Swatches';

export type Candidate = { species: SpeciesId; look: Look };

const romanOf = (g: Grade) => GRADES.find((x) => x.grade === g)!.roman;
/** Primero las básicas; después las exóticas, de la más cercana a la más lejana. */
const GROUPS = [
  { title: 'Para empezar', list: SPECIES.filter((s) => !exoticOf(s.id)) },
  { title: 'Exóticas', list: SPECIES.filter((s) => exoticOf(s.id)).sort((a, b) => exoticOf(a.id)!.price - exoticOf(b.id)!.price) },
];

export function AdoptPanel({ value, first, credits, grade, onChange, onAdopt, onClose }: { value: Candidate; first: boolean; credits: number; grade: Grade; onChange: (species: SpeciesId, color?: string) => void; onAdopt: (name: string) => Promise<void>; onClose: () => void }) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const def = SPECIES.find((s) => s.id === value.species)!;
  const exotic = exoticOf(def.id);
  const state = adoptState(def.id, credits, grade);
  return (
    <Panel title={first ? 'Elige tu mascota' : 'Nueva mascota'} onClose={onClose}>
      <div role="radiogroup" aria-label="Especie">
        {GROUPS.map(({ title, list }) => (
          <section key={title}>
            <h3 className="w-group">{title}</h3>
            <div className="w-species">
              {list.map((s) => {
                const x = exoticOf(s.id);
                const locked = !!x && grade < x.grade;
                return (
                  <button key={s.id} type="button" role="radio" aria-checked={s.id === value.species} className={s.id === value.species ? 'on' : ''} onClick={() => onChange(s.id)}>
                    <PetFace species={s.id} look={s.id === value.species ? value.look : defaultLook(s.id)} size={44} />
                    <strong>{s.name}</strong>
                    {x ? (
                      <small className="w-price">
                        {locked ? <IconLock size={13} /> : <IconCoin size={14} />} {locked && `Grado ${romanOf(x.grade)} · `}
                        {x.price}
                      </small>
                    ) : (
                      <small>{s.trait}</small>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      <p className="muted small w-note">
        {def.about}
        {state === 'bloqueado' && ` Se podrá adoptar desde el grado ${romanOf(exotic!.grade)}.`}
        {state === 'sin-creditos' && ` Te faltan ${exotic!.price - credits} créditos.`}
      </p>
      <Swatches label="Color" colors={PET_COLORS} value={value.look.color} onChange={(c) => onChange(value.species, c)} />
      <form
        className="w-adopt"
        onSubmit={(e) => {
          e.preventDefault();
          setBusy(true);
          onAdopt(name || def.name).finally(() => setBusy(false));
        }}
      >
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={`Nombre (${def.name})`} aria-label="Nombre" maxLength={MAX_NAME} autoComplete="off" enterKeyHint="done" />
        <button className="btn primary" disabled={busy || state !== 'disponible'}>
          {first ? 'Empezar' : 'Adoptar'}
          {exotic && (
            <>
              {' '}
              <IconCoin size={15} /> {exotic.price}
            </>
          )}
        </button>
      </form>
    </Panel>
  );
}
