// Tipos del sistema de juego. Solo datos: no saben nada de 3D, React ni base de datos.
// Las mecánicas de la criatura aún no están definidas: aquí solo está la base reutilizable.

/** Punto en el suelo del escenario (x a lo ancho, z en profundidad), en metros. */
export type Vec2 = { x: number; z: number };

/** Posición y orientación de un personaje en el escenario. */
export type CharacterState = {
  position: Vec2;
  facing: number; // ángulo en radianes alrededor del eje vertical
};

/** Desplazamiento (punto del suelo al que mira) y zoom relativo a la vista general (1 = todo el escenario). */
export type CameraView = { x: number; z: number; zoom: number };

/** Dato guardado del juego (tabla `game`): clave y valor libres. */
export type GameEntry = { key: string; value: unknown };
