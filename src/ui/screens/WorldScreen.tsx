// Mi mundo: acceso al videojuego. El juego se descarga solo al abrir esta pantalla.
import { Suspense, lazy } from 'react';
import { loadGameView } from '../../game';
import { ScreenHeader } from './Placeholders';

const GameView = lazy(loadGameView);

export function WorldScreen() {
  return (
    <>
      <ScreenHeader title="Mi mundo" />
      <Suspense fallback={<p className="world-loading">Cargando…</p>}>
        <GameView />
      </Suspense>
    </>
  );
}
