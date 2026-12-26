// Visor de la muestra: elegir animal, cara, color y textura, girar y acercar, y medir la fluidez.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { FACES } from './cara';
import { stage } from './estudio';
import { coatOf, pet, type Pet, type PetKind } from './mascotaViva';
import { LAYERS, type Coat } from './pelo';

declare const __GLBS__: Record<string, string>;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
type P = [number, number, number];

const PETS: Record<string, { kind: PetKind; x: number; z: number; turn: number }> = {
  Gato: { kind: 'gato', x: 0, z: 0.1, turn: 0.22 },
  Perro: { kind: 'perro', x: -0.4, z: 0.02, turn: 0.3 },
  Conejo: { kind: 'conejo', x: 0.4, z: 0.02, turn: -0.25 },
};
const TOGETHER = 'Los tres';
const VIEWS: Record<string, { from: P; to: P }> = {
  Cuerpo: { from: [1.15, 0.6, 1.95], to: [0, 0.37, -0.06] },
  Cara: { from: [0.2, 0.55, 1.5], to: [0, 0.5, 0.15] },
  Perfil: { from: [2.2, 0.48, 0.25], to: [0, 0.37, -0.06] },
};
const GROUP: { from: P; to: P } = { from: [0.12, 0.62, 2.75], to: [0, 0.34, 0] };
const FACE_TEXT: Record<string, string> = {
  Dulce: 'Ojos oscuros y sencillos, con mucho brillo. Una expresión dulce y tranquila.',
  Despierta: 'Ojos grandes de color, bien abiertos, y sonrisa más marcada. Es la más expresiva.',
  Serena: 'Ojos de color con el párpado algo bajado. Una expresión relajada y cariñosa.',
};
const COATS: Record<string, Coat | null> = {
  Natural: null,
  Coral: { base: '#ec9a86', cream: '#fbeee2', dark: '#a8574c' },
  Azul: { base: '#7f9fe8', cream: '#f2efe6', dark: '#4a62a8' },
  Menta: { base: '#6fc3a8', cream: '#f4efdc', dark: '#3b8270' },
  Lavanda: { base: '#a68fe0', cream: '#f3edf6', dark: '#6a55a4' },
};

async function start() {
  const canvas = $<HTMLCanvasElement>('c');
  const { gl, scene, camera } = stage(canvas, false);
  const pets: Record<string, Pet> = {};
  for (const [n, p] of Object.entries(PETS)) {
    pets[n] = await pet(p.kind, Uint8Array.from(atob(__GLBS__[p.kind]), (c) => c.charCodeAt(0)).buffer);
    scene.add(pets[n].root);
  }
  let who = TOGETHER, layers = LAYERS;
  const orbit = new OrbitControls(camera, canvas);
  Object.assign(orbit, { enableDamping: true, enablePan: false, minDistance: 0.4, maxDistance: 5, minPolarAngle: 0.7, maxPolarAngle: 1.53, minAzimuthAngle: -1.5, maxAzimuthAngle: 1.5 });

  let goal: { from: THREE.Vector3; to: THREE.Vector3 } | null = null;
  const size = () => {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement!;
    gl.setPixelRatio(Math.min(2, devicePixelRatio));
    gl.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.9 ? 34 : 26;
    camera.updateProjectionMatrix();
  };
  const press = (box: string, n: string) => { for (const b of $(box).querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.textContent === n)); };
  const look = (v: { from: P; to: P }, jump = false) => {
    const from = new THREE.Vector3(...v.from), to = new THREE.Vector3(...v.to);
    // En una pantalla estrecha, los tres solo caben desde más lejos
    if (who === TOGETHER) from.sub(to).multiplyScalar(Math.max(1, 1.02 / camera.aspect)).add(to);
    goal = { from, to };
    if (jump || matchMedia('(prefers-reduced-motion: reduce)').matches) { camera.position.copy(from); orbit.target.copy(to); goal = null; }
  };
  const go = (name: string, jump = false) => {
    if (who === TOGETHER) show('Gato');
    look(VIEWS[name], jump);
    press('views', name);
  };
  const show = (name: string, jump = false) => {
    who = name;
    const all = name === TOGETHER;
    for (const [n, p] of Object.entries(PETS)) {
      const { root } = pets[n];
      root.visible = all || n === name;
      root.position.set(all ? p.x : 0, 0, all ? p.z : 0);
      root.rotation.y = all ? p.turn : 0;
      pets[n].setLayers(all ? Math.min(8, layers) : layers);
    }
    press('pets', name);
    press('views', all ? '' : 'Cuerpo');
    look(all ? GROUP : VIEWS.Cuerpo, jump);
  };
  orbit.addEventListener('start', () => { goal = null; });
  const button = (box: string, name: string, click: () => void) => {
    const b = document.createElement('button');
    b.textContent = name;
    b.addEventListener('click', click);
    $(box).append(b);
    return b;
  };
  const wear = (n: string) => { for (const p of Object.values(pets)) p.setFace(FACES[n]); $('text').textContent = FACE_TEXT[n]; press('faces', n); };
  for (const n of [TOGETHER, ...Object.keys(PETS)]) button('pets', n, () => show(n));
  for (const n of Object.keys(FACES)) button('faces', n, () => wear(n));
  for (const n of Object.keys(VIEWS)) button('views', n, () => go(n));
  for (const [n, c] of Object.entries(COATS)) button('coats', n, () => { for (const [k, p] of Object.entries(PETS)) pets[k].setCoat(c ?? coatOf(p.kind)); press('coats', n); });
  for (const [n, k] of [['Completa', LAYERS], ['Ligera', 7]] as const) button('fur', n, () => { layers = k; for (const p of Object.values(pets)) p.setLayers(who === TOGETHER ? Math.min(8, k) : k); press('fur', n); });
  press('coats', 'Natural');
  press('fur', 'Completa');
  wear('Dulce');
  new ResizeObserver(size).observe(canvas.parentElement!);
  size();
  show(TOGETHER, true);

  let last = performance.now(), frames = 0, since = last, clock = 0;
  gl.setAnimationLoop((now) => {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    clock += dt;
    if (goal) {
      const k = 1 - Math.exp(-dt * 5);
      camera.position.lerp(goal.from, k);
      orbit.target.lerp(goal.to, k);
      if (camera.position.distanceTo(goal.from) < 0.003) goal = null;
    }
    orbit.update();
    Object.values(pets).forEach((p, i) => { if (p.root.visible) p.update(clock + i * 1.7); });
    gl.render(scene, camera);
    frames++;
    if (now - since > 1000) { $('fps').textContent = `${Math.round((frames * 1000) / (now - since))} imágenes por segundo`; frames = 0; since = now; }
  });
  $('wait').remove();
  Object.assign(window, { visor: { go, show, wear, gl } });
}
start().catch((e) => { $('wait').textContent = `No se ha podido mostrar la muestra en este dispositivo (${(e as Error).message}).`; });
