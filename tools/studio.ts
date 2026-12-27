// Taller de modelos (solo desarrollo; lo usa tools/thumbnails.mjs). Expone `window.studio`.
import * as THREE from 'three';
import { DEFAULT_ROOM, type Placed, type Room, type RoomStyle } from '../src/core/game/room';
import { ITEMS, type SurfaceKind } from '../src/core/game/catalog/items';
import { varietyOf, VARIETIES, type VarietyId } from '../src/core/game/catalog/species';
import { PetSim } from '../src/core/game/petSim';
import type { ViewMode, ViewPet } from '../src/core/game/view';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { foodModel } from '../src/game/models/food';
import { furniture } from '../src/game/models/furniture';
import { animatePet } from '../src/game/models/petAnimator';
import { petModel } from '../src/game/models/petModels';
import { load } from '../src/game/models/pets/sculpted';
import { EXTERIORS } from '../src/game/models/textures';
import { wear } from '../src/game/models/wearables';
import { petPortrait } from '../src/game/portrait';
import { WorldScene } from '../src/game/scene/worldScene';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
gl.shadowMap.enabled = true;
gl.toneMapping = THREE.NeutralToneMapping;

const pose = { walker: { character: { position: { x: 0, z: 0 }, facing: 0 }, path: [] }, y: 0, moving: false, speed: 0, poseTime: 0, activity: 'mirar', phase: 'hacer', left: 1, look: null, target: null, friend: null, mount: null, last: null, mood: 'activo', treated: false };

