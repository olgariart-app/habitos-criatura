// Contrato entre la interfaz y la escena 3D. La interfaz dice qué hay y cómo se mira; la escena
// lo dibuja y avisa de los gestos. Ninguna de las dos conoce los detalles de la otra.
import type { WearSlot } from './catalog/items';
import type { SpeciesId, VarietyId } from './catalog/species';
import type { PetSim } from './petSim';
import type { Room } from './room';
import type { StrollSim } from './strollSim';
import type { Vec2 } from './types';

export type ViewPet = { id: string; species: SpeciesId; variety: VarietyId; worn: Partial<Record<WearSlot, string>> };

/** `seguir`: a la altura de la mascota · `cerca`: primer plano · `amplia`: toda la habitación ·
 *  `decorar`: vista elevada, solo al colocar objetos. */
export type ViewMode = 'seguir' | 'cerca' | 'amplia' | 'decorar';

export type GameViewProps = {
  sim: PetSim;
  pets: ViewPet[];
  room: Room;
  mode: ViewMode;
  /** Mascota en primer plano. */
  focusId: string | null;
  /** Parte de abajo tapada por un panel (0–1), para no dejar a la mascota detrás. */
  covered?: number;
  /** Objeto elegido al decorar y si está en un sitio válido. */
  edit?: { uid: string | null; valid: boolean };
  /** Cuánto aire hay en los pulmones durante la respiración guiada (0–1). */
  air?: () => number;
  onReady?: () => void;
  onTapPet?: (id: string) => void;
  /** Empieza o termina un gesto en la escena (caricia o mirar alrededor). */
  onGesture?: (kind: 'caricia' | 'mirar' | null) => void;
  onTapFloor?: (at: Vec2) => void;
  /** Toque o deslizamiento sobre la pelota. */
  onThrow?: (dir?: Vec2) => void;
  onPickItem?: (uid: string | null) => void;
  onDragItem?: (uid: string, at: Vec2) => void;
};

/** Visor de un animal del catálogo (`src/game/petStage.ts`). */
export type PetStage = { show(id: VarietyId): Promise<void>; dispose(): void };

/** El paseo por el barrio. Quién va y qué hace lo lleva `StrollSim`; la vista lo dibuja y le pasa los gestos. */
export type StrollViewProps = {
  sim: StrollSim;
  /** La primera va delante. */
  pets: ViewPet[];
  onReady?: () => void;
  /** Primer gesto para caminar: ya no hace falta explicar cómo se hace. */
  onWalk?: () => void;
};
