// Retrato de cuerpo entero de una mascota: una imagen fija y transparente, para enseñarla fuera de
// Mi mundo sin tener una escena 3D abierta. Se dibuja una vez y se libera todo.
import * as THREE from 'three';
import type { ViewPet } from '../core/game/view';
import type { WearSlot } from '../core/game/catalog/items';
import type { Mood } from '../core/game/wellbeing';
import { disposeObject } from './engine/dispose';
import { animatePet } from './models/petAnimator';
import { petModel } from './models/petModels';
import { isLoaded, load } from './models/pets/sculpted';
import { wear } from './models/wearables';
import { showcase, standing } from './showcase';

const SIZE = 560;
/** De tres cuartos, mirando hacia la izquierda, donde está el título. */
const VIEW = new THREE.Vector3(0.82, 0.18, 1).normalize();
const FRONT = new THREE.Vector3(0.2, 0.05, 1).normalize();
/** Recorta los bordes vacíos: así la mascota apoya las patas justo en el borde de la imagen. */
function trimmed(source: HTMLCanvasElement): HTMLCanvasElement {
  const { width: w, height: h } = source;
  const flat = document.createElement('canvas');
  flat.width = w;
  flat.height = h;
  const c = flat.getContext('2d', { willReadFrequently: true })!;
  c.drawImage(source, 0, 0);
  const { data } = c.getImageData(0, 0, w, h);
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (data[(y * w + x) * 4 + 3] > 24) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < x0) throw new Error('Retrato vacío.');
  const out = document.createElement('canvas');
  out.width = x1 - x0 + 1;
  out.height = y1 - y0 + 1;
  out.getContext('2d')!.drawImage(flat, -x0, -y0);
  return out;
}

/** `face`: solo la cabeza, cuadrada y de frente, para las fichas pequeñas. */
export async function petPortrait(pet: Pick<ViewPet, 'species' | 'variety' | 'worn'>, mood: Mood, { face = false, size = SIZE } = {}): Promise<string> {
  await load(pet.variety);
  if (!isLoaded(pet.variety)) throw new Error('El modelo no se ha podido descargar.');
  const canvas = document.createElement('canvas');
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  const { scene, dispose } = showcase(gl);
  const model = petModel(pet.variety);
  try {
    gl.setPixelRatio(1);
    gl.setSize(size, size, false);
    for (const [slot, id] of Object.entries(pet.worn)) if (id) wear(model, slot as WearSlot, id);
    const animator = animatePet(model, 0.6);
    const still = standing(pet.species, 'pie', mood);
    for (let i = 0; i < 60; i++) animator.update(still, 1 / 30, i / 30, 0.5);

    scene.add(model.root);
    model.root.updateMatrixWorld(true); // se mide donde están los huesos, no en reposo
    const bounds = new THREE.Box3().setFromObject(model.root);
    const centre = bounds.getCenter(new THREE.Vector3());
    let radius = (bounds.getSize(new THREE.Vector3()).length() / 2) * 0.98;
    if (face) {
      // De la barbilla a la punta de las orejas
      const head = model.head.getWorldPosition(new THREE.Vector3());
      const low = head.y - model.fit.headTop * 1.05;
      radius = Math.max(bounds.max.y - low, model.fit.headR * 2.7) * 0.5;
      centre.set(head.x, low + radius, head.z);
    }
    const camera = new THREE.PerspectiveCamera(24, 1, 0.05, 50);
    camera.position.copy(centre).addScaledVector(face ? FRONT : VIEW, radius / Math.sin((12 * Math.PI) / 180));
    camera.lookAt(centre);
    gl.render(scene, camera);
    // Safari no sabe guardar WebP desde un lienzo: en ese caso devuelve un PNG.
    return (face ? canvas : trimmed(canvas)).toDataURL('image/webp', 0.9);
  } finally {
    disposeObject(model.root);
    dispose();
    gl.dispose();
    gl.forceContextLoss();
  }
}
