// PASEO POR EL BARRIO. Se sale de Mi mundo por la puerta de casa y se vuelve por la misma puerta.
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import type { Spot } from '../../core/game/catalog/neighbourhood';
import type { Pet } from '../../core/game/pets';
import { StrollSim } from '../../core/game/strollSim';
import type { ViewPet } from '../../core/game/view';
import { isTreated, moodOf, wellbeingAt } from '../../core/game/wellbeing';
import { discover, useWorld } from '../../data/game/worldRepo';
import { loadStrollView } from '../../game';
import { IconHome } from '../components/Icons';

const StrollView = lazy(loadStrollView);
const DOOR = 1.7; // metros a los que se ofrece entrar en casa

export function StrollScreen() {
  const world = useWorld();
  const [params] = useSearchParams();
  if (!world) return <div className="world w-curtain" />;
  const ids = params.get('con')?.split(',') ?? [];
  const going = ids.flatMap((id) => world.inRoom.find((p) => p.id === id) ?? []);
  const pets = going.length ? going : world.inRoom;
  if (!pets.length) return <Navigate to="/mundo" replace />;
  return <Stroll pets={pets} />;
}

function Stroll({ pets: list }: { pets: Pet[] }) {
  const nav = useNavigate();
  const [pets] = useState(list); // quien sale de paseo no cambia por el camino
  const [sim] = useState(() => {
    const now = new Date();
    return new StrollSim(pets.map((p) => ({ id: p.id, species: p.species, mood: moodOf(wellbeingAt(p.fed, now)), treated: isTreated(p.fed, now) })));
  });
  const view = useMemo<ViewPet[]>(() => pets.map(({ id, species, variety, worn }) => ({ id, species, variety, worn })), [pets]);
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [near, setNear] = useState<Spot | 'casa' | null>(null);
  const [hint, setHint] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef(0);
  const away = useRef(false); // la puerta se ofrece después de haberse alejado un poco

  const say = useCallback((m: string) => {
    setToast(m);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 4600);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    const name = (id: string) => pets.find((p) => p.id === id)?.name ?? '';
    sim.onEvent = (e) => {
      if (e.kind === 'rincon') {
        say(e.says.replaceAll('{n}', name(sim.leader.id)));
        void discover('spots', e.spot.id);
      } else {
        void discover('keepsakes', e.item.id).then((first) => say(`${name(e.pet)} ha encontrado algo. ${e.item.says}${first ? '.' : ', como la de otro día.'}`));
      }
    };
    // Qué hay cerca cambia despacio: basta con mirarlo unas veces por segundo.
    const t = setInterval(() => {
      if (sim.toHome > 3) away.current = true;
      setNear(sim.visiting ? null : away.current && sim.toHome < DOOR ? 'casa' : sim.near);
    }, 180);
    return () => {
      clearInterval(t);
      sim.onEvent = null;
    };
  }, [sim, pets, say]);

  const goHome = () => {
    setLeaving(true);
    window.setTimeout(() => nav('/mundo', { replace: true }), 420);
  };

  return (
    <div className="world">
      <div className="w-scene ready">
        <Suspense fallback={null}>
          <StrollView sim={sim} pets={view} onReady={() => setReady(true)} onWalk={() => setHint(false)} />
        </Suspense>
      </div>
      {ready && (
        <>
          <button type="button" className="w-round w-exit" aria-label="Volver a casa" onClick={goHome}>
            <IconHome size={22} />
          </button>
          {near ? (
            <button type="button" className="btn primary w-spot" onClick={() => (near === 'casa' ? goHome() : sim.visit(near))}>
              {near === 'casa' ? 'Entrar en casa' : near.verb}
            </button>
          ) : (
            hint && <p className="w-guide">Arrastra el dedo para caminar</p>
          )}
        </>
      )}
      {toast && (
        <p className="w-toast" role="status">
          {toast}
        </p>
      )}
      <div className={`w-curtain ${ready && !leaving ? 'open' : ''}`} aria-hidden={ready && !leaving}>
        <p>{leaving ? 'Volviendo a casa' : 'Saliendo a la calle'}</p>
      </div>
    </div>
  );
}
