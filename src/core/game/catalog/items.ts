// CATÁLOGO de la tienda y del inventario. Solo datos. Para añadir un producto: una línea aquí
// y, si hace falta, su forma en src/game/models. Los precios salen de config/economy.
import { PRICES, type Grade } from '../config/economy';

export type ShopCategory = 'comida' | 'accesorios' | 'juguetes' | 'mobiliario' | 'ambientes';
export const SHOP_CATEGORIES: { id: ShopCategory; name: string }[] = [
  { id: 'comida', name: 'Comida' },
  { id: 'accesorios', name: 'Accesorios' },
  { id: 'juguetes', name: 'Juguetes' },
  { id: 'mobiliario', name: 'Mobiliario' },
  { id: 'ambientes', name: 'Ambientes' },
];

export type WearSlot = 'cabeza' | 'gafas' | 'cuello';
export type SurfaceKind = 'pared' | 'suelo' | 'ventana' | 'luz' | 'exterior';
export type FurnitureGroup = 'camas' | 'asientos' | 'alfombras' | 'mesas' | 'estanterias' | 'plantas' | 'cuencos' | 'lamparas' | 'juguetes' | 'especiales';

/** Cómo usa una mascota un mueble. */
export type FurnitureUse =
  | { how: 'encima'; pose: 'dormido' | 'tumbado' | 'sentado'; y: number } // sube y se queda
  | { how: 'al-lado'; pose: 'sentado' | 'mirar-arriba' | 'jugar' } // se queda delante
  | { how: 'comer' }
  | { how: 'pelota' };

type Base = { id: string; name: string; category: ShopCategory; price: number; grade: Grade; /** Solo llega dentro de un ambiente o colección. */ bundled?: true };
/** Básica: la de cada día. Premium: alimenta más y sacia unas horas. Golosina: un capricho que alegra, no una comida. */
export type FoodTier = 'basica' | 'premium' | 'golosina';
export const FOOD_TIERS: { id: FoodTier; name: string; about: string }[] = [
  { id: 'basica', name: 'Básica', about: 'La de cada día. Barata y suficiente.' },
  { id: 'premium', name: 'Premium', about: 'Platos completos que sacian durante un día.' },
  { id: 'golosina', name: 'Golosinas', about: 'Un capricho de vez en cuando. No sustituye a la comida.' },
];
export type FoodItem = Base & { kind: 'comida'; tier: FoodTier; points: number; about: string };
export type WearItem = Base & { kind: 'accesorio'; slot: WearSlot };
export type PlaceItem = Base & {
  kind: 'mueble';
  group: FurnitureGroup;
  /** Tamaño en el suelo, en metros. */
  w: number;
  d: number;
  /** Plano: se puede pisar y poner cosas encima. */
  flat?: true;
  use?: FurnitureUse;
};
export type SurfaceItem = Base & { kind: 'superficie'; surface: SurfaceKind };
export type BundleItem = Base & { kind: 'conjunto'; includes: string[]; about: string };
export type Item = FoodItem | WearItem | PlaceItem | SurfaceItem | BundleItem;

const food = (id: string, name: string, tier: FoodTier, price: number, grade: Grade, points: number, about: string): FoodItem => ({
  id, name, category: 'comida', kind: 'comida', tier, price, grade, points, about,
});
const wear = (id: string, name: string, slot: WearSlot, price: number, grade: Grade, bundled?: true): WearItem => ({
  id, name, category: 'accesorios', kind: 'accesorio', slot, price, grade, ...(bundled && { bundled }),
});
const place = (id: string, name: string, group: FurnitureGroup, w: number, d: number, price: number, grade: Grade, extra: Partial<PlaceItem> = {}): PlaceItem => ({
  id, name, category: group === 'juguetes' ? 'juguetes' : 'mobiliario', kind: 'mueble', group, w, d, price, grade, ...extra,
});
const surface = (id: string, name: string, kind: SurfaceKind, grade: Grade, bundled?: true): SurfaceItem => ({
  id, name, category: 'ambientes', kind: 'superficie', surface: kind, price: PRICES.detalle, grade, ...(bundled && { bundled }),
});
const bundle = (id: string, name: string, price: number, grade: Grade, about: string, includes: string[]): BundleItem => ({
  id, name, category: 'ambientes', kind: 'conjunto', price, grade, about, includes,
});

