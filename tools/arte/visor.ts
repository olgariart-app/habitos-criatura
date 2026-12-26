// Visor de la muestra: girar, acercar, cambiar de pieza y de pelaje, y medir la fluidez.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { stage } from './estudio';
import { LAYERS } from './pelo';
import { NATURAL, fox } from './zorroVivo';

declare const __GLB__: string;
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
type P = [number, number, number];

const VIEWS: Record<string, { from: P; to: P; text: string }> = {
  Conjunto: { from: [0.75, 0.75, 2.75], to: [0.02, 0.34, -0.1], text: 'La mascota y sus objetos comparten luz, escala y paleta.' },
  Zorro: { from: [1.25, 0.6, 1.5], to: [0, 0.38, -0.02], text: 'Anatomía y proporciones de fénec, con pelo que sigue el cuerpo.' },
  Mirada: { from: [0.22, 0.64, 1.15], to: [0, 0.57, 0.22], text: 'Iris con córnea, párpados que se cierran y hocico esculpido.' },
  Cuenco: { from: [0.46, 0.4, 1.05], to: [0.3, 0.045, 0.42], text: 'Gres esmaltado con motas, base de barro y croquetas irregulares.' },
  Cama: { from: [-0.55, 0.62, 0.75], to: [-0.6, 0.06, -0.38], text: 'Borreguillo hecho con el mismo sistema que el pelo de la mascota.' },
  Taburete: { from: [1.05, 0.85, 0.75], to: [0.62, 0.36, -0.62], text: 'Roble con veta y poro, maceta de barro y hojas una a una.' },
  Ovillo: { from: [-0.18, 0.22, 0.85], to: [-0.27, 0.055, 0.36], text: 'Hebra de lana torcida, enrollada en varias direcciones.' },
};
const COATS = { Arena: NATURAL, Canela: { base: '#a8623a', cream: '#e2cdb0', dark: '#2b1a13' }, Ceniza: { base: '#8b8580', cream: '#dcd6cc', dark: '#2a2725' }, Nieve: { base: '#d8cfc2', cream: '#ece6da', dark: '#8a7d70' } };

async function start() {
  const canvas = $<HTMLCanvasElement>('c');
  const { gl, scene, camera } = stage(canvas, false);
  const bytes = Uint8Array.from(atob(__GLB__), (c) => c.charCodeAt(0));
  const pet = await fox(bytes.buffer);
  scene.add(pet.root);
  const orbit = new OrbitControls(camera, canvas);
  Object.assign(orbit, { enableDamping: true, enablePan: false, minDistance: 0.4, maxDistance: 3.6, minPolarAngle: 0.7, maxPolarAngle: 1.53, minAzimuthAngle: -1.15, maxAzimuthAngle: 1.15 });

  let goal: { from: THREE.Vector3; to: THREE.Vector3 } | null = null;
  const size = () => {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement!;
    gl.setPixelRatio(Math.min(2, devicePixelRatio));
    gl.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.9 ? 34 : 26;
    camera.updateProjectionMatrix();
  };
  const go = (name: string, jump = false) => {
    const v = VIEWS[name];
    $('text').textContent = v.text;
    for (const b of $('views').children) b.setAttribute('aria-pressed', String(b.textContent === name));
    goal = { from: new THREE.Vector3(...v.from), to: new THREE.Vector3(...v.to) };
    if (jump || matchMedia('(prefers-reduced-motion: reduce)').matches) { camera.position.copy(goal.from); orbit.target.copy(goal.to); goal = null; }
  };
  orbit.addEventListener('start', () => { goal = null; });
  const button = (box: string, name: string, click: () => void) => {
    const b = document.createElement('button');
    b.textContent = name;
    b.addEventListener('click', click);
    $(box).append(b);
    return b;
  };
  for (const n of Object.keys(VIEWS)) button('views', n, () => go(n));
  const press = (box: string, n: string) => { for (const b of $(box).children) b.setAttribute('aria-pressed', String(b.textContent === n)); };
  for (const [n, c] of Object.entries(COATS)) button('coats', n, () => { pet.setCoat(c); press('coats', n); });
  for (const [n, k] of [['Completo', LAYERS], ['Ligero', 12]] as const) button('fur', n, () => { pet.setLayers(k); press('fur', n); });
  press('coats', 'Arena');
  press('fur', 'Completo');
  new ResizeObserver(size).observe(canvas.parentElement!);
  size();
  go('Conjunto', true);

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
    pet.update(clock);
    gl.render(scene, camera);
    frames++;
    if (now - since > 1000) { $('fps').textContent = `${Math.round((frames * 1000) / (now - since))} imágenes por segundo`; frames = 0; since = now; }
  });
  $('wait').remove();
  Object.assign(window, { visor: { go, gl } });
}
start().catch((e) => { $('wait').textContent = `No se ha podido mostrar la muestra en este dispositivo (${(e as Error).message}).`; });
