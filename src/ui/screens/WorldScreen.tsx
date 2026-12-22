// MI MUNDO. Une los datos guardados, el simulador de comportamiento y la escena 3D, y pone los
// controles encima. La escena se descarga solo al abrir esta pantalla.
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import type { FoodItem } from '../../core/game/catalog/items';
import { defaultLook, SPECIES } from '../../core/game/catalog/species';
import { GRADES, MAX_PETS } from '../../core/game/config/economy';
import { canAdopt, nextSlotGrade } from '../../core/game/pets';
import { PetSim } from '../../core/game/petSim';
import type { GameViewProps, ViewMode, ViewPet } from '../../core/game/view';
import { gradeFor } from '../../core/game/wallet';
import { isTreated, moodOf, wellbeingAt } from '../../core/game/wellbeing';
import { adoptPet, feedPet, rescuePet, selectPet, useWorld } from '../../data/game/worldRepo';
import { useWallet } from '../../data/game/walletRepo';
import { loadGameView } from '../../game';
import { IconBall, IconCall, IconCare, IconClose, IconEdit, IconLock, IconPlus } from '../components/Icons';
import { WalletPill } from '../components/WalletPill';
import { AdoptPanel, type Candidate } from '../world/AdoptPanel';
import { CarePanel, Wellbeing } from '../world/CarePanel';
import { PetFace } from '../world/PetFace';
import { PetPanel } from '../world/PetPanel';

const GameView = lazy(loadGameView);
type PanelId = 'cuidar' | 'mascota' | 'adoptar';

/** La hora, para que el bienestar se actualice solo mientras se mira. */
function useNow(ms: number): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const t = setInterval(tick, ms);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [ms]);
  return now;
}

