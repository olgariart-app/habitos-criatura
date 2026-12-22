// Actividades: sesiones compartidas con la mascota y paseos.
import { useState } from 'react';
import { SESSIONS } from '../../core/game/sessions';
import type { Pet } from '../../core/game/pets';
import type { SharedKind } from '../../core/game/petSim';
import { walkMinutes, type OngoingWalk } from '../../core/game/walks';
import { addManualWalk, deleteWalk, endWalk, startSession, startWalk, useSessionLog, useWalks } from '../../data/game/worldRepo';
import { IconClose, IconLeaf, IconRest, IconTimer, IconWalk } from '../components/Icons';
import { Panel, Tabs } from './Panel';

const ICON: Record<SharedKind, typeof IconTimer> = { concentracion: IconTimer, descanso: IconRest, respiracion: IconLeaf };
const day = (iso: string) => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
const hour = (iso: string) => new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
const mins = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60 ? `${m % 60} min` : ''}`.trim());

type Props = { pet: Pet; pets: Pet[]; walk: OngoingWalk | null; now: Date; onStarted: () => void; onError: (m: string) => void; onClose: () => void };

export function ActivitiesPanel({ pet, pets, walk, now, onStarted, onError, onClose }: Props) {
  const [tab, setTab] = useState<'sesiones' | 'paseos'>('sesiones');
  const [chosen, setChosen] = useState<Record<SharedKind, number>>({ concentracion: 25, descanso: 10, respiracion: 3 });
  const [manual, setManual] = useState('');
  const log = useSessionLog();
  const walks = useWalks();
  const nameOf = (id: string) => pets.find((p) => p.id === id)?.name ?? 'tu mascota';
  const run = (p: Promise<unknown>) => p.catch((e: Error) => onError(e.message));
  const total = (log ?? []).reduce((s, x) => s + Math.round((Date.parse(x.endedAt) - Date.parse(x.startedAt)) / 60_000), 0);
  return (
    <Panel title="Actividades" onClose={onClose} tabs={<Tabs label="Actividades" value={tab} onChange={setTab} options={[{ id: 'sesiones', name: `Con ${pet.name}` }, { id: 'paseos', name: 'Paseos' }]} />}>
      {tab === 'sesiones' ? (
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
                <strong>Salir de paseo</strong>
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
