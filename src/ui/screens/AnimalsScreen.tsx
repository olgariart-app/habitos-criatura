// ANIMALES. Descubrir especies, conseguir animales y decidir quién está en la sala.
import { useState } from 'react';
import { Link } from 'react-router';
import { SPECIES, varietiesOf, varietyOf } from '../../core/game/catalog/species';
import { GRADES, ROOM_LIMIT } from '../../core/game/config/economy';
import { priceOf, type Pet } from '../../core/game/pets';
import { gradeFor } from '../../core/game/wallet';
import { useWallet } from '../../data/game/walletRepo';
import { setInRoom, useWorld } from '../../data/game/worldRepo';
import { IconCoin, IconLock, IconMinus, IconPlus } from '../components/Icons';
import { WalletPill } from '../components/WalletPill';
import { PetImage } from '../world/PetImage';
import { ScreenHeader } from './Placeholders';

function RoomCard({ pets, inRoom }: { pets: Pet[]; inRoom: Pet[] }) {
  const [message, setMessage] = useState<string | null>(null);
  const outside = pets.filter((p) => !inRoom.includes(p));
  const full = inRoom.length >= ROOM_LIMIT;
  const move = (p: Pet, enter: boolean) =>
    void setInRoom(p.id, enter).then(
      () => setMessage(null),
      (e: Error) => setMessage(e.message),
    );
  return (
    <section className="card an-room">
      <h2>
        En la sala
        <small>
          {inRoom.length} de {ROOM_LIMIT}
        </small>
      </h2>
      <ul className="an-slots">
        {inRoom.map((p) => (
          <li key={p.id}>
            <PetImage variety={p.variety} />
            <strong>{p.name}</strong>
            {pets.length > 1 && (
              <button type="button" onClick={() => move(p, false)} aria-label={`Retirar a ${p.name} de la sala`}>
                <IconMinus size={16} />
              </button>
            )}
          </li>
        ))}
        {Array.from({ length: ROOM_LIMIT - inRoom.length }, (_, i) => (
          <li key={i} className="free">
            <span>Sitio libre</span>
          </li>
        ))}
      </ul>
      {message && (
        <p className="an-message" role="status">
          {message}
        </p>
      )}
      {outside.length > 0 && (
        <>
          <h3 className="sub">Fuera de la sala</h3>
          <p className="muted small">Descansan y conservan todo: accesorios, bienestar y nombre.{full && ' Para que entre uno, retira antes a otro.'}</p>
          <ul className="an-rest">
            {outside.map((p) => (
              <li key={p.id}>
                <PetImage variety={p.variety} />
                <span>
                  <strong>{p.name}</strong>
                  <small>{varietyOf(p.variety).name}</small>
                </span>
                <button type="button" className={full ? 'wait' : ''} onClick={() => move(p, true)} aria-label={`Llevar a ${p.name} a la sala`}>
                  <IconPlus size={18} />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** El que representa a cada especie en la portada. */
const COVER = { gato: 'gato-naranja', perro: 'perro-corgi', conejo: 'conejo-belier', vaca: 'vaca-frisona', zorro: 'zorro-rojo', oso: 'oso-panda' } as const;

export function AnimalsScreen() {
  const world = useWorld();
  const wallet = useWallet();
  if (!world || !wallet) return null;
  const grade = gradeFor(wallet.xp).current.grade;
  const count = world.pets.length;
  return (
    <>
      <ScreenHeader title="Animales" subtitle={count ? undefined : 'Elige a tu primer compañero. Es un regalo.'} action={<WalletPill />} />
      {count > 0 && <RoomCard pets={world.pets} inRoom={world.inRoom} />}
      <h2 className="an-title">Descubre</h2>
      <div className="an-species">
        {SPECIES.map((s) => {
          const list = varietiesOf(s.id);
          const from = Math.min(...list.map((v) => priceOf(v, count)));
          return (
            <Link key={s.id} to={`/animales/${s.id}`} className="an-kind">
              <PetImage variety={COVER[s.id]} />
              <strong>{s.plural}</strong>
              <small>{list.length} variedades</small>
              <small className="an-price">
                {grade < s.grade ? (
                  <>
                    <IconLock size={14} /> Grado {GRADES.find((g) => g.grade === s.grade)!.roman}
                  </>
                ) : from === 0 ? (
                  'El primero, gratis'
                ) : (
                  <>
                    Desde {from} <IconCoin size={15} />
                  </>
                )}
              </small>
            </Link>
          );
        })}
      </div>
    </>
  );
}
