// Lienzo 3D con los ajustes de rendimiento para el iPhone:
// - Se detiene del todo cuando la app no se ve.
// - Resolución limitada a 2 píxeles por punto, y baja sola si el dispositivo no llega.
// - Al salir libera la tarjeta gráfica (renderer, texturas, modelos).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { NeutralToneMapping, PCFShadowMap, type WebGLRenderer } from 'three';
import { releaseAllModels } from './assets';

export function GameCanvas({ children, paused = false }: { children: ReactNode; paused?: boolean }) {
  const gl = useRef<WebGLRenderer | null>(null);
  const [hidden, setHidden] = useState(() => document.visibilityState === 'hidden');
  useEffect(() => {
    const on = () => setHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  useEffect(
    () => () => {
      releaseAllModels();
      const r = gl.current;
      gl.current = null;
      if (r) {
        r.dispose();
        // Safari libera la memoria gráfica de inmediato (si no se ha liberado ya).
        if (!r.getContext().isContextLost()) r.forceContextLoss();
      }
    },
    [],
  );
  return (
    <Canvas
      shadows={{ type: PCFShadowMap }}
      frameloop={hidden || paused ? 'never' : 'always'}
      dpr={[1, 2]}
      camera={{ near: 0.08, far: 40, fov: 55, position: [0, 1.3, 4.7] }}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: NeutralToneMapping }}
      onCreated={({ gl: r }) => {
        gl.current = r;
        r.setClearColor('#e9e6f2');
      }}
      style={{ touchAction: 'none' }}
    >
      {children}
    </Canvas>
  );
}
