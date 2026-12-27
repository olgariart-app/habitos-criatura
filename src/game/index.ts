// Puerta de entrada al videojuego. El resto de la app solo puede cargarlo así, de forma
// diferida: el juego (y el motor 3D, cuando se use) se descarga al abrir «Mi mundo»,
// nunca al abrir Hábitos, Evolución o Perfil.
export const loadGameView = () => import('./GameView');

/** Dibuja el retrato de una mascota (imagen fija) para otras pantallas; también diferido. */
export const loadPortrait = () => import('./portrait');

/** Visor de un animal del catálogo, que se gira con el dedo; también diferido. */
export const loadPetStage = () => import('./petStage');

/** El paseo por el barrio; también diferido. */
export const loadStrollView = () => import('./StrollView');
