// Mascotas esculpidas: una malla continua con esqueleto (la genera `tools/arte/esculpir.ts`), con pelo por capas.
// Por fuera son un `PetModel` como los demás: el animador mueve unas partes vacías (cadera, cabeza, orejas
// y cola) y `drive` lleva ese movimiento al esqueleto y apoya las patas.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { VarietyId } from '../../../core/game/catalog/species';
import type { PoseTable } from '../petAnimator';
import type { PetModel } from '../petModels';
import { coatMaterial, coatUniforms, layered, type Coat } from './coat';

type V3 = [number, number, number];
/** Un archivo por variedad, con el mismo nombre que en el catálogo. */
const FILES = import.meta.glob<string>('./*.glb', { query: '?url', import: 'default', eager: true });
const urlOf = (id: VarietyId) => FILES[`./${id}.glb`];
export const sculptedIds = Object.keys(FILES).map((f) => f.slice(2, -4));
/** Los conejos avanzan a saltos; los demás, al paso. */
const hops = (id: VarietyId) => id.startsWith('conejo');

/** Tamaño en la habitación respecto al modelo. */
const SCALE = 1.6;
/** Altura de la cadera con unas patas de largo normal: las posturas se describen para ella. */
const HIP = 0.235;
/** Capas de pelo de cerca, de lejos y cuando el móvil va justo. */
const LAYERS = { near: 12, far: 7 };

// --- Carga --------------------------------------------------------------------------------
const ready = new Map<VarietyId, THREE.Object3D>();
const pending = new Map<VarietyId, Promise<void>>();
const failed = new Set<VarietyId>();
export const isLoaded = (id: VarietyId) => ready.has(id) || failed.has(id);
/** Al salir de Mi mundo: la próxima vez se vuelve a intentar lo que no se pudo descargar. */
export const forgetFailures = () => failed.clear();
/** Descarga una variedad una sola vez. Nunca falla: si no se puede, se dibuja un modelo sencillo. */
export function load(id: VarietyId): Promise<void> {
  let p = pending.get(id);
  if (!p) {
    p = new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync(urlOf(id))
      .then((g) => void ready.set(id, g.scene))
      .catch(() => {
        failed.add(id);
        pending.delete(id);
      });
    pending.set(id, p);
  }
  return p;
}

// --- Cara ----------------------------------------------------------------------------------
type Point = { at: V3; n: V3 };
type Data = {
  coat: Coat & { ink: string };
  size: number;
  eyes: (Point & { r: number })[];
  /** Reborde claro del ojo, en las de pelo oscuro. */
  rim: string | null;
  nose: (Point & { r: V3; color: string }) | null;
  dots: (Point & { r: number })[];
  lines: { r: number; pts: V3[] }[];
  fit: { top: number; temple: number; neck: number; neckAt: V3 };
};

