// Mascotas esculpidas: una malla continua con esqueleto (la genera `tools/arte/mascota.ts`) y textura
// de terciopelo. Por fuera son un `PetModel` como los demás: el animador mueve unas partes vacías
// (cadera, cabeza, orejas y cola) y `drive` lleva ese movimiento al esqueleto y apoya las patas.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { Look, SpeciesId } from '../../../core/game/catalog/species';
import type { PoseTable } from '../petAnimator';
import type { PetModel } from '../petModels';
import { coatMaterial, coatUniforms, layered, setCoat } from './coat';
import conejo from './conejo.glb?url';
import dragon from './dragon.glb?url';
import type { EyeAt, MouthAt } from './face';
import gato from './gato.glb?url';
import oso from './oso.glb?url';
import perro from './perro.glb?url';
import zorro from './zorro.glb?url';

type V3 = [number, number, number];
export type SculptedId = SpeciesId;
type Def = { url: string; nose: { color: string; size: V3 } | null; mouth: MouthAt; whiskers: V3 | null; gait: 'paso' | 'salto'; /** Medidas de los accesorios que cambian en esta especie. */ fit?: Partial<PetModel['fit']> };
const DEFS: Record<SculptedId, Def> = {
  gato: { url: gato, nose: { color: '#c9777a', size: [0.92, 0.78, 0.8] }, mouth: { y: 0.4925, top: 0.501, z: 0.29, w: 0.0165 }, whiskers: [0.03, 0.4165, 0.291], gait: 'paso' },
  perro: { url: perro, nose: { color: '#35232a', size: [1.6, 1.5, 1.3] }, mouth: { y: 0.4865, top: 0.5, z: 0.305, w: 0.021 }, whiskers: null, gait: 'paso' },
  conejo: { url: conejo, nose: { color: '#cf8a86', size: [0.8, 0.72, 0.75] }, mouth: { y: 0.4915, top: 0.501, z: 0.295, w: 0.0125 }, whiskers: [0.027, 0.416, 0.297], gait: 'salto' },
  // Los exóticos conservan el identificador de los primeros modelos: así cada mascota adoptada sigue siendo la misma
  boro: { url: oso, nose: { color: '#35232a', size: [1.55, 1.3, 1.15] }, mouth: { y: 0.4885, top: 0.501, z: 0.3, w: 0.0175 }, whiskers: null, gait: 'paso', fit: { neckR: 0.168 } },
  zuri: { url: zorro, nose: { color: '#35232a', size: [1.15, 1.1, 1.05] }, mouth: { y: 0.4825, top: 0.493, z: 0.3, w: 0.0165 }, whiskers: null, gait: 'paso' },
  tiko: { url: dragon, nose: null, mouth: { y: 0.4825, top: 0.4825, z: 0.3, w: 0.026 }, whiskers: null, gait: 'paso' },
};

/** Tamaño en la habitación respecto al modelo, y capas de textura de cerca y de lejos. */
const K = 1.6;
const LAYERS = { near: 10, far: 5 };

// --- Carga --------------------------------------------------------------------------------
const ready = new Map<SculptedId, THREE.Object3D>();
const pending = new Map<SculptedId, Promise<void>>();
const failed = new Set<SculptedId>();
export const isLoaded = (id: SpeciesId) => ready.has(id) || failed.has(id);
/** Al salir de Mi mundo: la próxima vez se vuelve a intentar lo que no se pudo descargar. */
export const forgetFailures = () => failed.clear();
/** Descarga una especie una sola vez. Nunca falla: si no se puede, se dibuja un modelo sencillo. */
export function load(id: SculptedId): Promise<void> {
  let p = pending.get(id);
  if (!p) {
    p = new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync(DEFS[id].url)
      .then((g) => void ready.set(id, g.scene))
      .catch(() => {
        failed.add(id);
        pending.delete(id);
      });
    pending.set(id, p);
  }
  return p;
}

