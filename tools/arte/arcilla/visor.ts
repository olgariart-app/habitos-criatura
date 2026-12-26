// Visor de la prueba: elegir animal, vista y color; girar y acercar; medir la fluidez.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { studio } from './estudio';
import type { Id } from './formas';
import { COLORS, piece, type Colors } from './pieza';

declare const __GLBS__: Record<Id, string>;
const $ = (id: string) => document.getElementById(id)!;
type P = [number, number, number];
type View = { from: P; to: P };

const PETS: Record<string, { id: Id; x: number; z: number; turn: number }> = {
  Gato: { id: 'gato', x: -0.31, z: 0, turn: 0.2 },
  Perro: { id: 'perro', x: 0.31, z: 0, turn: -0.2 },
  Conejo: { id: 'conejo', x: -0.92, z: -0.05, turn: 0.35 },
  Zorro: { id: 'zorro', x: 0.92, z: -0.05, turn: -0.35 },
};
const TOGETHER = 'Los cuatro';
const VIEWS: Record<string, View> = {
  Cuerpo: { from: [1.15, 0.72, 2.15], to: [0, 0.37, -0.03] },
  Cara: { from: [0.18, 0.55, 1.75], to: [0, 0.47, 0.1] },
  Perfil: { from: [2.4, 0.5, 0.2], to: [0, 0.37, -0.05] },
  Detrás: { from: [-1.2, 0.75, -2.1], to: [0, 0.37, -0.03] },
};
const GROUP: View = { from: [0, 0.95, 3.6], to: [0, 0.36, 0] };
/** En vertical, dos delante y dos detrás, vistos desde algo más arriba. */
const GROUP_TALL: View = { from: [0, 2.35, 3.7], to: [0, 0.36, -0.1] };
const TINTS: Record<string, Partial<Colors> | null> = {
  Natural: null,
  Arena: { base: '#e6cba4', mark: '#a9764f' },
  Coral: { base: '#e59a84', mark: '#a8574c' },
  Azul: { base: '#8ea6dc', mark: '#5a70b0' },
  Menta: { base: '#86c4ad', mark: '#4c8f7b' },
  Carbón: { base: '#6a6d7c', mark: '#474955', pale: '#d9d5cf' },
};

async function start() {
  const canvas = $('c') as HTMLCanvasElement;
  const { gl, scene, camera } = studio(canvas);
  const pets: Record<string, Awaited<ReturnType<typeof piece>>> = {};
  await Promise.all(Object.entries(PETS).map(async ([n, p]) => {
    const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(__GLBS__[p.id]), (c) => c.charCodeAt(0))]));
    pets[n] = await piece(url, p.id);
    URL.revokeObjectURL(url);
    scene.add(pets[n].root);
  }));
  let who = TOGETHER;
  const orbit = new OrbitControls(camera, canvas);
  Object.assign(orbit, { enableDamping: true, enablePan: false, minDistance: 0.7, maxDistance: 9, minPolarAngle: 0.6, maxPolarAngle: 1.52 });
  let goal: { from: THREE.Vector3; to: THREE.Vector3 } | null = null;
  const press = (box: string, n: string) => { for (const b of $(box).querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.textContent === n)); };
  const tall = () => camera.aspect < 1.1;
  const look = (v: View, jump = false) => {
    const from = new THREE.Vector3(...v.from), to = new THREE.Vector3(...v.to);
    // En una pantalla estrecha hace falta alejarse para que quepa todo
    from.sub(to).multiplyScalar(Math.max(1, (who !== TOGETHER ? 0.82 : tall() ? 0.95 : 1.95) / camera.aspect)).add(to);
    goal = { from, to };
    if (jump || matchMedia('(prefers-reduced-motion: reduce)').matches) { camera.position.copy(from); orbit.target.copy(to); goal = null; }
  };
  const show = (name: string, jump = false) => {
    who = name;
    const all = name === TOGETHER;
    for (const [n, p] of Object.entries(PETS)) {
      const { root } = pets[n];
      root.visible = all || n === name;
      const back = Math.abs(p.x) > 0.5;
      if (!all) root.position.set(0, 0, 0);
      else if (tall()) root.position.set(Math.sign(p.x) * (back ? 0.33 : 0.3), 0, back ? -0.68 : 0.42);
      else root.position.set(p.x, 0, p.z);
      root.rotation.y = all ? p.turn : 0;
    }
    press('pets', name);
    press('views', all ? '' : 'Cuerpo');
    look(all ? (tall() ? GROUP_TALL : GROUP) : VIEWS.Cuerpo, jump);
  };
  const go = (name: string, jump = false) => { if (who === TOGETHER) show('Gato'); look(VIEWS[name], jump); press('views', name); };
  const tint = (n: string) => { for (const [k, p] of Object.entries(PETS)) pets[k].setColors({ ...COLORS[p.id], ...TINTS[n] }); press('coats', n); };
  const button = (box: string, name: string, click: () => void) => {
    const b = document.createElement('button');
    b.textContent = name;
    b.addEventListener('click', click);
    $(box).append(b);
  };
  for (const n of [TOGETHER, ...Object.keys(PETS)]) button('pets', n, () => show(n));
  for (const n of Object.keys(VIEWS)) button('views', n, () => go(n));
  for (const n of Object.keys(TINTS)) button('coats', n, () => tint(n));
  press('coats', 'Natural');
  orbit.addEventListener('start', () => { goal = null; });
  const size = () => {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement!;
    gl.setPixelRatio(Math.min(2, devicePixelRatio));
    gl.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (who === TOGETHER) show(who, true); // al girar el móvil, se recolocan
  };
  new ResizeObserver(size).observe(canvas.parentElement!);
  size();
  show(TOGETHER, true);

  let last = performance.now(), frames = 0, since = last, clock = 1;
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
    Object.values(pets).forEach((p, i) => p.live(clock + i * 1.3));
    gl.render(scene, camera);
    frames++;
    if (now - since > 1000) { $('fps').textContent = `${Math.round((frames * 1000) / (now - since))} imágenes por segundo`; frames = 0; since = now; }
  });
  $('wait').remove();
  Object.assign(window, { visor: { show, go, tint } });
}
start().catch((e) => { $('wait').textContent = `No se ha podido mostrar la prueba en este dispositivo (${(e as Error).message}).`; });
