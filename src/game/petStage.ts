// Visor de un animal del catálogo: respira, mira y cambia de postura, y se gira con el dedo.
import * as THREE from 'three';
import { varietyOf } from '../core/game/catalog/species';
import type { Pose } from '../core/game/petSim';
import type { PetStage } from '../core/game/view';
import { disposeObject } from './engine/dispose';
import { animatePet, type Animator } from './models/petAnimator';
import { petModel, type PetModel } from './models/petModels';
import { load } from './models/pets/sculpted';
import { showcase, standing } from './showcase';

/** De tres cuartos, como en su imagen fija: al aparecer no se nota el cambio. */
const TURN = -0.68;
/** Lo que va haciendo mientras se le mira, y cuántos segundos. */
const SHOW: [Pose, number][] = [['pie', 5], ['sentado', 5], ['feliz', 2.5], ['pie', 4], ['mirar-arriba', 3.5], ['jugar', 2.5]];

export function mountPetStage(host: HTMLElement): PetStage {
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  const canvas = gl.domElement;
  canvas.style.touchAction = 'pan-y'; // de lado gira; hacia arriba se sigue desplazando la página
  host.append(canvas);
  gl.setPixelRatio(Math.min(2, devicePixelRatio));
  const { scene, dispose } = showcase(gl);
  const camera = new THREE.PerspectiveCamera(24, 1, 0.05, 50);
  const turntable = new THREE.Group();
  turntable.rotation.y = TURN;
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blob(), transparent: true, depthWrite: false }));
  shade.position.y = 0.002;
  turntable.add(shade);
  scene.add(turntable);

  let model: PetModel | null = null;
  let animator: Animator | null = null;
  let pet = standing('gato', 'pie');
  let step = 0, left = 0, time = 0, spin = 0, held = false, frame = 0, before = 0, gone = false, wanted = '';

  const size = () => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    gl.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const watcher = new ResizeObserver(size);
  watcher.observe(host);
  size();

  const clear = () => {
    if (!model) return;
    model.root.removeFromParent();
    disposeObject(model.root);
    model = null;
  };
  const tick = (ms: number) => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (ms - before) / 1000);
    before = ms;
    if (!model || !animator) return;
    time += dt;
    left -= dt;
    if (left < 0) {
      step = (step + 1) % SHOW.length;
      pet.pose = SHOW[step][0];
      left = SHOW[step][1];
    }
    if (!held) {
      turntable.rotation.y += spin * dt;
      spin *= Math.exp(-dt * 3);
    }
    animator.update(pet, dt, time, 0.5);
    gl.render(scene, camera);
  };
  const visible = () => {
    cancelAnimationFrame(frame);
    if (document.visibilityState === 'hidden') return;
    before = performance.now();
    frame = requestAnimationFrame(tick);
  };
  document.addEventListener('visibilitychange', visible);
  visible();

  let x = 0, at = 0;
  const down = (e: PointerEvent) => {
    held = true;
    spin = 0;
    x = e.clientX;
    at = e.timeStamp;
    canvas.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!held) return;
    const by = (e.clientX - x) * 0.011;
    turntable.rotation.y += by;
    spin = by / Math.max(0.008, (e.timeStamp - at) / 1000);
    x = e.clientX;
    at = e.timeStamp;
  };
  const up = () => (held = false);
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  return {
    async show(id) {
      wanted = id;
      await load(id);
      if (gone || wanted !== id) return;
      clear();
      model = petModel(id);
      pet = standing(varietyOf(id).species, 'pie');
      animator = animatePet(model, 0.6);
      for (let i = 0; i < 30; i++) animator.update(pet, 1 / 30, time, 0.5);
      step = 0;
      left = SHOW[0][1];
      turntable.add(model.root);
      // Encuadre: el animal entero, con sitio para girarlo
      const turned = turntable.rotation.y;
      turntable.rotation.y = 0; // se mide de frente
      turntable.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model.root);
      turntable.rotation.y = turned;
      const s = box.getSize(new THREE.Vector3());
      shade.scale.set(s.x * 1.5, 1, s.z * 1.35);
      shade.position.z = (box.min.z + box.max.z) / 2;
      const y = box.max.y * 0.47;
      const far = Math.max(box.max.y * 0.6, (Math.hypot(s.x, s.z) * 0.46) / Math.max(0.5, camera.aspect)) / Math.tan((12 * Math.PI) / 180);
      camera.position.set(0, y + far * 0.16, far);
      camera.lookAt(0, y, 0);
      gl.render(scene, camera);
    },
    dispose() {
      gone = true;
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', visible);
      watcher.disconnect();
      clear();
      disposeObject(shade);
      dispose();
      gl.dispose();
      gl.forceContextLoss();
      canvas.remove();
    },
  };
}

/** Sombra suave en el suelo. */
function blob(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 6, 64, 64, 64);
  g.addColorStop(0, 'rgba(40,30,20,.34)');
  g.addColorStop(0.55, 'rgba(40,30,20,.14)');
  g.addColorStop(1, 'rgba(40,30,20,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
