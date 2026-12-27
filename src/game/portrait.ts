// Retrato de cuerpo entero de una mascota: una imagen fija y transparente, para enseñarla fuera de
// Mi mundo sin tener una escena 3D abierta. Se dibuja una vez y se libera todo.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { ViewPet } from '../core/game/view';
import type { WearSlot } from '../core/game/catalog/items';
import type { Mood } from '../core/game/wellbeing';
import type { SimPet } from '../core/game/petSim';
import { disposeObject } from './engine/dispose';
import { animatePet } from './models/petAnimator';
import { petModel } from './models/petModels';
import { isLoaded, load } from './models/pets/sculpted';
import { wear } from './models/wearables';

const SIZE = 560;
/** De tres cuartos, mirando hacia la izquierda, donde está el título. */
const VIEW = new THREE.Vector3(-0.5, 0.16, 1).normalize();
const STILL = {
  walker: { character: { position: { x: 0, z: 0 }, facing: 0 }, path: [] },
  y: 0, moving: false, speed: 0, poseTime: 0, activity: 'mirar', phase: 'hacer', left: 1,
  look: null, target: null, friend: null, mount: null, last: null, treated: false, pose: 'pie',
};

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

export async function petPortrait(pet: Pick<ViewPet, 'species' | 'look' | 'worn'>, mood: Mood): Promise<string> {
  await load(pet.species);
  if (!isLoaded(pet.species)) throw new Error('El modelo no se ha podido descargar.');
  const canvas = document.createElement('canvas');
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  const pm = new THREE.PMREMGenerator(gl);
  const env = pm.fromScene(new RoomEnvironment(), 0.04);
  const model = petModel(pet.species, pet.look);
  try {
    gl.toneMapping = THREE.NeutralToneMapping;
    gl.setPixelRatio(1);
    gl.setSize(SIZE, SIZE, false);
    gl.setClearColor('#000', 0);
    for (const [slot, id] of Object.entries(pet.worn)) if (id) wear(model, slot as WearSlot, id);
    const animator = animatePet(model, 0.6);
    const still = { ...STILL, species: pet.species, id: 'retrato', mood } as unknown as SimPet;
    for (let i = 0; i < 60; i++) animator.update(still, 1 / 30, i / 30, 0.5);

    const scene = new THREE.Scene();
    scene.environment = env.texture;
    scene.environmentIntensity = 0.45;
    const key = new THREE.DirectionalLight('#fff4e4', 2.2);
    key.position.set(-2.6, 5, 4);
    scene.add(new THREE.HemisphereLight('#ffffff', '#d6d0c6', 1.1), key, model.root);
    const bounds = new THREE.Box3().setFromObject(model.root);
    const centre = bounds.getCenter(new THREE.Vector3());
    const radius = bounds.getSize(new THREE.Vector3()).length() / 2;
    const camera = new THREE.PerspectiveCamera(24, 1, 0.05, 50);
    camera.position.copy(centre).addScaledVector(VIEW, (radius * 0.98) / Math.sin((12 * Math.PI) / 180));
    camera.lookAt(centre);
    gl.render(scene, camera);
    // Safari no sabe guardar WebP desde un lienzo: en ese caso devuelve un PNG.
    return trimmed(canvas).toDataURL('image/webp', 0.9);
  } finally {
    disposeObject(model.root);
    env.dispose();
    pm.dispose();
    gl.dispose();
    gl.forceContextLoss();
  }
}
