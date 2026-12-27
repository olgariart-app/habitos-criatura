// Retrato de cuerpo entero de una mascota para la cabecera de Hábitos. Se dibuja en 3D una sola vez
// por aspecto, cuando la pantalla ya está lista, y se guarda entre los datos internos del dispositivo
// (no viaja en las copias; si falta, se vuelve a dibujar). Si algo falla no hay imagen y nada más cambia.
import { useEffect, useState } from 'react';
import type { Pet } from '../../core/game/pets';
import type { Mood } from '../../core/game/wellbeing';
import { getDB } from '../../data/db';
import { getMeta, setMeta } from '../../data/metaRepo';
import { loadPortrait } from '../../game';
import { petImage } from './PetImage';

/** Subir al cambiar los modelos, para que se dibujen de nuevo. */
const VERSION = 2;
const KEEP = 4;
type Drawn = { key: string; image: string };

const keyOf = (p: Pet, mood: Mood) => JSON.stringify([VERSION, p.variety, p.worn, mood]);
const saved = async () => (await getMeta<Drawn[]>(getDB(), 'petPortraits')) ?? [];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** El último, para que la mascota esté ya al volver a Hábitos desde otra pantalla. */
let last: Drawn | null = null;

export function usePetPortrait(pet: Pet | undefined, mood: Mood): string | null {
  // Sin accesorios y de buen ánimo ya hay una imagen hecha
  const plain = pet && mood === 'activo' && !Object.values(pet.worn).some(Boolean) ? petImage(pet.variety) : null;
  const key = pet && !plain ? keyOf(pet, mood) : null;
  const [drawn, setDrawn] = useState<Drawn | null>(last);
  useEffect(() => {
    if (!pet || !key || last?.key === key) return;
    let alive = true;
    const show = (d: Drawn) => {
      last = d;
      if (alive) setDrawn(d);
    };
    const run = async () => {
      const found = (await saved()).find((d) => d.key === key);
      if (found) return show(found);
      await wait(350);
      if (!alive) return;
      const { petPortrait } = await loadPortrait();
      const d = { key, image: await petPortrait(pet, mood) };
      show(d);
      await setMeta(getDB(), 'petPortraits', [d, ...(await saved()).filter((x) => x.key !== key)].slice(0, KEEP));
    };
    run().catch(() => undefined);
    return () => {
      alive = false;
    };
    // La clave ya resume la mascota y su ánimo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return plain ?? (drawn && drawn.key === key ? drawn.image : null);
}
