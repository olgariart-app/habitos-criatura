// ANIMALES. Cada especie tiene varias variedades y cada variedad es un animal distinto: su cuerpo, su pelo y sus
// colores van juntos y no se cambian después. Solo datos: la parte 3D busca el modelo por el id de la variedad.
// Para añadir una: una línea aquí y su cuerpo en `tools/arte/variedades.ts`.
import type { Grade } from '../config/economy';

export type SpeciesId = 'gato' | 'perro' | 'conejo' | 'zorro' | 'vaca' | 'oso';

/** Cuánto le gusta cada tipo de actividad (1 = lo normal). */
export type Personality = {
  calma: number; // descansar, dormir, sentarse
  curiosidad: number; // explorar, mirar por la ventana, curiosear muebles
  juego: number; // pelotas y juguetes
  cercania: number; // acercarse a la cámara y a otras mascotas
  speed: number; // metros por segundo
};

export type SpeciesDef = { id: SpeciesId; name: string; plural: string; trait: string; about: string; grade: Grade; personality: Personality };

export const SPECIES: SpeciesDef[] = [
  { id: 'gato', name: 'Gato', plural: 'Gatos', trait: 'Observador', about: 'Va a su aire. Vigila la ventana y duerme donde da el sol.', grade: 1, personality: { calma: 1.4, curiosidad: 1.5, juego: 0.8, cercania: 0.8, speed: 1.05 } },
  { id: 'perro', name: 'Perro', plural: 'Perros', trait: 'Leal', about: 'Te sigue a todas partes y nunca dice que no a la pelota.', grade: 1, personality: { calma: 0.8, curiosidad: 0.9, juego: 1.6, cercania: 1.7, speed: 1.2 } },
  { id: 'conejo', name: 'Conejo', plural: 'Conejos', trait: 'Sereno', about: 'Se mueve a saltos y descansa mucho entre uno y otro.', grade: 1, personality: { calma: 1.5, curiosidad: 1.2, juego: 0.8, cercania: 1.0, speed: 0.95 } },
  { id: 'vaca', name: 'Vaca', plural: 'Vacas', trait: 'Apacible', about: 'Camina sin prisa, lo huele todo y agradece la compañía.', grade: 2, personality: { calma: 1.6, curiosidad: 1.1, juego: 0.6, cercania: 1.4, speed: 0.8 } },
  { id: 'zorro', name: 'Zorro', plural: 'Zorros', trait: 'Curioso', about: 'Orejas atentas y cola espesa. Lo explora todo y vigila la ventana.', grade: 2, personality: { calma: 0.8, curiosidad: 1.8, juego: 0.9, cercania: 0.8, speed: 1.15 } },
  { id: 'oso', name: 'Oso', plural: 'Osos', trait: 'Tranquilo', about: 'Grande y pausado. Le gustan las siestas largas y las alfombras.', grade: 3, personality: { calma: 1.7, curiosidad: 0.8, juego: 0.6, cercania: 1.2, speed: 0.75 } },
];

export const speciesOf = (id: SpeciesId) => SPECIES.find((s) => s.id === id) ?? SPECIES[0];

