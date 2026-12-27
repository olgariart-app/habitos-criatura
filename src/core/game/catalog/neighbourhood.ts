// EL BARRIO. Solo datos: qué hay en cada sitio de la zona de paseo, por dónde se puede andar y qué
// rincones se pueden descubrir. La escena (src/game/models/street) dibuja lo que se dice aquí.
// Ejes: x hacia el este, z hacia el sur. La calle va de oeste a este por z = 0.
import type { Obstacle } from './scenes';
import type { Vec2 } from '../types';

/** Lo que ocupa la zona: un cuadrado de `size` metros centrado en 0. */
export const ZONE = { size: 48, cell: 0.3, minX: -21.5, maxX: 21.5, minZ: -4.9, maxZ: 19.6, petRadius: 0.42 };
/** La calzada, las aceras y dónde empiezan el parque y la plaza. */
export const STREET = { road: 2.1, kerb: 4.9, park: { x0: -22, x1: 4.6 }, plaza: { x0: 4.6, x1: 22 }, crossings: [-6, 11] };

/** La calzada queda un poco más baja que la acera. */
export function groundAt(z: number): number {
  const k = Math.max(0, Math.min(1, (Math.abs(z) - STREET.road + 0.06) / 0.18));
  return -0.09 * (1 - k * k * (3 - 2 * k));
}

export type HouseKind = 'casa' | 'panaderia' | 'floristeria' | 'libreria';
export type House = { x: number; w: number; h: number; kind: HouseKind; wall: string; roof: string; door: string; home?: true };
/** Fachadas en la acera norte, mirando al sur. */
export const FRONT_Z = -5.6;
export const HOUSES: House[] = [
  { x: -18.6, w: 5.4, h: 3.5, kind: 'casa', wall: '#e3c9a8', roof: '#9a6a55', door: '#6f8f7a' },
  { x: -12.2, w: 5.8, h: 3.7, kind: 'casa', wall: '#f0e6d6', roof: '#7d8aa8', door: '#c97767', home: true },
  { x: -5.6, w: 5.6, h: 4.6, kind: 'casa', wall: '#c9d6cf', roof: '#8d5f4c', door: '#5f6f9c' },
  { x: 1.2, w: 6, h: 4, kind: 'panaderia', wall: '#f1dcc0', roof: '#a86f55', door: '#8a5f3c' },
  { x: 8.2, w: 6, h: 4.8, kind: 'libreria', wall: '#c4cde0', roof: '#6b6f88', door: '#4d5478' },
  { x: 15, w: 5.8, h: 3.8, kind: 'floristeria', wall: '#ecd3cb', roof: '#87705f', door: '#5c8a68' },
];
export const HOME = HOUSES.find((h) => h.home)!;
/** Donde aparecen al salir y donde se vuelve a entrar. */
export const HOME_DOOR: Vec2 = { x: HOME.x, z: FRONT_Z + 1 };

export type PropKind =
  | 'arbol' | 'arbol-flor' | 'pino' | 'seto' | 'farola' | 'banco' | 'buzon' | 'papelera' | 'maceta' | 'bici' | 'mesa-terraza' | 'cartel'
  | 'fuente' | 'estanque' | 'arenero' | 'hojas' | 'parterre' | 'quiosco' | 'roca' | 'puestoflores' | 'pizarra' | 'tocon' | 'pelota';
