// MI MUNDO. Une los datos guardados, el simulador de comportamiento y la escena 3D, y pone los
// controles encima. La escena se descarga solo al abrir esta pantalla.
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { FoodItem, Item, ShopCategory } from '../../core/game/catalog/items';
import { itemOf } from '../../core/game/catalog/items';
import { findFreeSpot, type Room } from '../../core/game/room';
import { breathAt } from '../../core/game/sessions';
import { PetSim } from '../../core/game/petSim';
import type { GameViewProps, ViewMode, ViewPet } from '../../core/game/view';
import { gradeFor } from '../../core/game/wallet';
import { isTreated, moodOf, wellbeingAt } from '../../core/game/wellbeing';
import { feedPet, rescuePet, saveRoom, saveView, selectPet, useWorld } from '../../data/game/worldRepo';
import { useWallet } from '../../data/game/walletRepo';
import { loadGameView } from '../../game';
import { IconBall, IconCall, IconCare, IconClose, IconDecorate, IconEdit, IconPaw, IconSettings, IconShop, IconTimer, IconWalk } from '../components/Icons';
import { WalletPill } from '../components/WalletPill';
import { ActivitiesPanel } from '../world/ActivitiesPanel';
import { CarePanel, Wellbeing } from '../world/CarePanel';
import { DecoratePanel, draftError, moveItem, type Draft } from '../world/DecoratePanel';
import { PetFace } from '../world/PetImage';
import { PetPanel } from '../world/PetPanel';
import { SessionOverlay } from '../world/SessionOverlay';
import { SettingsPanel } from '../world/SettingsPanel';
import { ShopPanel } from '../world/ShopPanel';

const GameView = lazy(loadGameView);
type PanelId = 'cuidar' | 'mascota' | 'tienda' | 'decorar' | 'actividades' | 'ajustes';

