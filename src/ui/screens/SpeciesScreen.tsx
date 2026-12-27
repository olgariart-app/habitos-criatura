// Una especie: ver cada variedad de cerca, girarla con el dedo y llevársela a casa.
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { SPECIES, varietiesOf, type VarietyDef, type VarietyId } from '../../core/game/catalog/species';
import { GRADES } from '../../core/game/config/economy';
import type { PetStage } from '../../core/game/view';
import { adoptState, MAX_NAME, priceOf } from '../../core/game/pets';
import { gradeFor } from '../../core/game/wallet';
import { useWallet } from '../../data/game/walletRepo';
import { adoptPet, useWorld } from '../../data/game/worldRepo';
import { loadPetStage } from '../../game';
import { IconCoin, IconLeft, IconLock } from '../components/Icons';
import { Sheet } from '../components/Sheet';
import { num, WalletPill } from '../components/WalletPill';
import { PetFace, PetImage } from '../world/PetImage';

/** La imagen fija aparece al momento; el animal en 3D la sustituye cuando está listo. Si no puede, se queda la imagen. */
function Stage({ variety }: { variety: VarietyId }) {
  const host = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<PetStage | null>(null);
  const [shown, setShown] = useState<VarietyId | null>(null);
  useEffect(() => {
    let alive = true;
    let made: PetStage | null = null;
    loadPetStage()
      .then((m) => {
        if (!alive || !host.current) return;
        made = m.mountPetStage(host.current);
        setStage(made);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
      made?.dispose();
    };
  }, []);
  useEffect(() => {
    let alive = true;
    stage?.show(variety).then(
      () => alive && setShown(variety),
      () => undefined,
    );
    return () => {
      alive = false;
    };
  }, [stage, variety]);
  const live = shown === variety;
  return (
    <div className="an-stage">
      <PetImage key={variety} variety={variety} className={`an-still ${live ? 'off' : ''}`} lazy={false} />
      <div ref={host} className={`an-live ${live ? 'on' : ''}`} />
      {live && <small>Gíralo con el dedo</small>}
    </div>
  );
}

const TRAITS = [
  { id: 'calma', name: 'Calma' },
  { id: 'curiosidad', name: 'Curiosidad' },
  { id: 'juego', name: 'Juego' },
  { id: 'cercania', name: 'Cercanía' },
] as const;

/** Ponerle nombre y llevárselo; después, dónde está. */
function AdoptSheet({ variety, price, onClose }: { variety: VarietyDef; price: number; onClose: () => void }) {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ name: string; inRoom: boolean } | null>(null);
  if (done)
    return (
      <Sheet title={`${done.name} ya está contigo`} onClose={onClose}>
        <div className="an-done">
          <PetImage variety={variety.id} lazy={false} />
          <p>{done.inRoom ? 'Te espera en la sala.' : 'La sala está completa, así que descansa fuera. Puedes cambiar quién está dentro cuando quieras.'}</p>
        </div>
        <div className="dialog-actions">
          <button type="button" className="btn secondary" onClick={() => navigate('/animales')}>
            Ver mis animales
          </button>
          {done.inRoom && (
            <button type="button" className="btn primary" onClick={() => navigate('/mundo')}>
              Ir a Mi mundo
            </button>
          )}
        </div>
      </Sheet>
    );
  return (
    <Sheet title="¿Cómo se llama?" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setBusy(true);
          adoptPet(variety.id, name)
            .then(
              ({ inRoom }) => setDone({ name: name.trim(), inRoom }),
              (x: Error) => setError(x.message),
            )
            .finally(() => setBusy(false));
        }}
      >
        <div className="an-naming">
          <PetFace variety={variety.id} size={72} />
          <label className="field">
            {variety.name}
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Su nombre" maxLength={MAX_NAME} autoComplete="off" enterKeyHint="done" autoFocus />
          </label>
        </div>
        {error && <p className="form-error">{error}</p>}
        <button className="btn primary block-btn" disabled={busy || !name.trim()}>
          {price ? (
            <>
              Conseguir por {num(price)} <IconCoin size={18} />
            </>
          ) : (
            'Llevármelo a casa'
          )}
        </button>
      </form>
    </Sheet>
  );
}

export function SpeciesScreen() {
  const { species } = useParams();
  const [query, setQuery] = useSearchParams();
  const world = useWorld();
  const wallet = useWallet();
  const [adopting, setAdopting] = useState<{ variety: VarietyDef; price: number } | null>(null);
  const def = SPECIES.find((s) => s.id === species);
  if (!def) return <Navigate to="/animales" replace />;
  if (!world || !wallet) return null;
  const list = varietiesOf(def.id);
  const variety = list.find((v) => v.id === query.get('v')) ?? list[0];
  const count = world.pets.length;
  const mine = world.pets.filter((p) => p.variety === variety.id);
  const grade = gradeFor(wallet.xp).current.grade;
  const price = priceOf(variety, count);
  const state = adoptState(variety, count, wallet.credits, grade);
  const need = GRADES.find((g) => g.grade === variety.grade)!;
  return (
    <div className="an-page">
      <header className="an-head">
        <Link to="/animales" className="back">
          <IconLeft size={18} /> Animales
        </Link>
        <WalletPill />
      </header>
      <Stage variety={variety.id} />
      <div className="an-faces" role="radiogroup" aria-label={`Variedades de ${def.plural.toLowerCase()}`}>
        {list.map((v) => (
          <button key={v.id} type="button" role="radio" aria-checked={v.id === variety.id} aria-label={v.name} className={v.id === variety.id ? 'on' : ''} onClick={() => setQuery({ v: v.id }, { replace: true })}>
            <PetFace variety={v.id} size={54} />
          </button>
        ))}
      </div>
      <section className="an-about">
        <h1>{variety.name}</h1>
        <p>{variety.about}</p>
        {mine.length > 0 && <p className="muted small">Ya vive contigo: {mine.map((p) => p.name).join(', ')}.</p>}
        <h2>
          {def.trait}. <span>{def.about}</span>
        </h2>
        <dl className="an-traits">
          {TRAITS.map((t) => (
            <div key={t.id}>
              <dt>{t.name}</dt>
              <dd className="thin-bar">
                <span style={{ width: `${Math.min(100, def.personality[t.id] * 50)}%` }} />
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <div className="an-buy">
        <button type="button" className="btn primary block-btn" disabled={state !== 'disponible'} onClick={() => setAdopting({ variety, price })}>
          {state === 'bloqueado' ? (
            <>
              <IconLock size={18} /> Llega en el grado {need.roman}, {need.name}
            </>
          ) : state === 'sin-creditos' ? (
            <>
              {num(price)} <IconCoin size={18} /> · te faltan {num(price - wallet.credits)}
            </>
          ) : price ? (
            <>
              Conseguir por {num(price)} <IconCoin size={18} />
            </>
          ) : (
            'Llevármelo a casa, gratis'
          )}
        </button>
      </div>
      {adopting && <AdoptSheet {...adopting} onClose={() => setAdopting(null)} />}
    </div>
  );
}