export type Prop = { kind: PropKind; x: number; z: number; rot?: number; s?: number };
/** Radio que no se puede pisar; 0 = se puede pasar por encima. */
const SOLID: Record<PropKind, number> = {
  arbol: 0.32, 'arbol-flor': 0.3, pino: 0.34, seto: 0.55, farola: 0.14, banco: 0.55, buzon: 0.2, papelera: 0.24, maceta: 0.32, bici: 0.45, 'mesa-terraza': 0.62, cartel: 0.16,
  fuente: 1.75, estanque: 0, arenero: 0, hojas: 0, parterre: 0.85, quiosco: 1.35, roca: 0.45, puestoflores: 0.75, pizarra: 0.25, tocon: 0.35, pelota: 0,
};
export const POND = { x: -14.2, z: 12.6, rx: 3.5, rz: 2.4 };
/** Caminos de tierra del parque: puntos por los que pasa el centro. */
export const PATHS: { points: [number, number][]; width: number; closed?: true }[] = [
  { points: [[-7.4, 9.8], [-7.7, 13], [-10, 15.6], [-14, 16.4], [-18, 14.4], [-18.7, 11], [-16.6, 9], [-13.6, 9.5], [-10.4, 9.3]], width: 1.5, closed: true },
  { points: [[-6, 4.6], [-6.4, 7.4], [-7.3, 10.2]], width: 1.7 },
  { points: [[-7.4, 10.4], [-3.4, 11.3], [1, 10.9], [5.2, 11.1]], width: 1.6 },
  { points: [[-14.8, 4.6], [-15, 7], [-16, 9.2]], width: 1.4 },
  { points: [[2.6, 4.6], [3, 7.6], [2.6, 11]], width: 1.5 },
];
const ring = (n: number, f: (i: number) => Prop): Prop[] => Array.from({ length: n }, (_, i) => f(i));
export const PROPS: Prop[] = [
  // Acera norte
  { kind: 'buzon', x: -9.7, z: -4.35 },
  { kind: 'maceta', x: -14.4, z: -5 },
  { kind: 'maceta', x: -10.4, z: -5 },
  { kind: 'bici', x: -3.2, z: -4.8, rot: Math.PI / 2 },
  { kind: 'mesa-terraza', x: -1.1, z: -3.9 },
  { kind: 'pizarra', x: 3.8, z: -4.3 },
  { kind: 'maceta', x: 5.5, z: -5 },
  { kind: 'maceta', x: 11, z: -5 },
  { kind: 'puestoflores', x: 13.1, z: -4.6 },
  { kind: 'puestoflores', x: 16.9, z: -4.6 },
  ...[-20.5, -15.6, -8.6, 5.3, 12, 19.6].map((x): Prop => ({ kind: 'farola', x, z: -2.6 })),
  // Acera sur
  ...[-18, -10.5, -1.8, 8.4, 15.6].map((x): Prop => ({ kind: 'farola', x, z: 2.6, rot: Math.PI })),
  { kind: 'papelera', x: 2.6, z: 2.75 },
  { kind: 'cartel', x: 3.4, z: 5.3 },
  // Setos del borde del parque
  ...[-21, -19.8, -18.6, -17.4, -16.2, -13.4, -12.2, -11, -9.8, -3.6, -2.4, -1.2, 0, 1.2].map((x): Prop => ({ kind: 'seto', x, z: 5.5 })),
  // Parque
  { kind: 'arbol', x: -19.6, z: 8.2, s: 1.15 },
  { kind: 'arbol-flor', x: -10.2, z: 7.6 },
  { kind: 'arbol', x: -4.2, z: 7.9, s: 1.05 },
  { kind: 'arbol', x: -19.8, z: 14.4 },
  { kind: 'pino', x: -20.4, z: 18.2, s: 1.1 },
  { kind: 'arbol-flor', x: -17, z: 17.8, s: 0.95 },
  { kind: 'pino', x: -12.4, z: 18.4 },
  { kind: 'arbol', x: -8.8, z: 17.2, s: 1.25 },
  { kind: 'arbol-flor', x: -2.2, z: 18, s: 1.1 },
  { kind: 'arbol', x: 2.6, z: 16.2 },
  { kind: 'pino', x: 3, z: 19, s: 0.9 },
  { kind: 'arbol-flor', x: 1.2, z: 8.3, s: 0.95 },
  { kind: 'banco', x: -9.2, z: 11.2, rot: -Math.PI / 2 },
  { kind: 'banco', x: -4.8, z: 16.4, rot: Math.PI },
  { kind: 'roca', x: -17.6, z: 10.6 },
  { kind: 'roca', x: -10.9, z: 14.6, s: 0.7 },
  { kind: 'tocon', x: -7, z: 13.6 },
  { kind: 'arenero', x: -0.6, z: 13 },
  { kind: 'hojas', x: -6.4, z: 8.9 },
  { kind: 'parterre', x: -13.4, z: 8.4 },
  { kind: 'parterre', x: -1.6, z: 9.6, s: 0.8 },
  { kind: 'pelota', x: -5.6, z: 11.6 },
  { kind: 'estanque', x: POND.x, z: POND.z },
  // Plaza
  { kind: 'fuente', x: 12.6, z: 11.4 },
  ...ring(4, (i) => ({ kind: 'banco', x: 12.6 + Math.cos((i + 0.5) * (Math.PI / 2)) * 4.3, z: 11.4 + Math.sin((i + 0.5) * (Math.PI / 2)) * 4.3, rot: -(i + 0.5) * (Math.PI / 2) - Math.PI / 2 })),
  { kind: 'quiosco', x: 18.4, z: 8.2, rot: -0.6 },
  { kind: 'mesa-terraza', x: 18.6, z: 13.2 },
  { kind: 'mesa-terraza', x: 17, z: 16.4 },
  { kind: 'arbol-flor', x: 7, z: 7, s: 0.9 },
  { kind: 'arbol-flor', x: 7, z: 16.4, s: 0.95 },
  { kind: 'arbol', x: 20.4, z: 18.2 },
  { kind: 'arbol', x: 12.8, z: 19, s: 0.95 },
  ...[7.8, 9.2, 16.4, 17.8, 19.2].map((x): Prop => ({ kind: 'maceta', x, z: 5.4 })),
  { kind: 'farola', x: 8.6, z: 12, rot: Math.PI / 2 },
  { kind: 'farola', x: 16.4, z: 9.2 },
];

