// Un animal solo, fuera de la habitación: el mismo escenario y la misma luz para el retrato fijo,
// el visor que se gira con el dedo y las imágenes del catálogo.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Pose, SimPet } from '../core/game/petSim';
import type { SpeciesId } from '../core/game/catalog/species';
import type { Mood } from '../core/game/wellbeing';

export function showcase(gl: THREE.WebGLRenderer): { scene: THREE.Scene; dispose(): void } {
  gl.toneMapping = THREE.NeutralToneMapping;
  gl.setClearColor('#000', 0);
  const pm = new THREE.PMREMGenerator(gl);
  const env = pm.fromScene(new RoomEnvironment(), 0.04);
  pm.dispose();
  const scene = new THREE.Scene();
  scene.environment = env.texture;
  scene.environmentIntensity = 0.45;
  const key = new THREE.DirectionalLight('#fff4e4', 2.2);
  key.position.set(-2.6, 5, 4);
  scene.add(new THREE.HemisphereLight('#ffffff', '#d6d0c6', 1.1), key);
  return { scene, dispose: () => env.dispose() };
}

/** Un animal quieto en una postura, con lo mínimo que mira la animación. */
export const standing = (species: SpeciesId, pose: Pose, mood: Mood = 'activo') =>
  ({
    walker: { character: { position: { x: 0, z: 0 }, facing: 0 }, path: [] },
    y: 0, moving: false, speed: 0, poseTime: 0, activity: 'mirar', phase: 'hacer', left: 1,
    look: null, target: null, friend: null, mount: null, last: null, treated: false,
    id: 'solo', species, pose, mood,
  }) as unknown as SimPet;
