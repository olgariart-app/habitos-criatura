// Puerta de entrada al videojuego. El resto de la app solo puede cargarlo así, de forma
// diferida: el juego (y el motor 3D, cuando se use) se descarga al abrir «Mi mundo»,
// nunca al abrir Hábitos, Evolución o Perfil.
export const loadGameView = () => import('./GameView');

/** Dibuja el retrato de una mascota (imagen fija) para otras pantallas; también diferido. */
export const loadPortrait = () => import('./portrait');
