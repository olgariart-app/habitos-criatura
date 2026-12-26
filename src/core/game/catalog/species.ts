// Especies y aspecto de las mascotas. Solo datos: la parte 3D decide cómo dibujar cada especie,
// así que los modelos se pueden sustituir sin tocar ni perder el progreso.
export type SpeciesId = 'gato' | 'perro' | 'conejo' | 'boro' | 'zuri' | 'tiko';

/** Cuánto le gusta cada tipo de actividad (1 = lo normal). */
export type Personality = {
  calma: number; // descansar, dormir, sentarse
  curiosidad: number; // explorar, mirar por la ventana, curiosear muebles
  juego: number; // pelotas y juguetes
  cercania: number; // acercarse a la cámara y a otras mascotas
  speed: number; // metros por segundo
};

export type SpeciesDef = { id: SpeciesId; name: string; trait: string; about: string; personality: Personality; defaultColor: string; defaultMarkColor: string; defaultMark?: Mark };

export const SPECIES: SpeciesDef[] = [
  {
    id: 'gato',
    name: 'Gato',
    trait: 'Observador',
    about: 'Va a su aire. Vigila la ventana y duerme donde da el sol.',
    personality: { calma: 1.4, curiosidad: 1.5, juego: 0.8, cercania: 0.8, speed: 1.05 },
    defaultColor: '#8f9bb3',
    defaultMark: 'rayas',
    defaultMarkColor: '#5d6880',
  },
  {
    id: 'perro',
    name: 'Perro',
    trait: 'Leal',
    about: 'Te sigue a todas partes y nunca dice que no a la pelota.',
    personality: { calma: 0.8, curiosidad: 0.9, juego: 1.6, cercania: 1.7, speed: 1.2 },
    defaultColor: '#e0ac68',
    defaultMark: 'manchas',
    defaultMarkColor: '#8d5638',
  },
  {
    id: 'conejo',
    name: 'Conejo',
    trait: 'Sereno',
    about: 'Se mueve a saltos y descansa mucho entre uno y otro.',
    personality: { calma: 1.5, curiosidad: 1.2, juego: 0.8, cercania: 1.0, speed: 0.95 },
    defaultColor: '#cdb49c',
    defaultMarkColor: '#8b6f5c',
  },
  {
    id: 'boro',
    name: 'Oso',
    trait: 'Tranquilo',
    about: 'Grande y pausado. Le gustan las siestas largas y las alfombras.',
    personality: { calma: 1.7, curiosidad: 0.8, juego: 0.6, cercania: 1.2, speed: 0.75 },
    defaultColor: '#a87b5a',
    defaultMarkColor: '#5a3d33',
  },
  {
    id: 'zuri',
    name: 'Zorro',
    trait: 'Curioso',
    about: 'Orejas atentas y cola espesa. Lo explora todo y vigila la ventana.',
    personality: { calma: 0.8, curiosidad: 1.8, juego: 0.9, cercania: 0.8, speed: 1.15 },
    defaultColor: '#e08a4f',
    defaultMark: 'puntas',
    defaultMarkColor: '#5a3d33',
  },
  {
    id: 'tiko',
    name: 'Dragón',
    trait: 'Juguetón',
    about: 'Alas pequeñas, cresta y mucha energía. Vive pendiente de la pelota.',
    personality: { calma: 0.6, curiosidad: 0.9, juego: 1.9, cercania: 1.1, speed: 1.35 },
    defaultColor: '#6fc3a8',
    defaultMarkColor: '#f3c46b',
  },
];

export const speciesOf = (id: SpeciesId) => SPECIES.find((s) => s.id === id) ?? SPECIES[0];

export type Mark = 'liso' | 'manchas' | 'rayas' | 'antifaz' | 'puntas';
export const MARKS: { id: Mark; name: string }[] = [
  { id: 'liso', name: 'Liso' },
  { id: 'manchas', name: 'Manchas' },
  { id: 'rayas', name: 'Rayas' },
  { id: 'antifaz', name: 'Antifaz' },
  { id: 'puntas', name: 'Puntas' },
];

/** Colores vivos, un poco desaturados. */
export const PET_COLORS = ['#7f9fe8', '#a68fe0', '#6fc3a8', '#ec9a86', '#eec06c', '#79bfd6', '#8f9bb3', '#e4d8c4', '#5c668c', '#b97f6b', '#9cc47a', '#d98fb0', '#e0ac68', '#cdb49c', '#a87b5a', '#e08a4f'];
export const MARK_COLORS = ['#f2efe6', '#fbeee2', '#f3c46b', '#454c70', '#7195f5', '#a98ae8', '#70c9ae', '#f39486', '#5d6880', '#8d5638', '#8b6f5c', '#5a3d33'];

export type Look = { color: string; mark: Mark; markColor: string };
export const defaultLook = (id: SpeciesId): Look => ({ color: speciesOf(id).defaultColor, mark: speciesOf(id).defaultMark ?? 'liso', markColor: speciesOf(id).defaultMarkColor });
