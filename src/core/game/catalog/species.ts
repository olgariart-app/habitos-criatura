// Especies y aspecto de las mascotas. Solo datos: la parte 3D decide cómo dibujar cada especie,
// así que los modelos se pueden sustituir sin tocar ni perder el progreso.
export type SpeciesId = 'boro' | 'zuri' | 'tiko';

/** Cuánto le gusta cada tipo de actividad (1 = lo normal). */
export type Personality = {
  calma: number; // descansar, dormir, sentarse
  curiosidad: number; // explorar, mirar por la ventana, curiosear muebles
  juego: number; // pelotas y juguetes
  cercania: number; // acercarse a la cámara y a otras mascotas
  speed: number; // metros por segundo
};

export type SpeciesDef = { id: SpeciesId; name: string; trait: string; about: string; personality: Personality; defaultColor: string; defaultMarkColor: string };

export const SPECIES: SpeciesDef[] = [
  {
    id: 'boro',
    name: 'Boro',
    trait: 'Tranquilo',
    about: 'Redondo y pausado. Le gustan las siestas largas y las alfombras.',
    personality: { calma: 1.7, curiosidad: 0.8, juego: 0.6, cercania: 1.2, speed: 0.75 },
    defaultColor: '#7f9fe8',
    defaultMarkColor: '#f2efe6',
  },
  {
    id: 'zuri',
    name: 'Zuri',
    trait: 'Curioso',
    about: 'Orejas enormes y cola espesa. Lo explora todo y vigila la ventana.',
    personality: { calma: 0.8, curiosidad: 1.8, juego: 0.9, cercania: 0.8, speed: 1.15 },
    defaultColor: '#ec9a86',
    defaultMarkColor: '#fbeee2',
  },
  {
    id: 'tiko',
    name: 'Tiko',
    trait: 'Juguetón',
    about: 'Cresta, cola gruesa y mucha energía. Vive pendiente de la pelota.',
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
export const PET_COLORS = ['#7f9fe8', '#a68fe0', '#6fc3a8', '#ec9a86', '#eec06c', '#79bfd6', '#8f9bb3', '#e4d8c4', '#5c668c', '#b97f6b', '#9cc47a', '#d98fb0'];
export const MARK_COLORS = ['#f2efe6', '#fbeee2', '#f3c46b', '#454c70', '#7195f5', '#a98ae8', '#70c9ae', '#f39486'];

export type Look = { color: string; mark: Mark; markColor: string };
export const defaultLook = (id: SpeciesId): Look => ({ color: speciesOf(id).defaultColor, mark: 'liso', markColor: speciesOf(id).defaultMarkColor });