/** Ojos, nariz y boca: piezas sencillas pegadas a la cabeza. */
function faceOf(x: Data) {
  const root = new THREE.Group();
  const ball = new THREE.SphereGeometry(1, 32, 24);
  const put = (p: Point, r: V3, m: THREE.Material, out: number, flat = false) => {
    const o = new THREE.Mesh(ball, m);
    const n = new THREE.Vector3(...p.n);
    o.position.set(...p.at).addScaledVector(n, out);
    if (flat) n.set(n.x * 0.75, n.y * 0.4, n.z); // los ojos miran más al frente que la superficie
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n.normalize());
    o.scale.set(...r);
    root.add(o);
    return o;
  };
  const dark = new THREE.MeshStandardMaterial({ color: '#2b1a17', roughness: 0.2 });
  const shine = new THREE.MeshBasicMaterial({ color: '#fffaf2' });
  const ink = new THREE.MeshStandardMaterial({ color: x.coat.ink, roughness: 0.7 });
  const rim = x.rim ? new THREE.MeshStandardMaterial({ color: x.rim, roughness: 0.8 }) : null;
  const r = x.eyes[0].r;
  // Ojos pequeños, ovalados y oscuros, con un solo brillo
  const open = x.eyes.map((e) => {
    const o = put(e, [r * 0.74, r, 0.011], dark, -0.002, true);
    const s = new THREE.Mesh(ball, shine);
    s.position.set(-0.32, 0.42, 0.82);
    s.scale.set(0.24, 0.19, 0.12);
    o.add(s);
    if (rim) {
      const edge = new THREE.Mesh(ball, rim);
      edge.scale.set(1.24, 1.18, 0.55);
      o.add(edge);
    }
    return o;
  });
  // Ojo cerrado: un arco, hacia arriba de alegría y hacia abajo al dormir
  const arc = new THREE.TorusGeometry(r * 0.78, r * 0.15, 8, 24, Math.PI).translate(0, -r * 0.25, 0);
  const closed = rim ?? ink;
  const shut = open.map((e) => {
    const o = new THREE.Mesh(arc, closed);
    o.position.copy(e.position).add(new THREE.Vector3(0, 0, 0.0055).applyQuaternion(e.quaternion));
    o.quaternion.copy(e.quaternion);
    o.visible = false;
    root.add(o);
    return o;
  });
  if (x.nose) put(x.nose, x.nose.r, new THREE.MeshStandardMaterial({ color: x.nose.color, roughness: 0.5 }), x.nose.r[2] * 0.25);
  for (const d of x.dots) put(d, [d.r, d.r * 0.85, 0.003], ink, 0);
  const tubes: THREE.BufferGeometry[] = [];
  for (const l of x.lines) {
    const pts = l.pts.map((p) => new THREE.Vector3(...p));
    tubes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, l.r, 7), ...[pts[0], pts.at(-1)!].map((p) => new THREE.SphereGeometry(l.r, 10, 8).translate(p.x, p.y, p.z)));
  }
  root.add(new THREE.Mesh(mergeGeometries(tubes)!, ink));
  tubes.forEach((t) => t.dispose());
  const turn = shut.map((e) => e.quaternion.clone());
  const down = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI);
  return {
    root,
    /** `k`: de 0 (abiertos) a 1 (cerrados). */
    close(k: number, joy: boolean) {
      open.forEach((e) => { e.visible = k < 0.6; e.scale.y = r * (1 - k * 0.9); });
      shut.forEach((e, i) => { e.visible = k >= 0.6; e.quaternion.copy(turn[i]); if (!joy) e.quaternion.multiply(down); });
    },
  };
}

// --- Posturas ------------------------------------------------------------------------------
// Alturas en unidades de la habitación. Las patas no se giran a mano: buscan su apoyo en el suelo.
const sit = { y: -0.05, pitch: -0.5, front: 0, back: 0, headDrop: 0.02 };
const POSES: PoseTable = {
  sentado: sit,
  respirar: sit,
  'mirar-arriba': { ...sit, head: -0.3 },
  tumbado: { y: -0.155, pitch: -0.03, front: 0, back: 0, headDrop: 0.02 },
  dormido: { y: -0.16, pitch: 0, front: 0, back: 0, headDrop: 0.12, head: 0.12, roll: 0.03 },
  comer: { y: -0.05, pitch: 0.24, front: 0, back: 0, head: 0.42, headDrop: 0.05 },
  jugar: { y: -0.07, pitch: 0.3, front: 0, back: 0, head: -0.2 },
};
/** Dónde apoya cada par de patas (fondo, en unidades del modelo). */
const STAND = { front: 0.06, back: -0.15 };
const FEET: Partial<Record<string, { front: number; back: number }>> = {
  sentado: { front: 0.07, back: -0.06 },
  tumbado: { front: 0.16, back: -0.06 },
  dormido: { front: 0.165, back: -0.05 },
  jugar: { front: 0.15, back: -0.148 },
  comer: { front: 0.1, back: -0.148 },
};
FEET.respirar = FEET['mirar-arriba'] = FEET.sentado;

type Leg = { upper: THREE.Object3D; lower: THREE.Object3D; foot: THREE.Object3D; rest: THREE.Vector3; hip: THREE.Vector3; a: number; b: number; ua: number; la: number; bend: 1 | -1; ankle: number };
/** Ángulo de un vector del plano de la pata: hacia abajo es π; hacia delante, menos. */
const angle = (y: number, z: number) => { const a = Math.atan2(z, y); return a < 0 ? a + Math.PI * 2 : a; };

