// Luz de estudio suave sobre un fondo continuo del mismo tono.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function studio(canvas: HTMLCanvasElement, tone = '#efc9a0') {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.VSMShadowMap;
  gl.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  const bg = new THREE.Color(tone);
  scene.background = bg;
  scene.environment = new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.06).texture;
  scene.environmentIntensity = 0.34;
  const key = new THREE.DirectionalLight('#fff0dc', 2.1);
  key.position.set(1.0, 2.3, 1.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -1.4, right: 1.4, top: 1.3, bottom: -1.3, near: 0.3, far: 6 });
  key.shadow.radius = 14;
  key.shadow.normalBias = 0.012;
  key.shadow.bias = -0.0004;
  const rim = new THREE.DirectionalLight('#ffe3c4', 0.8);
  rim.position.set(-1.5, 1.1, -1.2);
  scene.add(key, rim, new THREE.HemisphereLight('#fff8ee', tone, 0.55));
  // Suelo sin horizonte: solo recoge sombra
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ color: '#8a5230', opacity: 0.26 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const camera = new THREE.PerspectiveCamera(22, 1, 0.05, 20);
  return { gl, scene, camera };
}