// --- Piezas -------------------------------------------------------------------------------
function noseGeometry(): THREE.BufferGeometry {
  // Triángulo blando: ancho arriba, con una punta corta abajo
  const g = new THREE.SphereGeometry(1, 24, 16);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setXYZ(i, p.getX(i) * 0.0125 * (0.72 + 0.34 * y - 0.12 * y * y), y * 0.0092 - 0.001, p.getZ(i) * 0.0092);
  }
  g.computeVertexNormals();
  return g;
}
/** Bigotes finos que se afilan hacia la punta. */
function whiskers([x, y, z]: V3): THREE.Group {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.6 });
  for (const s of [-1, 1])
    for (const k of [0, 1, 2]) {
      const lift = 0.02 - k * 0.018;
      const from = new THREE.Vector3(s * x, y + 0.003 - k * 0.005, z);
      const c = new THREE.QuadraticBezierCurve3(from, from.clone().add(new THREE.Vector3(s * 0.06, lift + 0.008, 0.008)), from.clone().add(new THREE.Vector3(s * 0.118, lift * 1.3 - 0.012, -0.018)));
      const t = new THREE.TubeGeometry(c, 10, 0.0011, 5);
      const p = t.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        const u = Math.floor(i / 6) / 10;
        const o = c.getPointAt(u);
        v.fromBufferAttribute(p, i).sub(o).multiplyScalar(1 - 0.8 * u).add(o);
        p.setXYZ(i, v.x, v.y, v.z);
      }
      g.add(new THREE.Mesh(t, m));
    }
  return g;
}

// --- Posturas ------------------------------------------------------------------------------
// Alturas en unidades de la habitación. Las patas no se giran a mano: buscan su apoyo en el suelo.
const sit = { y: -0.135, pitch: -0.72, front: 0, back: 0, headDrop: 0.02 };
const POSES: PoseTable = {
  sentado: sit,
  respirar: sit,
  'mirar-arriba': { ...sit, head: -0.36 },
  tumbado: { y: -0.255, pitch: -0.07, front: 0, back: 0, headDrop: 0.03 },
  dormido: { y: -0.258, pitch: -0.03, front: 0, back: 0, headDrop: 0.15, head: 0.16, roll: 0.05 },
  comer: { y: -0.09, pitch: 0.34, front: 0, back: 0, head: 0.5, headDrop: 0.1 },
  jugar: { y: -0.1, pitch: 0.42, front: 0, back: 0, head: -0.2 },
};
/** Dónde apoya cada par de patas (fondo, en unidades del modelo) y cuánto se abren. */
const FEET: Partial<Record<string, { front: number; back: number }>> = {
  sentado: { front: 0.045, back: 0.0 },
  tumbado: { front: 0.2, back: -0.035 },
  dormido: { front: 0.2, back: -0.03 },
  jugar: { front: 0.17, back: -0.128 },
  comer: { front: 0.12, back: -0.12 },
};
FEET.respirar = FEET['mirar-arriba'] = FEET.sentado;
const STAND = { front: 0.078, back: -0.128 };

type Leg = { upper: THREE.Object3D; lower: THREE.Object3D; foot: THREE.Object3D; hip: THREE.Vector3; a: number; b: number; ua: number; la: number; bend: 1 | -1; ankle: number };
/** Ángulo de un vector del plano de la pata: hacia abajo es π; hacia delante, menos. */
const angle = (y: number, z: number) => { const a = Math.atan2(z, y); return a < 0 ? a + Math.PI * 2 : a; };