/** Mascota lista para la escena, o null si su archivo no está cargado. */
export function sculpted(id: VarietyId): PetModel | null {
  const source = ready.get(id);
  if (!source) return null;
  const root = new THREE.Group();
  const hips = new THREE.Group();
  root.add(hips);
  const rig = clone(source);
  rig.updateMatrixWorld(true);
  const bone = (n: string) => rig.getObjectByName(n)!;
  const at = (n: string) => bone(n).getWorldPosition(new THREE.Vector3()); // en reposo, sin escala
  const data = bone('cabeza').userData as Data;
  const K = SCALE * data.size;
  const headAt = at('cabeza');
  const hip = at('cadera').y;
  // Con patas más cortas, el cuerpo baja menos al sentarse o tumbarse
  const tall = hip / HIP;
  const headBase = headAt.clone().sub(bone('cabeza').position); // de dónde cuelga la cabeza
  const shape = { hipY: hip * K, basePitch: 0, headY: (headAt.y - hip) * K, headZ: headAt.z * K, biped: false };
  const head = new THREE.Group();
  head.position.set(0, shape.headY, shape.headZ);
  hips.add(head);

  const skin = rig.getObjectByName('cuerpo') as THREE.SkinnedMesh;
  const u = coatUniforms(data.coat);
  // Malla por capas para el pelo y otra lisa, invisible, que solo da sombra
  const shared = skin.geometry;
  const coat = layered(shared);
  const plain = new THREE.SkinnedMesh(shared, new THREE.MeshStandardMaterial({ colorWrite: false, depthWrite: false }));
  plain.bind(skin.skeleton, skin.bindMatrix);
  plain.castShadow = true;
  plain.frustumCulled = false;
  skin.parent!.add(plain);
  skin.geometry = coat;
  skin.material = coatMaterial(u);
  skin.frustumCulled = false;
  skin.castShadow = false;
  skin.receiveShadow = true;
  const setDetail = (near: boolean, lean = false) => { coat.instanceCount = u.uLayers.value = near && !lean ? LAYERS.near : lean ? 4 : LAYERS.far; };
  setDetail(true);
  const face = faceOf(data);
  bone('cabeza').add(face.root);

  // Patas: dos tramos que se doblan solos para que el pie llegue a su apoyo
  const legs: Leg[] = [['brazo', 'antebrazo', 'mano', 1], ['muslo', 'pierna', 'cana', -1]].flatMap(([a, b, c, bend]) =>
    ['I', 'D'].map((s): Leg => {
      const [p, q, r] = [at(`${a}${s}`), at(`${b}${s}`), at(`${c}${s}`)];
      const foot = bone(`${c}${s}`);
      return { upper: bone(`${a}${s}`), lower: bone(`${b}${s}`), foot, rest: foot.position.clone(), hip: p, a: Math.hypot(q.y - p.y, q.z - p.z), b: Math.hypot(r.y - q.y, r.z - q.z), ua: angle(q.y - p.y, q.z - p.z), la: angle(r.y - q.y, r.z - q.z), bend: bend as 1 | -1, ankle: r.y };
    }),
  );
  const at0 = { front: at('manoD').z, back: at('canaD').z };
  // A partir de aquí el esqueleto ya va a escala: las medidas de arriba son las del modelo
  rig.scale.setScalar(K);
  rig.position.y = -shape.hipY;
  hips.add(rig);

  // Dónde apoya esta variedad: su cuerpo puede ser más largo de lo normal
  const own = { front: at0.front - STAND.front, back: at0.back - STAND.back };
  const feet = { front: STAND.front, back: STAND.back };
  const ears = [bone('orejaI'), bone('orejaD')];
  const tails = [bone('cola1'), bone('cola2'), bone('cola3')];
  const proxy = { ears: [new THREE.Group(), new THREE.Group()], tail: new THREE.Group(), legs: [0, 1, 2, 3].map(() => new THREE.Group()), open: new THREE.Group(), closed: [new THREE.Group()] };
  const eye = data.eyes[1].at;
  const fit = data.fit;
  let shut = 0;

  return {
    root,
    hips,
    head,
    legs: proxy.legs,
    ears: proxy.ears,
    tail: proxy.tail,
    eyesOpen: proxy.open,
    eyesClosed: proxy.closed,
    poses: Object.fromEntries(Object.entries(POSES).map(([k, t]) => [k, { ...t, y: (t.y ?? 0) * tall }])),
    shape,
    // Medidas para gorros, gafas y collares, tomadas del propio modelo
    fit: { headR: fit.temple * K * 0.98, headTop: fit.top * K, headZ: 0.01, lens: (data.eyes[0].r / 0.0245) * 0.8 * data.size, strap: fit.temple * K * 1.02, eyeX: eye[0] * K, eyeY: eye[1] * K, eyeZ: eye[2] * K + 0.003, neckR: fit.neck * K, neckAt: fit.neckAt.map((v) => v * K) as V3, neckTilt: 0.12 },
    setDetail,
    drive(m) {
      u.uTime.value = m.time;
      bone('cabeza').position.copy(head.position).divideScalar(K).sub(headBase);
      bone('cabeza').position.y += hip;
      bone('cabeza').quaternion.copy(head.quaternion);

      const k = 1 - Math.exp(-m.dt * 8);
      const want = FEET[m.pose] ?? STAND;
      feet.front += (want.front - feet.front) * k;
      feet.back += (want.back - feet.back) * k;
      // El paso mide justo lo que avanza el cuerpo, para que los pies no patinen
      const hop = hops(id);
      const reach = Math.min(hop ? 0.06 : 0.055, (m.speed * Math.PI) / (2 * (5 + m.speed * 6.5)) / K) * m.walk;
      const sin = Math.sin(m.pitch), cos = Math.cos(m.pitch);
      const top = hips.position.y / K;
      legs.forEach((l, i) => {
        const front = i < 2;
        const phase = m.stride + (hop ? (front ? 0 : 2.4) + (i % 2) * 0.35 : i === 0 || i === 3 ? 0 : Math.PI);
        const lift = Math.max(0, Math.cos(phase)) * (hop ? 0.045 : 0.03) * m.walk + Math.max(0, m.hop - 0.012) * 0.55 + (front ? Math.max(0, i ? -m.paw : m.paw) * 0.06 : 0);
        // Apoyo en la habitación, visto desde la cadera inclinada
        const y = l.ankle + lift - top, z = (front ? feet.front + own.front : feet.back + own.back) + Math.sin(phase) * reach;
        const ty = y * cos + z * sin - (l.hip.y - hip), tz = -y * sin + z * cos - l.hip.z;
        const far = Math.hypot(ty, tz), long = l.a + l.b - 0.0005;
        const d = Math.max(Math.abs(l.a - l.b) + 0.004, Math.min(long, far));
        const open = Math.acos(Math.max(-1, Math.min(1, (l.a ** 2 + d ** 2 - l.b ** 2) / (2 * l.a * d))));
        const dir = angle(ty, tz);
        const up = dir + l.bend * open;
        const low = angle(Math.cos(dir) * d - Math.cos(up) * l.a, Math.sin(dir) * d - Math.sin(up) * l.a);
        l.upper.rotation.x = up - l.ua;
        l.lower.rotation.x = low - l.la - l.upper.rotation.x;
        // Las patas son cortas: cuando el suelo queda un poco lejos, se estiran en lugar de quedar en el aire
        l.foot.position.copy(l.rest).multiplyScalar(1 + Math.max(0, Math.min(0.05, far - long)) / l.b);
        l.foot.rotation.x = -m.pitch - l.upper.rotation.x - l.lower.rotation.x + lift * 7;
      });

      ears.forEach((e, i) => e.rotation.set(proxy.ears[i].rotation.x + m.low * -0.25, 0, -proxy.ears[i].rotation.z));
      const wag = proxy.tail.rotation.y;
      const lift = -m.pitch * (m.pitch < 0 ? 1.15 : 0.6) - m.low * 0.3 - (m.pose === 'dormido' || m.pose === 'tumbado' ? 0.25 : 0);
      tails[0].rotation.set(tails[0].rotation.x + (lift - tails[0].rotation.x) * k, wag, 0);
      tails[1].rotation.set(0, wag * 0.6, 0);
      tails[2].rotation.set(0, wag * 0.6, 0);

      shut += ((m.shut ? 1 : 0) - shut) * (1 - Math.exp(-m.dt * 32));
      face.close(shut < 0.02 ? 0 : shut, m.joy);
    },
    dispose() {
      // La malla es común a todas las mascotas de la variedad; lo demás es de esta
      root.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        if (mesh.geometry !== shared && mesh.geometry !== coat) mesh.geometry.dispose();
        (mesh.material as THREE.Material).dispose();
      });
      coat.dispose();
      skin.skeleton.dispose();
    },
  };
}