export function WorldScreen() {
  const navigate = useNavigate();
  const world = useWorld();
  const wallet = useWallet();
  const now = useNow(30_000);
  const [sim] = useState(() => new PetSim());
  const [panel, setPanel] = useState<PanelId | null>(null);
  const [playing, setPlaying] = useState(false);
  const [candidate, setCandidate] = useState<Candidate>({ species: 'boro', look: defaultLook('boro') });
  const [near, setNear] = useState(false); // primer plano: caricias y comida
  const [quiet, setQuiet] = useState(false); // con un gesto en marcha los controles se apartan
  const [toast, setToast] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const nearTimer = useRef(0);
  const toastTimer = useRef(0);

  const say = useCallback((m: string) => {
    setToast(m);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);
  const closeUp = useCallback((ms: number) => {
    setNear(true);
    clearTimeout(nearTimer.current);
    nearTimer.current = window.setTimeout(() => setNear(false), ms);
  }, []);
  useEffect(
    () => () => {
      clearTimeout(nearTimer.current);
      clearTimeout(toastTimer.current);
    },
    [],
  );

  const pets = world?.pets;
  const first = pets?.length === 0;
  const adopting = first || panel === 'adoptar';
  const selected = pets?.find((p) => p.id === world?.selected) ?? pets?.[0];

  // --- Del dato guardado al simulador y a la escena
  const viewPets = useMemo<ViewPet[]>(() => {
    if (adopting) return [{ id: `nueva-${candidate.species}`, species: candidate.species, look: candidate.look, worn: {} }];
    return (pets ?? []).map(({ id, species, look, worn }) => ({ id, species, look, worn }));
  }, [adopting, candidate, pets]);
  const itemsKey = world && JSON.stringify(world.room.items);
  const room = world?.room;
  useMemo(() => {
    if (room) sim.setRoom(room.items);
    // Solo cuando cambian de verdad los objetos: volver a ponerlos detendría a las mascotas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sim, itemsKey]);
  const inputs = adopting
    ? viewPets.map((p) => ({ id: p.id, species: p.species, mood: 'activo' as const, treated: false }))
    : (pets ?? []).map((p) => ({ id: p.id, species: p.species, mood: moodOf(wellbeingAt(p.fed, now)), treated: isTreated(p.fed, now) }));
  const inputsKey = JSON.stringify(inputs);
  useMemo(() => {
    if (!room) return;
    sim.setPets(JSON.parse(inputsKey) as typeof inputs);
    if (adopting) sim.call(sim.pets[0].id);
  }, [sim, inputsKey, adopting, !room]);

  if (!world || !room) return <div className="world" />;

  const grade = gradeFor(wallet?.xp ?? 0).current.grade;
  const slots = MAX_PETS[grade];
  const next = GRADES.find((g) => g.grade === nextSlotGrade(world.pets.length));
  const mode: ViewMode = adopting || panel === 'mascota' || near ? 'cerca' : playing ? 'amplia' : 'seguir';
  const covered = first || panel ? 0.42 : 0;
  const busy = quiet || near;

  const act = (p: Promise<unknown>) => p.catch((e: Error) => say(e.message));
  const feedNow = (food: FoodItem) => {
    if (!selected) return;
    act(
      feedPet(selected.id, food.id).then(() => {
        setPanel(null);
        sim.serve(selected.id, food.color);
        closeUp(8500);
      }),
    );
  };
  const rescueNow = () => {
    if (!selected) return;
    act(
      rescuePet(selected.id).then(() => {
        setPanel(null);
        sim.serve(selected.id, '#e0b27a');
        closeUp(8500);
      }),
    );
  };

  const view: GameViewProps = {
    sim,
    pets: viewPets,
    room,
    mode,
    focusId: adopting ? viewPets[0].id : (selected?.id ?? null),
    covered,
    onReady: () => setReady(true),
    onTapPet: (id) => {
      if (adopting) return sim.stroke(id);
      if (id !== selected?.id) return void selectPet(id);
      sim.stroke(id);
      if (!panel) closeUp(2600);
    },
    onGesture: (kind) => {
      setQuiet(kind !== null);
      if (kind === 'caricia' && !panel && !adopting) {
        clearTimeout(nearTimer.current);
        setNear(true);
      } else if (kind === null && near) closeUp(1800);
    },
    onTapFloor: (at) => {
      if (panel) return setPanel(null);
      if (selected && !adopting) sim.goTo(selected.id, at);
    },
    onThrow: (dir) => {
      if (adopting || !selected) return;
      sim.throwBall(selected.id, dir);
    },
  };

  return (
    <div className={`world ${busy ? 'busy' : ''} ${panel || first ? 'with-panel' : ''}`}>
      <div className={`w-scene ${ready ? 'ready' : ''}`}>
        <Suspense fallback={null}>
          <GameView {...view} />
        </Suspense>
      </div>
      {!ready && <p className="w-loading">Preparando la habitación</p>}

      <header className="w-top">
        <WalletPill />
        {!first && (
          <div className="w-pets" role="radiogroup" aria-label="Mascota en primer plano">
            {world.pets.map((p) => (
              <button key={p.id} type="button" role="radio" aria-checked={p.id === selected?.id} aria-label={p.name} className={p.id === selected?.id ? 'on' : ''} onClick={() => selectPet(p.id)}>
                <PetFace species={p.species} look={p.look} />
              </button>
            ))}
            {world.pets.length < MAX_PETS[5] && (
              <button
                type="button"
                className="add"
                aria-label="Añadir otra mascota"
                onClick={() => {
                  if (!canAdopt(world.pets.length, grade)) return say(`Tu grado permite ${slots} mascotas. La siguiente plaza llega en el grado ${next?.roman}, ${next?.name}.`);
                  const free = SPECIES.find((s) => !world.pets.some((p) => p.species === s.id)) ?? SPECIES[0];
                  setCandidate({ species: free.id, look: defaultLook(free.id) });
                  setPanel('adoptar');
                }}
              >
                {canAdopt(world.pets.length, grade) ? <IconPlus size={18} /> : <IconLock size={16} />}
              </button>
            )}
          </div>
        )}
      </header>

      {toast && (
        <p className="w-toast" role="status">
          {toast}
        </p>
      )}

      {selected && !panel && !first && (
        <div className="w-bottom">
          {playing ? (
            <div className="w-play">
              <p>Desliza la pelota para lanzarla</p>
              <div>
                <button type="button" className="btn primary small-btn" onClick={() => sim.throwBall(selected.id) || say('Coloca una pelota en la habitación para jugar.')}>
                  <IconBall size={18} /> Lanzar
                </button>
                <button type="button" className="btn secondary small-btn" onClick={() => world.pets.forEach((p) => sim.call(p.id))}>
                  <IconCall size={18} /> Llamar
                </button>
                <button type="button" className="icon-btn" aria-label="Dejar de jugar" onClick={() => setPlaying(false)}>
                  <IconClose size={18} />
                </button>
              </div>
            </div>
          ) : (
            <>
              <button type="button" className="w-card" onClick={() => setPanel('mascota')} aria-label={`Personalizar a ${selected.name}`}>
                <strong>{selected.name}</strong>
                <IconEdit size={15} />
                <Wellbeing pet={selected} now={now} compact />
              </button>
              <nav className="w-dock" aria-label="Acciones">
                <button type="button" onClick={() => setPanel('cuidar')}>
                  <IconCare />
                  Cuidar
                </button>
                <button type="button" onClick={() => setPlaying(true)}>
                  <IconBall />
                  Jugar
                </button>
              </nav>
            </>
          )}
        </div>
      )}

      {adopting && (
        <AdoptPanel
          value={candidate}
          first={first}
          onChange={(species, color) => setCandidate((c) => ({ species, look: color ? { ...c.look, color } : species === c.species ? c.look : defaultLook(species) }))}
          onAdopt={(name) =>
            adoptPet(candidate.species, name, candidate.look).then(
              (id) => {
                setPanel(null);
                setTimeout(() => sim.call(id), 400); // ya en la habitación, se acerca a saludar
              },
              (e: Error) => say(e.message),
            )
          }
          onClose={() => (first ? navigate('/habitos') : setPanel(null))}
        />
      )}
      {selected && panel === 'cuidar' && (
        <CarePanel
          pet={selected}
          owned={world.owned}
          now={now}
          onFeed={feedNow}
          onRescue={rescueNow}
          onCall={() => {
            setPanel(null);
            sim.call(selected.id);
          }}
          onCustomize={() => setPanel('mascota')}
          onClose={() => setPanel(null)}
        />
      )}
      {selected && panel === 'mascota' && <PetPanel pet={selected} owned={world.owned} onError={say} onShop={() => setPanel(null)} onClose={() => setPanel(null)} />}
    </div>
  );
}