const P = PRICES;
const bed = (pose: 'dormido' | 'tumbado' | 'sentado', y: number): Partial<PlaceItem> => ({ use: { how: 'encima', pose, y } });
const rug: Partial<PlaceItem> = { flat: true, use: { how: 'encima', pose: 'tumbado', y: 0.03 } };
const beside = (pose: 'sentado' | 'mirar-arriba' | 'jugar'): Partial<PlaceItem> => ({ use: { how: 'al-lado', pose } });

export const ITEMS: Item[] = [
  // --- Comida
  food('racion', 'Pienso de la casa', 'basica', P.racionBasica, 1, 40, 'Croquetas crujientes de cereales.'),
  food('verduras', 'Verduras al vapor', 'basica', P.racionBasica + 1, 1, 50, 'Brócoli, zanahoria, calabaza y guisantes.'),
  food('arroz', 'Arroz con pollo', 'basica', P.racionBasica + 2, 1, 60, 'Arroz suelto con pollo desmenuzado y verduras.'),
  food('estofado', 'Estofado de la huerta', 'premium', P.comidaPremium, 1, 75, 'Verduras a fuego lento, champiñones y un toque de nata.'),
  food('salmon', 'Bol de salmón', 'premium', P.comidaPremium, 2, 80, 'Salmón en láminas con arroz, aguacate y sésamo.'),
  food('pavo', 'Pavo asado', 'premium', P.comidaPremium + 5, 3, 90, 'Lonchas doradas con puré de boniato y judías verdes.'),
  food('galleta', 'Galletas de avena', 'golosina', P.golosina, 1, 10, 'Recién hechas, con copos y pepitas.'),
  food('magdalena', 'Magdalena de arándanos', 'golosina', P.golosina + 2, 1, 10, 'Esponjosa, con crema y fruta.'),
  food('helado', 'Copa de helado', 'golosina', P.golosina + 4, 2, 12, 'Frutos rojos y vainilla en copa de barquillo.'),

  // --- Accesorios
  wear('gorro-lana', 'Gorro de lana', 'cabeza', P.accesorioSencillo, 1),
  wear('gorra', 'Gorra', 'cabeza', P.accesorioSencillo, 1),
  wear('boina', 'Boina', 'cabeza', P.accesorioSencillo, 2),
  wear('sombrero-ala', 'Sombrero de ala', 'cabeza', P.accesorioElaborado, 3),
  wear('corona-hojas', 'Corona de hojas', 'cabeza', P.accesorioElaborado, 3),
  wear('casco-espacial', 'Casco espacial', 'cabeza', P.accesorioElaborado, 5, true),
  wear('gafas-redondas', 'Gafas redondas', 'gafas', P.accesorioSencillo, 1),
  wear('gafas-sol', 'Gafas de sol', 'gafas', P.accesorioSencillo, 2),
  wear('gafas-piloto', 'Gafas de piloto', 'gafas', P.accesorioElaborado, 3),
  wear('visor', 'Visor retro', 'gafas', P.accesorioElaborado, 4),
  wear('panuelo', 'Pañuelo', 'cuello', P.accesorioSencillo, 1),
  wear('collar', 'Collar con placa', 'cuello', P.accesorioSencillo, 1),
  wear('bufanda', 'Bufanda', 'cuello', P.accesorioSencillo, 2),
  wear('pajarita', 'Pajarita', 'cuello', P.accesorioElaborado, 3),
  wear('auriculares', 'Auriculares', 'cuello', P.accesorioElaborado, 5, true),

  // --- Juguetes
  place('pelota', 'Pelota', 'juguetes', 0.4, 0.4, P.juguete, 1, { use: { how: 'pelota' } }),
  place('pelota-rayas', 'Pelota de playa', 'juguetes', 0.5, 0.5, P.juguete, 2, { use: { how: 'pelota' } }),
  place('anillas', 'Torre de anillas', 'juguetes', 0.5, 0.5, P.juguete, 2, beside('jugar')),
  place('coche', 'Coche de madera', 'juguetes', 0.5, 0.7, P.juguete, 2, beside('jugar')),
  place('robot', 'Robot de cuerda', 'juguetes', 0.5, 0.5, P.juguete, 3, beside('jugar')),

  // --- Mobiliario
  place('cama', 'Cojín de descanso', 'camas', 1.2, 1.0, P.mueble, 1, bed('dormido', 0.2)),
  place('cama-nido', 'Cama nido', 'camas', 1.3, 1.3, P.mueble, 2, bed('dormido', 0.2)),
  place('cama-tarima', 'Cama con tarima', 'camas', 1.3, 1.6, P.mueble, 3, bed('dormido', 0.42)),
  place('puf', 'Puf', 'asientos', 1.0, 1.0, P.mueble, 2, bed('sentado', 0.34)),
  place('sofa', 'Sofá pequeño', 'asientos', 1.9, 1.0, P.mueble, 3, bed('tumbado', 0.42)),
  place('alfombra', 'Alfombra redonda', 'alfombras', 2.2, 2.2, P.mueble, 1, rug),
  place('alfombra-rayas', 'Alfombra de rayas', 'alfombras', 2.4, 1.6, P.mueble, 2, rug),
  place('alfombra-geo', 'Alfombra geométrica', 'alfombras', 2.4, 2.0, P.mueble, 3, rug),
  place('alfombra-orbita', 'Alfombra órbita', 'alfombras', 2.2, 2.2, P.mueble, 5, { ...rug, bundled: true }),
  place('alfombra-vinilo', 'Alfombra vinilo', 'alfombras', 2.0, 2.0, P.mueble, 5, { ...rug, bundled: true }),
  place('mesa', 'Mesa baja', 'mesas', 1.3, 0.8, P.mueble, 2, beside('sentado')),
  place('mesa-redonda', 'Mesa redonda', 'mesas', 0.9, 0.9, P.mueble, 3, beside('sentado')),
  place('estanteria', 'Estantería', 'estanterias', 1.3, 0.45, P.mueble, 2, beside('mirar-arriba')),
  place('libreria', 'Librería alta', 'estanterias', 1.0, 0.5, P.mueble, 3, beside('mirar-arriba')),
  place('monstera', 'Monstera', 'plantas', 0.7, 0.7, P.detalle, 2, beside('mirar-arriba')),
  place('cactus', 'Cactus', 'plantas', 0.5, 0.5, P.detalle, 2),
  place('ficus', 'Ficus', 'plantas', 0.8, 0.8, P.detalle, 3, beside('sentado')),
  place('cuenco', 'Cuenco', 'cuencos', 0.5, 0.5, P.detalle, 1, { use: { how: 'comer' } }),
  place('cuenco-doble', 'Comedero doble', 'cuencos', 0.95, 0.5, P.detalle, 2, { use: { how: 'comer' } }),
  place('lampara', 'Lámpara de pie', 'lamparas', 0.5, 0.5, P.mueble, 2),
  place('acuario', 'Acuario', 'especiales', 1.2, 0.6, P.decoracionEspecial, 4, beside('mirar-arriba')),
  place('tocadiscos', 'Tocadiscos', 'especiales', 0.9, 0.6, P.decoracionEspecial, 4, beside('sentado')),
  place('telescopio', 'Telescopio', 'especiales', 0.8, 0.8, P.decoracionEspecial, 4, beside('mirar-arriba')),
  place('altavoz', 'Altavoz', 'especiales', 0.6, 0.5, P.decoracionEspecial, 5, { ...beside('sentado'), bundled: true }),

  // --- Ambientes: piezas sueltas
  surface('pared-arena', 'Pared arena', 'pared', 1),
  surface('pared-azul', 'Pared azul niebla', 'pared', 1),
  surface('pared-menta', 'Pared menta', 'pared', 1),
  surface('pared-rayas', 'Papel de rayas', 'pared', 3),
  surface('pared-zocalo', 'Pared con zócalo', 'pared', 3),
  surface('pared-ladrillo', 'Ladrillo visto', 'pared', 3, true),
  surface('pared-lamas', 'Lamas blancas', 'pared', 3, true),
  surface('pared-hojas', 'Papel de hojas', 'pared', 3, true),
  surface('pared-noche', 'Pared cielo nocturno', 'pared', 5, true),
  surface('suelo-claro', 'Madera clara', 'suelo', 1),
  surface('suelo-oscuro', 'Madera oscura', 'suelo', 1),
  surface('suelo-moqueta', 'Moqueta', 'suelo', 3),
  surface('suelo-baldosa', 'Baldosa', 'suelo', 3),
  surface('suelo-hormigon', 'Hormigón pulido', 'suelo', 3, true),
  surface('suelo-blanco', 'Tabla blanca', 'suelo', 3, true),
  surface('ventana-cuadrada', 'Ventana de cuarterones', 'ventana', 1),
  surface('ventana-arco', 'Ventana de arco', 'ventana', 3),
  surface('ventana-panoramica', 'Ventanal', 'ventana', 3),
  surface('ventana-redonda', 'Ojo de buey', 'ventana', 5, true),
  surface('luz-natural', 'Luz natural', 'luz', 1),
  surface('luz-calida', 'Luz cálida', 'luz', 3),
  surface('luz-neon', 'Luz de neón', 'luz', 3, true),
  surface('luz-estudio', 'Luz de estudio', 'luz', 3),
  surface('exterior-colinas', 'Colinas', 'exterior', 1),
  surface('exterior-ciudad', 'Ciudad', 'exterior', 3),
  surface('exterior-mar', 'Mar', 'exterior', 3, true),
  surface('exterior-bosque', 'Bosque', 'exterior', 3, true),
  surface('exterior-espacio', 'Espacio', 'exterior', 5, true),

  // --- Ambientes completos y colecciones
  bundle('ambiente-urbano', 'Loft urbano', P.ambiente, 3, 'Ladrillo, hormigón, ventanal y la ciudad al fondo.', ['pared-ladrillo', 'suelo-hormigon', 'ventana-panoramica', 'luz-neon', 'exterior-ciudad']),
  bundle('ambiente-costa', 'Casa de costa', P.ambiente, 3, 'Lamas blancas, suelo claro y vistas al mar.', ['pared-lamas', 'suelo-blanco', 'ventana-arco', 'luz-estudio', 'exterior-mar']),
  bundle('ambiente-invernadero', 'Invernadero', P.ambiente, 3, 'Papel de hojas, baldosa y el bosque al otro lado.', ['pared-hojas', 'suelo-baldosa', 'ventana-panoramica', 'luz-calida', 'exterior-bosque']),
  bundle('coleccion-observatorio', 'Colección Observatorio', P.coleccion, 5, 'Cielo nocturno, ojo de buey, casco espacial y alfombra órbita.', ['pared-noche', 'ventana-redonda', 'exterior-espacio', 'alfombra-orbita', 'casco-espacial']),
  bundle('coleccion-musica', 'Colección Sala de música', P.coleccion, 5, 'Dos piezas de sonido, auriculares y una alfombra con forma de vinilo.', ['altavoz', 'tocadiscos', 'auriculares', 'alfombra-vinilo']),
];

const byId = new Map(ITEMS.map((i) => [i.id, i]));
export const itemOf = (id: string): Item | undefined => byId.get(id);
export function placeableOf(id: string): PlaceItem | undefined {
  const i = byId.get(id);
  return i?.kind === 'mueble' ? i : undefined;
}

/** Lo que tiene todo el mundo desde el principio, sin pagar. */
export const STARTER: Record<string, number> = {
  racion: 3,
  pelota: 1,
  cama: 1,
  alfombra: 1,
  cuenco: 1,
  'pared-arena': 1,
  'pared-azul': 1,
  'pared-menta': 1,
  'suelo-claro': 1,
  'suelo-oscuro': 1,
  'ventana-cuadrada': 1,
  'luz-natural': 1,
  'exterior-colinas': 1,
};

/** Cuántas unidades iguales de un mueble o juguete se pueden tener. */
export const MAX_COPIES = 4;