/** Mascota lista para la escena, o null si su archivo no está cargado. */
export function sculpted(id: SculptedId, look: Look): PetModel | null {
  const source = ready.get(id);
  if (!source) return null;
  const def = DEFS[id];
  const root = new THREE.Group();
  const hips = new THREE.Group();
  const part = (at: V3, parent: THREE.Object3D) => { const g = new THREE.Group(); g.position.set(...at); parent.add(g); return g; };
  root.add(hips);
  const rig = clone(source);
  rig.updateMatrixWorld(true);
  const bone = (n: string) => rig.getObjectByName(n)!;
  const at = (n: string) => bone(n).getWorldPosition(new THREE.Vector3()); // en reposo, sin escala
  const hipY = 0.262;
  const headAt = at('cabeza');
  const neckAt = at('cuello');
  const shape = { hipY: hipY * K, basePitch: 0, headY: (headAt.y - hipY) * K, headZ: headAt.z * K, biped: false };
  const head = part([0, shape.headY, shape.headZ], hips);

  // Malla por capas y otra lisa que solo da sombra
  const skin = rig.getObjectByName('cuerpo') as THREE.SkinnedMesh;
  const eyes = bone('cabeza').userData.eyes as EyeAt[];
  const eye = eyes[1];
  const u = coatUniforms(eyes, def.mouth);
  setCoat(u, look);
  const plain = skin.geometry;
  const coat = layered(plain);
  skin.geometry = coat;
  skin.material = coatMaterial(u);
  skin.frustumCulled = false;
  skin.receiveShadow = true;
  const shade = new THREE.SkinnedMesh(plain, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  shade.bind(skin.skeleton, skin.bindMatrix);
  shade.castShadow = true;
  shade.frustumCulled = false;
  skin.parent!.add(shade);
  const setDetail = (near: boolean) => { coat.instanceCount = u.uLayers.value = near ? LAYERS.near : LAYERS.far; };
  setDetail(true);

  const nose = (color: string, size: V3, x = 0) => {
    const n = new THREE.Mesh(noseGeometry(), new THREE.MeshStandardMaterial({ color, roughness: 0.38 }));
    n.scale.set(...size);
    n.position.set(x, 0, -Math.abs(x) * 0.12); // sigue la curva del hocico
    n.rotation.x = -0.12;
    bone('nariz').add(n);
  };
  if (def.nose) nose(def.nose.color, def.nose.size);
  else for (const s of [-1, 1]) nose('#3a2a30', [0.52, 0.5, 0.6], s * 0.0235);
  if (def.whiskers) {
    const w = whiskers(def.whiskers);
    w.position.copy(headAt).negate();
    bone('cabeza').add(w);
  }
  // Patas: dos tramos que se doblan solos para que el pie llegue a su apoyo
  const legs: Leg[] = [['brazo', 'antebrazo', 'mano', 1], ['muslo', 'pierna', 'cana', -1]].flatMap(([a, b, c, bend]) =>
    ['I', 'D'].map((s): Leg => {
      const [p, q, r] = [at(`${a}${s}`), at(`${b}${s}`), at(`${c}${s}`)];
      return { upper: bone(`${a}${s}`), lower: bone(`${b}${s}`), foot: bone(`${c}${s}`), hip: p, a: Math.hypot(q.y - p.y, q.z - p.z), b: Math.hypot(r.y - q.y, r.z - q.z), ua: angle(q.y - p.y, q.z - p.z), la: angle(r.y - q.y, r.z - q.z), bend: bend as 1 | -1, ankle: r.y };
    }),
  );
  // A partir de aquí el esqueleto ya va a escala: las medidas de arriba son las del modelo
  rig.scale.setScalar(K);
  rig.position.y = -shape.hipY;
  hips.add(rig);

  const feet = { ...STAND };
  const ears = [bone('orejaI'), bone('orejaD')];
  const wings = [rig.getObjectByName('alaI'), rig.getObjectByName('alaD')];
  const tails = [bone('cola1'), bone('cola2'), bone('cola3')];
  const proxy = { ears: [new THREE.Group(), new THREE.Group()], tail: new THREE.Group(), legs: [0, 1, 2, 3].map(() => new THREE.Group()), open: new THREE.Group(), closed: [new THREE.Group()] };
  const neckTurn = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const one = new THREE.Quaternion();
  let shut = 0;
  let flap = 0;

  return {
    root,
    hips,
    head,
    legs: proxy.legs,
    ears: proxy.ears,
    tail: proxy.tail,
    eyesOpen: proxy.open,
    eyesClosed: proxy.closed,
    material: { setLook: (l) => setCoat(u, l) },
    poses: POSES,
    shape,
    fit: { headR: 0.185, headTop: 0.225, headZ: 0.045, lens: 0.7, chest: 0.026, eyeX: eye.at[0] * K, eyeY: (eye.at[1] - headAt.y) * K + 0.008, eyeZ: (eye.at[2] - headAt.z) * K - 0.012, neckR: 0.148, neckAt: [0, (0.33 - hipY) * K, 0.107 * K], neckTilt: 0.5, ...def.fit },
    setDetail,
    drive(m) {
      u.uTime.value = m.time;
      // Cabeza: el cuello acompaña una parte del giro y la cabeza hace el resto
      neckTurn.slerpQuaternions(one, head.quaternion, 0.32);
      bone('cuello').quaternion.copy(neckTurn);
      neckTurn.invert();
      v.copy(head.position).divideScalar(K);
      v.y += hipY;
      bone('cabeza').position.copy(v.sub(neckAt).applyQuaternion(neckTurn));
      bone('cabeza').quaternion.copy(neckTurn).multiply(head.quaternion);

      const k = 1 - Math.exp(-m.dt * 8);
      const want = FEET[m.pose] ?? STAND;
      feet.front += (want.front - feet.front) * k;
      feet.back += (want.back - feet.back) * k;
      // El paso mide justo lo que avanza el cuerpo, para que los pies no patinen
      const hop = def.gait === 'salto';
      const reach = Math.min(hop ? 0.07 : 0.062, (m.speed * Math.PI) / (2 * (5 + m.speed * 6.5)) / K) * m.walk;
      const sin = Math.sin(m.pitch), cos = Math.cos(m.pitch);
      const top = hips.position.y / K;
      legs.forEach((l, i) => {
        const front = i < 2;
        const phase = m.stride + (hop ? (front ? 0 : 2.4) + (i % 2) * 0.35 : i === 0 || i === 3 ? 0 : Math.PI);
        const lift = Math.max(0, Math.cos(phase)) * (hop ? 0.05 : 0.034) * m.walk + Math.max(0, m.hop - 0.012) * 0.55 + (front ? Math.max(0, i ? -m.paw : m.paw) * 0.06 : 0);
        // Apoyo en la habitación, visto desde la cadera inclinada
        const y = l.ankle + lift - top, z = (front ? feet.front : feet.back) + Math.sin(phase) * reach;
        const ty = y * cos + z * sin - (l.hip.y - hipY), tz = -y * sin + z * cos - l.hip.z;
        const d = Math.max(Math.abs(l.a - l.b) + 0.004, Math.min(l.a + l.b - 0.0005, Math.hypot(ty, tz)));
        const open = Math.acos(Math.max(-1, Math.min(1, (l.a ** 2 + d ** 2 - l.b ** 2) / (2 * l.a * d))));
        const dir = angle(ty, tz);
        const up = dir + l.bend * open;
        const low = angle(Math.cos(dir) * d - Math.cos(up) * l.a, Math.sin(dir) * d - Math.sin(up) * l.a);
        l.upper.rotation.x = up - l.ua;
        l.lower.rotation.x = low - l.la - l.upper.rotation.x;
        l.foot.rotation.x = -m.pitch - l.upper.rotation.x - l.lower.rotation.x + lift * 9;
      });

      ears.forEach((e, i) => e.rotation.set(proxy.ears[i].rotation.x + m.low * -0.25, 0, -proxy.ears[i].rotation.z));
      // Alas: respiran en reposo y aletean al saltar o al estar contenta
      const beat = Math.sin(m.time * (m.joy || m.hop > 0.01 ? 13 : 1.6)) * (m.joy || m.hop > 0.01 ? 0.3 : 0.05) - (m.pose === 'dormido' ? 0.45 : 0);
      flap += (beat - flap) * (1 - Math.exp(-m.dt * 18));
      wings.forEach((w, i) => w?.rotation.set(0, 0, (i ? 1 : -1) * flap));
      const wag = proxy.tail.rotation.y;
      const lift = -m.pitch * (m.pitch < 0 ? 1.15 : 0.6) - m.low * 0.35 - (m.pose === 'dormido' || m.pose === 'tumbado' ? 0.5 : 0);
      tails[0].rotation.set(tails[0].rotation.x + (lift - tails[0].rotation.x) * k, wag, 0);
      tails[1].rotation.set(0, wag * 0.6, 0);
      tails[2].rotation.set(0, wag * 0.6, 0);

      shut += ((m.shut ? 1 : 0) - shut) * (1 - Math.exp(-m.dt * 32));
      u.uShut.value = shut < 0.02 ? 0 : shut;
      u.uJoy.value = m.joy ? 1 : 0;
      u.uGaze.value.set(head.rotation.y * 0.35, -head.rotation.x * 0.12);
    },
    dispose() {
      // La malla es común a todas las mascotas de la especie; lo demás es de esta
      coat.dispose();
      root.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        if (mesh.geometry !== plain) mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
      });
      skin.skeleton.dispose();
    },
  };
}
