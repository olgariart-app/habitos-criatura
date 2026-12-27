// Imágenes de los animales (public/pets, generadas con tools/thumbnails.mjs a partir de sus modelos).
import type { VarietyId } from '../../core/game/catalog/species';

export const petImage = (id: VarietyId) => `${import.meta.env.BASE_URL}pets/${id}.webp`;

/** Cuerpo entero, sin fondo. */
export const PetImage = ({ variety, className = 'pet-img', lazy = true }: { variety: VarietyId; className?: string; lazy?: boolean }) => <img className={className} src={petImage(variety)} alt="" loading={lazy ? 'lazy' : 'eager'} draggable={false} />;

export const PetFace = ({ variety, size = 36 }: { variety: VarietyId; size?: number }) => <img className="pet-face" src={`${import.meta.env.BASE_URL}pets/${variety}-cara.webp`} width={size} height={size} alt="" draggable={false} />;