/** Recorta los márgenes vacíos: el producto llena la miniatura, centrado. */
function trimmed(size: number): string {
  const [w, h] = [canvas.width, canvas.height];
  const flat = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const c = flat.getContext('2d')!;
  c.drawImage(canvas, 0, 0);
  const { data } = c.getImageData(0, 0, w, h);
  let [x0, y0, x1, y1] = [w, h, 0, 0];
  for (let i = 3; i < data.length; i += 4)
    if (data[i] > 8) {
      const [x, y] = [((i - 3) / 4) % w, Math.floor(i / 4 / w)];
      [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    }
  const side = Math.max(x1 - x0, y1 - y0) * 1.06;
  const out = Object.assign(document.createElement('canvas'), { width: size, height: size });
  const o = out.getContext('2d')!;
  o.imageSmoothingQuality = 'high';
  o.drawImage(flat, (x0 + x1 - side) / 2, (y0 + y1 - side) / 2, side, side, 0, 0, size, size);
  return out.toDataURL('image/webp', 0.86);
}

function still(object: THREE.Object3D, size: number, view: [number, number, number], background: string | null, zoom = 1.12): string {
  gl.setPixelRatio(1);
  gl.setSize(background ? size : size * 2.5, background ? size : size * 2.5);
  gl.setClearColor(background ?? '#000', background ? 1 : 0);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(gl);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;
  scene.add(new THREE.HemisphereLight('#ffffff', '#d6c8b6', 0.95), object);
  const key = new THREE.DirectionalLight('#fff2df', 1.9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 4;
  scene.add(key, key.target);
  object.updateMatrixWorld(true); // las mallas con esqueleto se miden donde están sus huesos
  const b = new THREE.Box3().setFromObject(object);
  const c = b.getCenter(new THREE.Vector3());
  const r = b.getSize(new THREE.Vector3()).length() / 2;
  key.position.copy(c).add(new THREE.Vector3(-2.6, 5, 4).normalize().multiplyScalar(r * 4));
  key.target.position.copy(c);
  Object.assign(key.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: r, far: r * 7 });
  key.shadow.normalBias = r * 0.012;
  const cam = new THREE.PerspectiveCamera(28, 1, 0.05, 50);
  cam.position.copy(c).add(new THREE.Vector3(...view).normalize().multiplyScalar((r * zoom) / Math.sin((14 * Math.PI) / 180)));
  cam.lookAt(c);
  gl.render(scene, cam);
  return background ? canvas.toDataURL('image/webp', 0.86) : trimmed(size);
}

/** Un trozo de habitación con el estilo indicado. */
function corner(style: Partial<RoomStyle>, size: number, view: 'ventana' | 'pared' | 'suelo', items: Placed[] = []): string {
  gl.setPixelRatio(1);
  gl.setSize(size, size);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(view === 'ventana' ? 50 : 34, 1, 0.05, 40);
  const world = new WorldScene(gl, scene, cam, new PetSim());
  world.setRoom({ style: { ...DEFAULT_ROOM.style, ...style }, items });
  world.setDaylight(1);
  world.update(1 / 30);
  if (view === 'ventana') cam.position.set(0, 1.55, 1.2);
  if (view === 'pared') cam.position.set(1.2, 1.5, 0.4);
  if (view === 'suelo') cam.position.set(0, 3, 2.6);
  cam.rotation.set(0, 0, 0);
  cam.lookAt(...((view === 'ventana' ? [0, 1.5, -3] : view === 'pared' ? [2.3, 1.1, -3] : [0, 0, 0.8]) as [number, number, number]));
  cam.fov = view === 'ventana' ? 50 : view === 'pared' ? 46 : 40;
  cam.updateProjectionMatrix();
  gl.render(scene, cam);
  const out = canvas.toDataURL('image/webp', 0.84);
  world.dispose();
  return out;
}
function surface(kind: SurfaceKind, id: string, size: number): string {
  if (kind === 'exterior') {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const full = document.createElement('canvas');
    full.width = 1024;
    full.height = 640;
    EXTERIORS[id](full.getContext('2d')!, 1024, 640, 1);
    c.getContext('2d')!.drawImage(full, 330, 40, 520, 520, 0, 0, size, size);
    return c.toDataURL('image/webp', 0.86);
  }
  if (kind === 'luz') {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d')!;
    const colors = { 'luz-natural': ['#fff6df', '#bcd6fa'], 'luz-calida': ['#fff1d2', '#f0a860'], 'luz-neon': ['#f7a99c', '#8d6fe0'], 'luz-estudio': ['#ffffff', '#d5dbea'] }[id]!;
    const g = x.createRadialGradient(size * 0.36, size * 0.32, size * 0.05, size / 2, size / 2, size * 0.75);
    g.addColorStop(0, colors[0]);
    g.addColorStop(1, colors[1]);
    x.fillStyle = g;
    x.fillRect(0, 0, size, size);
    return c.toDataURL('image/webp', 0.86);
  }
  return corner({ [kind]: id }, size, kind === 'pared' || kind === 'suelo' ? kind : 'ventana');
}
function bundle(ids: string[], size: number): string {
  const style: Partial<RoomStyle> = {};
  const items: Placed[] = [];
  ids.forEach((id) => {
    const it = ITEMS.find((i) => i.id === id)!;
    if (it.kind === 'superficie') style[it.surface] = id;
    if (it.kind === 'mueble') items.push({ uid: id, itemId: id, x: it.flat ? 0 : items.length ? 0.75 : -0.75, z: it.flat ? -0.8 : -1.9, rot: 0 });
  });
  return corner(style, size, 'ventana', items);
}

const studio = {
  items: ITEMS,
  varieties: VARIETIES.map((v) => v.id),
  load,
  /** Mascota suelta en una postura. */
  async pet(id: VarietyId, o: { pose?: string; time?: number; zoom?: number; worn?: Record<string, string>; view?: [number, number, number]; size?: number; bg?: string | null; mood?: string } = {}) {
    await load(id);
    const { species } = varietyOf(id);
    const m = petModel(id);
    for (const [slot, id] of Object.entries(o.worn ?? {})) wear(m, slot as 'cabeza', id);
    const a = animatePet(m, 0.6);
    for (let i = 0; i < 60; i++) a.update({ ...pose, species, id: 'x', pose: o.pose ?? 'pie', mood: o.mood ?? 'activo' } as never, 1 / 30, i / 30, 0.5);
    return still(m.root, o.size ?? 360, o.view ?? [0.35, 0.22, 1], o.bg === undefined ? '#e9e6f2' : o.bg, o.zoom ?? 0.86);
  },
  /** Imagen del catálogo: cuerpo entero o cara. */
  portrait: (id: VarietyId, face: boolean) => petPortrait({ species: varietyOf(id).species, variety: id, worn: {} }, 'activo', { face, size: face ? 160 : 720 }),
  /** Miniatura de un producto con fondo transparente. */
  item(id: string, size = 256) {
    const it = ITEMS.find((i) => i.id === id)!;
    if (it.kind === 'mueble') return still(furniture(id, it.w, it.d), size, it.flat ? [0.2, 1.1, 1] : [0.55, 0.5, 1], null, 1.05);
    if (it.kind === 'accesorio') {
      const m = petModel('gato-naranja');
      wear(m, it.slot, id);
      const host = it.slot === 'cuello' ? m.hips : m.head;
      const o = host.children.at(-1)!;
      o.position.set(0, 0, 0);
      if (it.slot === 'cuello') o.rotation.set(0, 0, 0);
      const g = new THREE.Group();
      g.add(o);
      return still(g, size, it.slot === 'gafas' ? [0.35, 0.15, 1] : it.slot === 'cuello' ? [0.3, 0.34, 1] : [0.4, 0.4, 1], null, 1.05);
    }
    if (it.kind === 'comida') {
      return still(foodModel(it, true).root, size, it.tier === 'golosina' ? [0.3, 0.5, 1] : [0.3, 0.85, 1], null, 1.05);
    }
    return it.kind === 'superficie' ? surface(it.surface, id, size) : bundle(it.includes, size);
  },
  /** Habitación completa. */
  world(o: { pets?: ViewPet[]; room?: Partial<Room>; mode?: ViewMode; focus?: number; daylight?: number; w?: number; h?: number; seconds?: number; covered?: number; act?: (s: PetSim, w: WorldScene) => void } = {}) {
    const w = o.w ?? 393;
    const h = o.h ?? 852;
    gl.setPixelRatio(1);
    gl.setSize(w, h);
    gl.setClearColor('#e9e6f2', 1);
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(55, w / h, 0.08, 40);
    let seed = 7;
    const sim = new PetSim(() => (seed = (seed * 16807) % 2147483647) / 2147483647);
    const pets = o.pets ?? (['gato-naranja', 'perro-golden', 'conejo-enano'] as const).map((variety) => ({ id: variety, species: varietyOf(variety).species, variety, worn: {} }));
    const room: Room = { style: { ...DEFAULT_ROOM.style, ...o.room?.style }, items: o.room?.items ?? DEFAULT_ROOM.items };
    sim.setRoom(room.items);
    sim.setPets(pets.map((p) => ({ id: p.id, species: p.species, mood: 'activo', treated: false })));
    const world = new WorldScene(gl, scene, cam, sim);
    world.setPets(pets);
    world.setRoom(room);
    world.setDaylight(o.daylight ?? 1);
    world.mode = o.mode ?? 'seguir';
    world.focusId = pets[o.focus ?? 0]?.id ?? null;
    world.rig.covered = o.covered ?? 0;
    o.act?.(sim, world);
    for (let t = 0; t < (o.seconds ?? 2); t += 1 / 30) world.update(1 / 30);
    gl.render(scene, cam);
    const out = canvas.toDataURL('image/jpeg', 0.9);
    const calls = gl.info.render;
    const info = { calls: calls.calls, triangles: calls.triangles, acts: sim.pets.map((p) => `${p.id}:${p.activity}/${p.phase}/${p.pose}`) };
    world.dispose();
    return { out, info };
  },
};
Object.assign(window, { studio });
document.title = 'listo';
