// Vista del paseo (se carga de forma diferida desde src/game/index.ts). Une React con StrollScene.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { PerspectiveCamera } from 'three';
import type { StrollViewProps } from '../core/game/view';
import { GameCanvas } from './engine/GameCanvas';
import { useDaylight } from './engine/useDaylight';
import { strollInput, type StrollInput } from './scene/strollInput';
import { StrollScene } from './scene/strollScene';

const TEST = import.meta.env.VITE_TEST_HOOKS === '1';

function Scene(props: StrollViewProps) {
  const { gl, scene, camera, setDpr } = useThree();
  const [street, setStreet] = useState<StrollScene | null>(null);
  const latest = useRef(props);
  latest.current = props;
  const input = useRef<StrollInput | null>(null);
  const daylight = useDaylight();
  const ready = useRef(false);
  const slow = useRef({ frames: 0, time: 0, level: 0 });

  // Quién sale de paseo no cambia mientras dura.
  useLayoutEffect(() => {
    const { sim, pets } = latest.current;
    const s = new StrollScene(gl, scene, camera as PerspectiveCamera, sim, pets);
    input.current = strollInput(gl.domElement, s, sim, () => latest.current.onWalk?.());
    setStreet(s);
    return () => {
      input.current?.dispose();
      input.current = null;
      s.dispose();
    };
  }, [gl, scene, camera]);
  useLayoutEffect(() => street?.setDaylight(daylight), [street, daylight]);

  const advance = (dt: number) => {
    if (!street) return;
    input.current?.tick();
    street.update(dt);
    if (!ready.current && !street.loading) {
      ready.current = true;
      requestAnimationFrame(() => latest.current.onReady?.());
    }
  };
  useFrame((_, delta) => {
    advance(Math.min(delta, 0.1));
    // Si no llega a 40 imágenes por segundo, primero quita detalle y después resolución.
    const s = slow.current;
    if (s.level > 1 || delta > 0.3 || !ready.current) return;
    s.frames++;
    s.time += delta;
    if (s.time < 3) return;
    if (s.frames / s.time < 40) {
      if (s.level++ === 0) street?.lighten();
      else setDpr(1.35);
    }
    s.frames = s.time = 0;
  });
  useEffect(() => {
    if (!TEST || !street) return;
    // Solo en la compilación de pruebas: avanzar y dibujar a mano, sin esperar al reloj.
    const run = (seconds: number, step = 1 / 30) => {
      for (let t = 0; t < seconds; t += step) advance(step);
      gl.render(scene, camera);
    };
    Object.assign(window, { __stroll: { run, scene: street, sim: props.sim, light: (k: number) => street.setDaylight(k), info: () => gl.info } });
  });
  return null;
}

export default function StrollView(props: StrollViewProps) {
  return (
    <GameCanvas paused={TEST}>
      <Scene {...props} />
    </GameCanvas>
  );
}
