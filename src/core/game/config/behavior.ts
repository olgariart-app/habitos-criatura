// COMPORTAMIENTO. Con qué frecuencia hace cada cosa una mascota y cuánto dura (segundos).
// El peso se multiplica por la personalidad de la especie, el bienestar y lo que hacen las demás.
import type { Personality } from '../catalog/species';
import type { Mood } from '../wellbeing';

export type AutonomousKind =
  | 'pasear'
  | 'mirar'
  | 'sentarse'
  | 'dormir'
  | 'ventana'
  | 'camara'
  | 'pelota'
  | 'juguete'
  | 'mueble'
  | 'amigo'
  | 'buscar-comida';

export const ACTIVITIES: Record<AutonomousKind, { weight: number; trait: keyof Omit<Personality, 'speed'>; seconds: [number, number]; mood: Record<Mood, number> }> = {
  pasear: { weight: 3, trait: 'curiosidad', seconds: [0.4, 1.5], mood: { activo: 1, hambriento: 0.8, apatico: 0.3 } },
  mirar: { weight: 1.6, trait: 'curiosidad', seconds: [2, 5], mood: { activo: 1, hambriento: 1, apatico: 1 } },
  sentarse: { weight: 1.8, trait: 'calma', seconds: [5, 11], mood: { activo: 1, hambriento: 1.2, apatico: 2 } },
  dormir: { weight: 0.9, trait: 'calma', seconds: [16, 34], mood: { activo: 1, hambriento: 1.2, apatico: 5 } },
  ventana: { weight: 1.3, trait: 'curiosidad', seconds: [6, 13], mood: { activo: 1, hambriento: 0.6, apatico: 0.4 } },
  camara: { weight: 1.7, trait: 'cercania', seconds: [5, 10], mood: { activo: 1, hambriento: 1.6, apatico: 0.8 } },
  pelota: { weight: 1.7, trait: 'juego', seconds: [9, 18], mood: { activo: 1, hambriento: 0.25, apatico: 0 } },
  juguete: { weight: 1.2, trait: 'juego', seconds: [6, 12], mood: { activo: 1, hambriento: 0.25, apatico: 0 } },
  mueble: { weight: 1.8, trait: 'calma', seconds: [9, 22], mood: { activo: 1, hambriento: 0.8, apatico: 2.5 } },
  amigo: { weight: 1.7, trait: 'cercania', seconds: [6, 11], mood: { activo: 1, hambriento: 0.4, apatico: 0.1 } },
  'buscar-comida': { weight: 4, trait: 'cercania', seconds: [4, 7], mood: { activo: 0, hambriento: 1, apatico: 0.4 } },
};

export const BEHAVIOR = {
  /** Si otra mascota ya hace lo mismo, el peso se reduce así: no van todas a la vez. */
  sameAsOther: 0.12,
  /** Repetir lo que acaba de hacer. */
  repeat: 0.25,
  /** De noche duermen más. */
  nightSleep: 2.5,
  /** Con el buen humor de una golosina juegan más. */
  treatPlay: 1.6,
  eatSeconds: 5,
  strokeSeconds: 2.2,
  mountSeconds: 0.55,
  /** Rapidez al caminar según el bienestar. */
  moodSpeed: { activo: 1, hambriento: 0.85, apatico: 0.6 } as Record<Mood, number>,
} as const;