export const OBSTACLES: Obstacle[] = [
  ...PROPS.filter((p) => SOLID[p.kind] > 0).map((p, i): Obstacle => ({ id: `${p.kind}-${i}`, kind: 'circle', center: { x: p.x, z: p.z }, r: SOLID[p.kind] * (p.s ?? 1) })),
  // El estanque, con círculos que siguen su forma alargada.
  ...[-1.5, 0, 1.5].map((dx): Obstacle => ({ id: `estanque-${dx}`, kind: 'circle', center: { x: POND.x + dx, z: POND.z }, r: dx ? 1.75 : 2.15 })),
];

/** Qué hace la mascota en un rincón. */
export type SpotAct = 'oler' | 'mirar' | 'jugar' | 'descansar' | 'sentarse';
export type Spot = { id: string; name: string; /** Lo que se puede hacer. */ verb: string; act: SpotAct; /** Dónde se pone la mascota y hacia dónde mira. */ at: Vec2; look: Vec2; /** Lo que se cuenta; `{n}` es su nombre. */ says: string[] };
export const SPOTS: Spot[] = [
  { id: 'buzon', name: 'El buzón', verb: 'Mirar el buzón', act: 'mirar', at: { x: -9.7, z: -3.4 }, look: { x: -9.7, z: -4.35 }, says: ['Hoy no hay cartas, pero {n} lo ha comprobado muy bien.', '{n} cree que ahí dentro vive alguien.'] },
  { id: 'panaderia', name: 'La panadería', verb: 'Oler el pan', act: 'oler', at: { x: 2.2, z: -4.3 }, look: { x: 1.6, z: -6 }, says: ['Pan recién hecho. {n} se quedaría aquí toda la tarde.', '{n} distingue el olor a canela.'] },
  { id: 'libreria', name: 'La librería', verb: 'Mirar el escaparate', act: 'mirar', at: { x: 9.6, z: -4.2 }, look: { x: 9.4, z: -6 }, says: ['{n} ha elegido un libro por la portada.', 'En el escaparate hay un cuento con un animal que se le parece.'] },
  { id: 'flores', name: 'La floristería', verb: 'Oler las flores', act: 'oler', at: { x: 16.9, z: -3.1 }, look: { x: 16.9, z: -4.6 }, says: ['{n} ha acabado con polen en la nariz.', 'Las de color coral son las que más le gustan.'] },
  { id: 'fuente', name: 'La fuente', verb: 'Mirar el agua', act: 'mirar', at: { x: 12.6, z: 9 }, look: { x: 12.6, z: 11.4 }, says: ['A {n} le salpican unas gotas.', '{n} intenta seguir el agua con la mirada.'] },
  { id: 'quiosco', name: 'El quiosco', verb: 'Curiosear', act: 'mirar', at: { x: 17, z: 9.6 }, look: { x: 18.4, z: 8.2 }, says: ['El toldo se mueve con el viento y {n} lo vigila.', '{n} ha encontrado su revista favorita.'] },
  { id: 'patos', name: 'El estanque', verb: 'Saludar a los patos', act: 'mirar', at: { x: -13.4, z: 9.7 }, look: { x: -14.2, z: 12.6 }, says: ['Un pato se acerca a ver quién es {n}.', '{n} y los patos se miran con mucho interés.'] },
  { id: 'banco', name: 'El banco del parque', verb: 'Descansar a la sombra', act: 'descansar', at: { x: -8, z: 11.6 }, look: { x: -5, z: 11 }, says: ['Un rato a la sombra, sin prisa.', '{n} cierra los ojos con el sol en la cara.'] },
  { id: 'arenero', name: 'El arenero', verb: 'Cavar', act: 'jugar', at: { x: -0.6, z: 13.2 }, look: { x: -0.6, z: 15 }, says: ['{n} ha hecho un agujero estupendo.', 'Arena por todas partes. Ha merecido la pena.'] },
  { id: 'hojas', name: 'El montón de hojas', verb: 'Saltar en las hojas', act: 'jugar', at: { x: -6.4, z: 9 }, look: { x: -6.4, z: 11 }, says: ['Las hojas crujen y {n} vuelve a saltar.', '{n} ha salido con una hoja en la cabeza.'] },
  { id: 'mariposas', name: 'El parterre', verb: 'Seguir a la mariposa', act: 'mirar', at: { x: -13.2, z: 7.1 }, look: { x: -13.4, z: 8.4 }, says: ['La mariposa se posa un momento en su nariz.', '{n} no se mueve ni un pelo para no asustarla.'] },
  { id: 'ardilla', name: 'El árbol grande', verb: 'Buscar a la ardilla', act: 'mirar', at: { x: -8.8, z: 15.6 }, look: { x: -8.8, z: 17.2 }, says: ['Hay algo moviéndose entre las ramas.', '{n} ha visto una cola. Seguro.'] },
];