/** La habitación con un producto de la tienda puesto, para verlo antes de comprarlo. */
function withPreview(room: Room, item: Item | null): Room {
  const ids = item?.kind === 'superficie' ? [item.id] : item?.kind === 'conjunto' ? item.includes : [];
  const style = { ...room.style };
  for (const id of ids) {
    const i = itemOf(id);
    if (i?.kind === 'superficie') style[i.surface] = id;
  }
  return ids.length ? { ...room, style } : room;
}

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
  const world = useWorld();
  const wallet = useWallet();
  const now = useNow(30_000);
  const [sim] = useState(() => new PetSim());
  const [panel, setPanel] = useState<PanelId | null>(null);
  const [playing, setPlaying] = useState(false);
  const [near, setNear] = useState(false); // primer plano: caricias y comida
  const [quiet, setQuiet] = useState(false); // con un gesto en marcha los controles se apartan
  const [shopAt, setShopAt] = useState<ShopCategory>('comida');
  const [preview, setPreview] = useState<Item | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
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

  const pets = world?.inRoom;
  const first = pets?.length === 0;
  const selected = pets?.find((p) => p.id === world?.selected) ?? pets?.[0];

  // --- Del dato guardado al simulador y a la escena
  const viewPets = useMemo<ViewPet[]>(() => {
    // Un accesorio de la tienda se prueba en la mascota elegida.
    return (pets ?? []).map(({ id, species, variety, worn }) => ({ id, species, variety, worn: preview?.kind === 'accesorio' && id === selected?.id ? { ...worn, [preview.slot]: preview.id } : worn }));
  }, [pets, preview, selected?.id]);
  const itemsKey = world && JSON.stringify(world.room.items);
  const room = world?.room;
  const shown = useMemo(() => draft?.room ?? (room && withPreview(room, preview)), [draft, room, preview]);
  useMemo(() => {
    if (room) sim.setRoom(room.items);
    // Solo cuando cambian de verdad los objetos: volver a ponerlos detendría a las mascotas.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sim, itemsKey]);
  const inputs = (pets ?? []).map((p) => ({ id: p.id, species: p.species, mood: moodOf(wellbeingAt(p.fed, now)), treated: isTreated(p.fed, now) }));
  const inputsKey = JSON.stringify(inputs);
  useMemo(() => {
    if (room) sim.setPets(JSON.parse(inputsKey) as typeof inputs);
  }, [sim, inputsKey, !room]);

  // --- Actividad compartida
  const session = world?.session ?? null;
  const sessionPet = session && (pets?.find((p) => p.id === session.petId) ?? pets?.[0]);
  const sessionPetId = sessionPet?.id;
  useEffect(() => {
    if (!session || !sessionPetId) return;
    setPanel(null);
    setPlaying(false);
    sim.startShared(session.kind, sessionPetId);
    return () => sim.stopShared();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sim, session?.startedAt, sessionPetId]);
  const startedAt = session?.kind === 'respiracion' ? session.startedAt : null;
  const air = useMemo(() => (startedAt ? () => breathAt((Date.now() - Date.parse(startedAt)) / 1000).air : undefined), [startedAt]);
  const onSessionDone = useCallback(
    (completed: boolean) => {
      if (completed) say('Actividad completada. Buen rato juntos.');
    },
    [say],
  );

  if (!world || !room || !shown) return <div className="world" />;

  const grade = gradeFor(wallet?.xp ?? 0).current.grade;
  const trying = panel === 'tienda' && preview?.kind === 'accesorio';
  const mode: ViewMode = draft ? 'decorar' : panel === 'mascota' || near || trying ? 'cerca' : playing || (panel === 'tienda' && preview) ? 'amplia' : session ? 'seguir' : world.view;
  const covered = panel ? 0.42 : 0;
  const busy = quiet || near;

  const close = () => {
    setPanel(null);
    setPreview(null);
    setDraft(null);
  };
  const openShop = (c: ShopCategory) => {
    close();
    setShopAt(c);
    setPanel('tienda');
  };
  /** Abre el modo decorar; si se acaba de comprar algo, ya puesto para que solo haya que ajustarlo. */
  const decorate = (bought: Item | null = null) => {
    const placed = bought?.kind === 'mueble' ? findFreeSpot(room.items, bought.id, crypto.randomUUID()) : null;
    setPreview(null);
    setDraft({ room: placed ? { ...room, items: [...room.items, placed] } : withPreview(room, bought), uid: placed?.uid ?? null });
    setPanel('decorar');
  };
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
    room: shown,
    mode,
    air,
    edit: draft ? { uid: draft.uid, valid: draftError(draft.room)?.uid !== draft.uid } : undefined,
    onPickItem: (uid) => setDraft((d) => d && { ...d, uid }),
    onDragItem: (uid, at) => setDraft((d) => d && moveItem(d, uid, at)),
    focusId: sessionPetId ?? selected?.id ?? null,
    covered,
    onReady: () => setReady(true),
    onTapPet: (id) => {
      if (session) return sim.stroke(id);
      if (id !== selected?.id) return void selectPet(id);
      sim.stroke(id);
      if (!panel) closeUp(2600);
    },
    onGesture: (kind) => {
      setQuiet(kind !== null);
      if (kind === 'caricia' && !panel && !session) {
        clearTimeout(nearTimer.current);
        setNear(true);
      } else if (kind === null && near) closeUp(1800);
    },
    onTapFloor: (at) => {
      if (first) return;
      if (panel) return close();
      if (selected && !session) sim.goTo(selected.id, at);
    },
    onThrow: (dir) => {
      if (!selected || session) return;
      sim.throwBall(selected.id, dir);
    },
  };

  return (
    <div className={`world ${busy ? 'busy' : ''} ${panel || session ? 'with-panel' : ''}`}>
      <div className={`w-scene ${ready ? 'ready' : ''}`}>
        <Suspense fallback={null}>
          <GameView {...view} />
        </Suspense>
      </div>
      {!ready && <p className="w-loading">Preparando la habitación</p>}

      {!session && (
        <header className="w-top">
          <WalletPill />
          {!first && (
            <div className="w-pets" role="radiogroup" aria-label="Mascota en primer plano">
              {world.inRoom.map((p) => (
                <button key={p.id} type="button" role="radio" aria-checked={p.id === selected?.id} aria-label={p.name} className={p.id === selected?.id ? 'on' : ''} onClick={() => selectPet(p.id)}>
                  <PetFace variety={p.variety} />
                </button>
              ))}
              <Link to="/animales" className="add" aria-label="Elegir quién está en la sala">
                <IconPaw size={20} />
              </Link>
            </div>
          )}
          {!first && (
            <button type="button" className="icon-btn" aria-label="Ajustes de Mi mundo" onClick={() => (close(), setPanel('ajustes'))}>
              <IconSettings size={20} />
            </button>
          )}
        </header>
      )}
      {session && sessionPet && <SessionOverlay key={session.startedAt} session={session} petName={sessionPet.name} onDone={onSessionDone} />}
      {world.walk && !session && !panel && (
        <button type="button" className="chip on w-hello" onClick={() => setPanel('actividades')}>
          <IconWalk size={17} /> De paseo
        </button>
      )}

      {toast && (
        <p className="w-toast" role="status">
          {toast}
        </p>
      )}

      {selected && !panel && !first && !session && (
        <div className="w-bottom">
          {playing ? (
            <div className="w-play">
              <p>Desliza la pelota para lanzarla</p>
              <div>
                <button type="button" className="btn primary small-btn" onClick={() => sim.throwBall(selected.id) || say('Coloca una pelota en la habitación para jugar.')}>
                  <IconBall size={18} /> Lanzar
                </button>
                <button type="button" className="btn secondary small-btn" onClick={() => world.inRoom.forEach((p) => sim.call(p.id))}>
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
                <button type="button" onClick={() => decorate()}>
                  <IconDecorate />
                  Decorar
                </button>
                <button type="button" onClick={() => setPanel('actividades')}>
                  <IconTimer />
                  Actividades
                </button>
                <button type="button" onClick={() => openShop('comida')}>
                  <IconShop />
                  Tienda
                </button>
              </nav>
            </>
          )}
        </div>
      )}

      {first && (
        <div className="w-first">
          <h2>La sala está lista</h2>
          <p>Solo falta alguien que la disfrute.</p>
          <Link to="/animales" className="btn primary">
            Elegir mi primer animal
          </Link>
        </div>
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
          onShop={() => openShop('comida')}
          onClose={() => setPanel(null)}
        />
      )}
      {selected && panel === 'mascota' && <PetPanel pet={selected} owned={world.owned} onError={say} onShop={() => openShop('accesorios')} onClose={() => setPanel(null)} />}
      {panel === 'tienda' && (
        <ShopPanel
          key={shopAt}
          owned={world.owned}
          credits={wallet?.credits ?? 0}
          grade={grade}
          initial={shopAt}
          onPreview={setPreview}
          onError={say}
          onClose={close}
          onBought={(item) => {
            if (item.kind === 'comida') return say(`${item.name} añadida a tu despensa.`);
            if (item.kind === 'accesorio') {
              setPreview(null);
              setPanel('mascota');
              return say(`${item.name}: ya está en tu inventario.`);
            }
            say(`${item.name}: ya está en tu inventario.`);
            decorate(item);
          }}
        />
      )}
      {draft && (
        <DecoratePanel
          draft={draft}
          owned={world.owned}
          onChange={setDraft}
          onError={say}
          onCancel={close}
          onShop={() => openShop('mobiliario')}
          onSave={() => act(saveRoom(draft.room).then(close))}
        />
      )}
      {selected && panel === 'actividades' && <ActivitiesPanel pet={selected} pets={world.pets} walk={world.walk} now={now} onStarted={() => setPanel(null)} onError={say} onClose={close} />}
      {panel === 'ajustes' && <SettingsPanel view={world.view} onView={(v) => act(saveView(v))} onClose={close} />}
    </div>
  );
}
