// Estudio de la muestra: luz de ventana, fondo neutro y sombras suaves. `window.arte` hace fotos.
import * as THREE from 'three';
import { bed, bowl, plant, room, stool, yarn } from './objetos';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function stage(canvas: HTMLCanvasElement, keep = true) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: keep });
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFShadowMap;
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = 0.82;
  const scene = new THREE.Scene();
  const bg = new THREE.Color('#e6ddcf');
  scene.background = bg;
  scene.fog = new THREE.Fog(bg, 2.6, 6);
  scene.environment = new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.3;
  const key = new THREE.DirectionalLight('#ffe7cb', 2.3);
  key.position.set(1.3, 1.7, 1.25);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -1.3, right: 1.3, top: 1.2, bottom: -1.2, near: 0.5, far: 5 });
  key.shadow.radius = 7;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.012;
  const back = new THREE.DirectionalLight('#cfe0ff', 1.5);
  back.position.set(-1.4, 1.2, -1.5);
  scene.add(key, back, new THREE.HemisphereLight('#fff6ea', '#b79d80', 0.35));
  scene.add(room());
  // Objetos de la muestra, alrededor de la mascota
  const things: [THREE.Object3D, number, number, number][] = [[bowl(), 0.3, 0.42, 0], [bed(), -0.62, -0.42, 0.6], [yarn(), -0.27, 0.36, 0], [stool(), 0.62, -0.62, 0.2]];
  for (const [o, x, z, turn] of things) { o.position.x = x; o.position.z = z; o.rotation.y = turn; scene.add(o); }
  things[2][0].position.y = 0.0555;
  const pot = plant();
  pot.position.set(0.62, 0.3265, -0.62);
  scene.add(pot);
  const camera = new THREE.PerspectiveCamera(26, 1, 0.05, 20);
  return { gl, scene, camera, key };
}
