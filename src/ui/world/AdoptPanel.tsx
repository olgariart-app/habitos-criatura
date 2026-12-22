// Elegir una mascota nueva: especie, color y nombre. Se ve en la habitación mientras se elige.
import { useState } from 'react';
import { PET_COLORS, SPECIES, type Look, type SpeciesId } from '../../core/game/catalog/species';
import { MAX_NAME } from '../../core/game/pets';
import { PetFace } from './PetFace';
import { Panel } from './Panel';
import { Swatches } from './Swatches';

export type Candidate = { species: SpeciesId; look: Look };

export function AdoptPanel({ value, first, onChange, onAdopt, onClose }: { value: Candidate; first: boolean; onChange: (species: SpeciesId, color?: string) => void; onAdopt: (name: string) => Promise<void>; onClose: () => void }) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const def = SPECIES.find((s) => s.id === value.species)!;
  return (
    <Panel title={first ? 'Elige tu mascota' : 'Nueva mascota'} onClose={onClose}>
      <div className="w-species" role="radiogroup" aria-label="Especie">
        {SPECIES.map((s) => (
          <button key={s.id} type="button" role="radio" aria-checked={s.id === value.species} className={s.id === value.species ? 'on' : ''} onClick={() => onChange(s.id)}>
            <PetFace species={s.id} look={s.id === value.species ? value.look : { color: s.defaultColor, mark: 'liso', markColor: s.defaultMarkColor }} size={44} />
            <strong>{s.name}</strong>
            <small>{s.trait}</small>
          </button>
        ))}
      </div>
      <p className="muted small w-note">{def.about}</p>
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
        <button className="btn primary" disabled={busy}>
          {first ? 'Empezar' : 'Adoptar'}
        </button>
      </form>
    </Panel>
  );
}
