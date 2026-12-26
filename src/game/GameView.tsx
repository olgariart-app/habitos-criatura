// Vista del juego (se carga de forma diferida desde src/game/index.ts). Une React con la escena:
// pasa los datos a WorldScene, avanza el tiempo y traduce los dedos en gestos.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { PerspectiveCamera } from 'three';
import type { GameViewProps } from '../core/game/view';
import { useDaylight } from './engine/useDaylight';
import { GameCanvas } from './engine/GameCanvas';
import { attachInput } from './scene/input';
import { WorldScene } from './scene/worldScene';

const TEST = import.meta.env.VITE_TEST_HOOKS === '1';

function Scene(props: GameViewProps & { onSlow: () => void }) {
  const { gl, scene, camera } = useThree();
  const [world, setWorld] = useState<WorldScene | null>(null);
  const latest = useRef(props);
  latest.current = props;
  const daylight = useDaylight();
  const slow = useRef({ frames: 0, time: 0, done: false });
  const ready = useRef(false);

  useLayoutEffect(() => {
    const w = new WorldScene(gl, scene, camera as PerspectiveCamera, latest.current.sim);
    setWorld(w);
    const off = attachInput(gl.domElement, w, () => latest.current);
    return () => {
      off();
      w.dispose();
    };
  }, [gl, scene, camera]);

  // Un cambio de datos se aplica una vez; la escena reutiliza todo lo que no ha cambiado.
  useLayoutEffect(() => world?.setPets(props.pets), [world, props.pets]);
  useLayoutEffect(() => world?.setRoom(props.room), [world, props.room]);
  useLayoutEffect(() => world?.setDaylight(daylight), [world, daylight]);
  useLayoutEffect(() => world?.setEdit(props.edit), [world, props.edit, props.room]);
  useLayoutEffect(() => {
    props.sim.night = daylight < 0.25;
    if (!world) return;
    world.mode = props.mode;
    world.focusId = props.focusId;
    world.air = props.air ?? null;
  }, [world, props.mode, props.focusId, props.air, props.sim, daylight]);

  const covered = useRef(0);
  const advance = (dt: number) => {
    if (!world) return;
    covered.current += ((latest.current.covered ?? 0) - covered.current) * (1 - Math.exp(-dt * 7));
    world.rig.covered = covered.current;
    world.update(dt);
    if (!ready.current && !world.loading) {
      ready.current = true;
      requestAnimationFrame(() => latest.current.onReady?.());
    }
  };
  useFrame((_, delta) => {
    advance(Math.min(delta, 0.1));
    // Si no llega a 40 imágenes por segundo de media, baja la resolución una vez.
    const s = slow.current;
    if (s.done || delta > 0.3) return;
    s.frames++;
    s.time += delta;
    if (s.time < 4) return;
    if (s.frames / s.time < 40) {
      s.done = true;
      if (world) world.coarse = true;
      latest.current.onSlow();
    }
    s.frames = s.time = 0;
  });
  useEffect(() => {
    if (!TEST || !world) return;
    // Solo en la compilación de pruebas: avanzar y dibujar a mano, sin esperar al reloj.
    const run = (seconds: number, step = 1 / 30) => {
      for (let t = 0; t < seconds; t += step) advance(step);
      gl.render(scene, camera);
    };
    Object.assign(window, { __world: { run, scene: world, sim: props.sim, info: () => gl.info } });
  });
  return null;
}

function Resolution({ low }: { low: boolean }) {
  const setDpr = useThree((s) => s.setDpr);
  useEffect(() => {
    if (low) setDpr(1.35);
  }, [low, setDpr]);
  return null;
}

export default function GameView(props: GameViewProps) {
  const [low, setLow] = useState(false);
  return (
    <GameCanvas paused={TEST}>
      <Resolution low={low} />
      <Scene {...props} onSlow={() => setLow(true)} />
    </GameCanvas>
  );
}