/** Pequeños hallazgos que aparecen en el suelo. Son un recuerdo: no dan créditos ni hacen falta. */
export type Keepsake = { id: string; name: string; says: string };
export const KEEPSAKES: Keepsake[] = [
  { id: 'pluma', name: 'Una pluma', says: 'Una pluma muy suave' },
  { id: 'pina', name: 'Una piña', says: 'Una piña pequeña' },
  { id: 'boton', name: 'Un botón', says: 'Un botón de abrigo' },
  { id: 'canica', name: 'Una canica', says: 'Una canica azul' },
  { id: 'trebol', name: 'Un trébol', says: 'Un trébol de cuatro hojas' },
  { id: 'concha', name: 'Una concha', says: 'Una concha, tan lejos del mar' },
  { id: 'piedra', name: 'Una piedra lisa', says: 'Una piedra perfecta para guardar' },
  { id: 'cascabel', name: 'Un cascabel', says: 'Un cascabel que aún suena' },
];
/** Sitios donde pueden aparecer. */
export const HIDING: Vec2[] = [
  { x: -17.5, z: -3.6 }, { x: -1.5, z: 3.6 }, { x: 19.4, z: -3.4 }, { x: -18.4, z: 12.4 }, { x: -15.4, z: 16.6 }, { x: -6.2, z: 18.4 }, { x: 0.6, z: 17.6 }, { x: 3.4, z: 11.4 },
  { x: 8.4, z: 9.4 }, { x: 10, z: 17.8 }, { x: 20.2, z: 11 }, { x: 15.2, z: 18.2 }, { x: -11.6, z: 9.8 }, { x: -3, z: 11.2 },
];