type Row = { name: string; about: string; price: number };
const ROWS = {
  'gato-naranja': { name: 'Gato naranja', about: 'Rayas cálidas, pecho crema y ojos verdes. El primero en probar cualquier cojín.', price: 120 },
  'gato-blanco': { name: 'Gato blanco', about: 'Pelo espeso de color nieve y ojos azules. Le gusta la calma.', price: 120 },
  'gato-negro': { name: 'Gato negro', about: 'Pelo oscuro y suave, con ojos ámbar que no pierden detalle.', price: 120 },
  'gato-atigrado': { name: 'Gato atigrado', about: 'Robusto, con rayas bien marcadas en el lomo, la frente y la cola.', price: 140 },
  'gato-tricolor': { name: 'Gato tricolor', about: 'Blanco con manchas naranjas y negras. No hay dos lados iguales.', price: 160 },
  'gato-siames': { name: 'Gato siamés', about: 'Esbelto, de cara, orejas y patas oscuras. Ojos de un azul intenso.', price: 180 },
  'perro-golden': { name: 'Golden', about: 'Pelo largo y dorado, orejas caídas y una cola con flecos.', price: 160 },
  'perro-corgi': { name: 'Corgi', about: 'Patas muy cortas, cuerpo largo y orejas grandes y rectas.', price: 180 },
  'perro-dalmata': { name: 'Dálmata', about: 'Alto y ligero, de pelo corto y lleno de motas negras.', price: 180 },
  'perro-husky': { name: 'Husky', about: 'Antifaz, ojos claros, pelo denso y cola enroscada.', price: 200 },
  'perro-salchicha': { name: 'Perro salchicha', about: 'Largo y bajito, con hocico fino y orejas que cuelgan.', price: 160 },
  'perro-caniche': { name: 'Caniche', about: 'Rizos por todas partes y pompones en las orejas y la cola.', price: 200 },
  'conejo-enano': { name: 'Conejo enano', about: 'Muy pequeño y redondo, con orejas cortas y ojos grandes.', price: 120 },
  'conejo-holandes': { name: 'Conejo holandés', about: 'Dos colores bien repartidos y una franja blanca en la cara.', price: 140 },
  'conejo-belier': { name: 'Conejo belier', about: 'De orejas largas y caídas, cuerpo ancho y mucha paciencia.', price: 160 },
  'conejo-leon': { name: 'Conejo cabeza de león', about: 'Una melena despeinada le rodea toda la cara.', price: 180 },
  'vaca-frisona': { name: 'Vaca frisona', about: 'Blanca con grandes manchas negras y hocico rosado.', price: 320 },
  'vaca-jersey': { name: 'Vaca jersey', about: 'Color canela, ojos oscuros y el hocico rodeado de blanco.', price: 320 },
  'vaca-highland': { name: 'Vaca de las Highlands', about: 'Pelo largo y rojizo, cuernos anchos y un flequillo que casi le tapa los ojos.', price: 420 },
  'zorro-rojo': { name: 'Zorro rojo', about: 'Naranja intenso, calcetines oscuros y la punta de la cola blanca.', price: 380 },
  'zorro-artico': { name: 'Zorro ártico', about: 'Blanco y mullido, de orejas pequeñas para guardar el calor.', price: 420 },
  'zorro-plateado': { name: 'Zorro plateado', about: 'Oscuro con reflejos de plata y ojos dorados.', price: 420 },
  'zorro-fenec': { name: 'Zorro fénec', about: 'Diminuto, color arena y con unas orejas enormes.', price: 400 },
  'oso-marron': { name: 'Oso marrón', about: 'Ancho y fuerte, con el pelo espeso y el hocico claro.', price: 560 },
  'oso-polar': { name: 'Oso polar', about: 'Blanco marfil, de cuello largo y patas enormes.', price: 600 },
  'oso-panda': { name: 'Panda', about: 'Redondo, con ojeras negras y muchas ganas de sentarse.', price: 680 },
  'oso-panda-rojo': { name: 'Panda rojo', about: 'Cara blanca, pelo rojizo y una cola larga con anillos.', price: 640 },
} satisfies Record<string, Row>;

export type VarietyId = keyof typeof ROWS;
export type VarietyDef = Row & { id: VarietyId; species: SpeciesId; grade: Grade };

export const VARIETIES: VarietyDef[] = (Object.entries(ROWS) as [VarietyId, Row][]).map(([id, r]) => {
  const species = id.split('-')[0] as SpeciesId;
  return { ...r, id, species, grade: speciesOf(species).grade };
});

const byId = new Map(VARIETIES.map((v) => [v.id, v]));
export const isVariety = (id: unknown): id is VarietyId => byId.has(id as VarietyId);
export const varietyOf = (id: VarietyId): VarietyDef => byId.get(id)!;
export const varietiesOf = (species: SpeciesId) => VARIETIES.filter((v) => v.species === species);
