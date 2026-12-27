// Actividades: sesiones compartidas con la mascota y paseos.
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { KEEPSAKES, SPOTS } from '../../core/game/catalog/neighbourhood';
import { SESSIONS } from '../../core/game/sessions';
import type { Pet } from '../../core/game/pets';
import type { SharedKind } from '../../core/game/petSim';
import { walkMinutes, type OngoingWalk } from '../../core/game/walks';
import { addManualWalk, deleteWalk, endWalk, startSession, startWalk, useSessionLog, useStroll, useWalks } from '../../data/game/worldRepo';
import { IconClose, IconLeaf, IconRest, IconTimer, IconWalk } from '../components/Icons';
import { Panel } from './Panel';
import { PetFace } from './PetImage';

const ICON: Record<SharedKind, typeof IconTimer> = { concentracion: IconTimer, descanso: IconRest, respiracion: IconLeaf };
const day = (iso: string) => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
const hour = (iso: string) => new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
const mins = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60 ? `${m % 60} min` : ''}`.trim());

type Props = { show: 'actividades' | 'paseos'; pet: Pet; pets: Pet[]; /** Las que están en la sala. */ inRoom: Pet[]; walk: OngoingWalk | null; now: Date; onStarted: () => void; onError: (m: string) => void; onClose: () => void };

export function ActivitiesPanel({ show, pet, pets, inRoom, walk, now, onStarted, onError, onClose }: Props) {
  const [chosen, setChosen] = useState<Record<SharedKind, number>>({ concentracion: 25, descanso: 10, respiracion: 3 });
  const [manual, setManual] = useState('');
  const log = useSessionLog();
  const walks = useWalks();
  const nameOf = (id: string) => pets.find((p) => p.id === id)?.name ?? 'tu mascota';
  const run = (p: Promise<unknown>) => p.catch((e: Error) => onError(e.message));
  const total = (log ?? []).reduce((s, x) => s + Math.round((Date.parse(x.endedAt) - Date.parse(x.startedAt)) / 60_000), 0);
  return (
    <Panel title={show === 'paseos' ? 'Paseos' : `Actividades con ${pet.name}`} onClose={onClose}>
      {show === 'actividades' ? (
        <>
          {SESSIONS.map((s) => {
            const Icon = ICON[s.kind];
            return (
              <div key={s.kind} className={`w-session ${s.kind}`}>
                <span className="w-session-icon">
                  <Icon size={24} />
                </span>
                <div>
                  <strong>{s.name}</strong>
                  <small>{s.about}</small>
                  <div className="w-minutes" role="radiogroup" aria-label={`Duración de ${s.name}`}>
                    {s.minutes.map((m) => (
                      <button key={m} type="button" role="radio" aria-checked={chosen[s.kind] === m} className={chosen[s.kind] === m ? 'on' : ''} onClick={() => setChosen((c) => ({ ...c, [s.kind]: m }))}>
                        {m} min
                      </button>
                    ))}
                    <button type="button" className="go" onClick={() => run(startSession({ kind: s.kind, petId: pet.id, minutes: chosen[s.kind] }).then(onStarted))}>
                      Empezar
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          {!!log?.length && (
            <p className="muted small w-note">
              {log.length === 1 ? 'Una actividad juntos' : `${log.length} actividades juntos`}, {mins(total)} en total.
            </p>
          )}
        </>
      ) : (
        <>
          <Neighbourhood pet={pet} inRoom={inRoom} />
          <h3 className="sub">Un paseo de verdad</h3>
          {walk ? (
            <div className="w-walk on">
              <IconWalk size={26} />
              <span>
                <strong>De paseo con {nameOf(walk.petId)}</strong>
                <small>
                  Desde las {hour(walk.startedAt)} · {mins(Math.max(0, Math.floor((now.getTime() - Date.parse(walk.startedAt)) / 60_000)))}
                </small>
              </span>
              <button type="button" className="btn primary small-btn" onClick={() => run(endWalk())}>
                Terminar
              </button>
            </div>
          ) : (
            <div className="w-walk">
              <IconWalk size={26} />
              <span>
                <strong>Cronometrar un paseo</strong>
                <small>Cuenta el tiempo aunque cierres la app</small>
              </span>
              <button type="button" className="btn primary small-btn" onClick={() => run(startWalk(pet.id))}>
                Empezar
              </button>
            </div>
          )}
          <form
            className="w-adopt"
            onSubmit={(e) => {
              e.preventDefault();
              run(addManualWalk(pet.id, Math.round(Number(manual.replace(',', '.')))).then(() => setManual('')));
            }}
          >
            <input inputMode="numeric" value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Minutos de un paseo hecho" aria-label="Minutos de un paseo hecho" />
            <button className="btn secondary" disabled={!manual.trim()}>
              Añadir
            </button>
          </form>
          {!!walks?.length && (
            <ul className="plain-list w-walks">
              {walks.slice(0, 20).map((w) => (
                <li key={w.id}>
                  <span>
                    <strong>{mins(walkMinutes(w))}</strong> con {nameOf(w.petId)}
                    <small>
                      {day(w.startedAt)} · {w.how === 'manual' ? 'añadido a mano' : 'con temporizador'}
                    </small>
                  </span>
                  <button type="button" className="icon-btn" aria-label="Borrar este paseo" onClick={() => run(deleteWalk(w.id))}>
                    <IconClose size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="muted small w-note">Los pasos de Apple Salud no están conectados: una app web no puede leerlos. Aquí solo se guarda el tiempo.</p>
        </>
      )}
    </Panel>
  );
}

/** Salida al barrio virtual: quién viene y qué se ha ido descubriendo. */
function Neighbourhood({ pet, inRoom }: { pet: Pet; inRoom: Pet[] }) {
  const nav = useNavigate();
  const stroll = useStroll();
  const [stay, setStay] = useState<string[]>([]);
  // La elegida siempre va, y va delante.
  const going = [pet, ...inRoom.filter((p) => p.id !== pet.id && !stay.includes(p.id))];
  const found = (stroll?.keepsakes ?? []).flatMap((id) => KEEPSAKES.find((k) => k.id === id)?.name ?? []);
  return (
    <section className="w-street">
      <div>
        <strong>Pasear por el barrio</strong>
        <small>Unas tiendas, el parque y la plaza de la fuente</small>
      </div>
      {inRoom.length > 1 && (
        <div className="w-company" role="group" aria-label="Quién viene">
          {[pet, ...inRoom.filter((p) => p.id !== pet.id)].map((p) => {
            const on = going.includes(p);
            return (
              <button key={p.id} type="button" aria-pressed={on} disabled={p.id === pet.id} className={on ? 'on' : ''} onClick={() => setStay((s) => (on ? [...s, p.id] : s.filter((x) => x !== p.id)))}>
                <PetFace variety={p.variety} size={32} /> {p.name}
              </button>
            );
          })}
        </div>
      )}
      <button type="button" className="btn primary" onClick={() => nav(`/mundo/paseo?con=${going.map((p) => p.id).join(',')}`)}>
        Salir a la calle
      </button>
      {!!stroll?.spots.length && (
        <small>
          {stroll.spots.length} de {SPOTS.length} rincones conocidos{found.length ? `. Recuerdos: ${found.join(', ').toLowerCase()}.` : '.'}
        </small>
      )}
    </section>
  );
}
