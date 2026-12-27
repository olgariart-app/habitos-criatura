// La mascota que se está cuidando, en la cabecera de Hábitos: su nombre, cómo está y su retrato.
// Es un adorno: si el juego no tiene mascotas o el retrato falla, los hábitos siguen igual.
import { Link } from 'react-router';
import { MOOD_TEXT, moodOf, wellbeingAt } from '../../core/game/wellbeing';
import { useWorld } from '../../data/game/worldRepo';
import { IconWorld } from '../components/Icons';
import { usePetPortrait } from './usePetPortrait';

export function HomePet() {
  const world = useWorld();
  const pet = world?.pets.find((p) => p.id === world.selected);
  const level = pet ? wellbeingAt(pet.fed, new Date()) : 0;
  const mood = moodOf(level);
  const image = usePetPortrait(pet, mood);
  if (!world) return null;
  return (
    <>
      <Link to="/mundo" className="home-pill" aria-label={pet ? `${pet.name}, ${MOOD_TEXT[mood].name.toLowerCase()}. Ir a Mi mundo` : undefined}>
        <IconWorld size={19} />
        {pet ? pet.name : 'Elige tu mascota'}
        {pet && (
          <span className={`home-energy ${mood}`} aria-hidden="true">
            <span style={{ width: `${Math.max(6, level)}%` }} />
          </span>
        )}
      </Link>
      {image && <img key={image.length} className="home-pet" src={image} alt="" draggable={false} />}
    </>
  );
}
