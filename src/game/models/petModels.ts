// MODELOS DE LAS MASCOTAS. Cada variedad devuelve el mismo esqueleto, `PetModel`; el movimiento
// (petAnimator.ts) y los accesorios solo conocen ese esqueleto. Todas son esculpidas
// (`pets/sculpted.ts`); el modelo sencillo de aquí las sustituye si su archivo no se puede cargar.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { varietyOf, type SpeciesId, type VarietyId } from '../../core/game/catalog/species';
import { ball, capsule, placed, ring, type Part } from './build';
import type { Motion, PoseTable } from './petAnimator';
import { sculpted } from './pets/sculpted';

export type PetModel = {
  root: THREE.Group;
  /** Cuerpo entero: sube, baja y se inclina. */
  hips: THREE.Group;
  head: THREE.Group;
  /** Patas: delante izq., delante der., detrás izq., detrás der. */
  legs: THREE.Group[];
  ears: THREE.Group[];
  tail: THREE.Group;
  eyesOpen: THREE.Object3D;
  /** Ojos cerrados: arco hacia abajo al dormir; hacia arriba (girado) al estar contenta. */
  eyesClosed: THREE.Object3D[];
  /** Posturas propias; lo que no se indique es lo común. */
  poses?: PoseTable;
  /** Modelos con esqueleto propio: después de mover las partes de arriba, coloca el suyo. */
  drive?(m: Motion): void;
  /** Más o menos detalle según lo cerca que se ve. */
  setDetail?(near: boolean, lean?: boolean): void;
  shape: { hipY: number; basePitch: number; headY: number; headZ: number; biped: boolean };
  /** Medidas para colocar accesorios (respecto a la cabeza o al cuerpo). */
  fit: { headR: number; headTop: number; eyeX: number; eyeY: number; eyeZ: number; neckR: number; neckAt: [number, number, number]; neckTilt: number; /** Fondo de los gorros. */ headZ?: number; /** Tamaño de las gafas (1 si no se indica). */ lens?: number; /** Radio de lo que rodea la cabeza, si no es el de los gorros. */ strap?: number; /** Lo que sobresale el pecho: separa lo que cuelga del cuello. */ chest?: number };
  dispose(): void;
};

/** Funde piezas de colores en una sola malla. */
function merged(parts: Part[], material: THREE.Material): THREE.Mesh {
  const list = parts.map((p) => {
    const g = placed(p);
    const n = g.attributes.position.count;
    const c = new THREE.Color(p.color);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat()), 3));
    return g;
  });
  const m = new THREE.Mesh(mergeGeometries(list)!, material);
  list.forEach((g) => g.dispose());
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

const DARK = '#262a44';

type Eyes = { x: number; y: number; z: number; r: number; tall: number; tilt?: number };
function addEyes(head: THREE.Group, e: Eyes): Pick<PetModel, 'eyesOpen' | 'eyesClosed'> {
  const dark = new THREE.MeshStandardMaterial({ color: DARK, roughness: 0.18 });
  const shine = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const open = new THREE.Group();
  const closed: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    // Cada ojo mira un poco hacia fuera, siguiendo la curva de la cabeza.
    const turn = Math.atan2(s * e.x, e.z) * 0.75;
    const eye = new THREE.Mesh(ball(e.r, 20, 16), dark);
    eye.scale.set(1, e.tall, 0.45);
    eye.position.set(s * e.x, e.y, e.z);
    eye.rotation.set(-0.06, turn, s * (e.tilt ?? 0));
    const big = new THREE.Mesh(ball(e.r * 0.3, 10, 8), shine);
    big.position.set(s * e.x + Math.sin(turn) * e.r * 0.35 - e.r * 0.26, e.y + e.r * e.tall * 0.42, e.z + e.r * 0.36);
    const small = new THREE.Mesh(ball(e.r * 0.14, 8, 6), shine);
    small.position.set(s * e.x + Math.sin(turn) * e.r * 0.4 + e.r * 0.28, e.y - e.r * e.tall * 0.35, e.z + e.r * 0.38);
    open.add(eye, big, small);
    const pivot = new THREE.Group();
    pivot.position.set(s * e.x, e.y, e.z + e.r * 0.3);
    pivot.rotation.y = turn;
    const lid = new THREE.Mesh(ring(e.r * 0.82, e.r * 0.17, Math.PI, 16), dark);
    lid.scale.y = 0.62;
    pivot.add(lid);
    closed.push(pivot);
  }
  head.add(open, ...closed);
  return { eyesOpen: open, eyesClosed: closed };
}

function group(parent: THREE.Object3D, at: [number, number, number], ...children: THREE.Object3D[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(...at);
  if (children.length) g.add(...children);
  parent.add(g);
  return g;
}

function base() {
  const root = new THREE.Group();
  const hips = new THREE.Group();
  root.add(hips);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  return {
    root,
    hips,
    material,
    dispose() {
      root.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      });
    },
  };
}
const nose = (y: number, z: number, r: number, color = DARK): Part => ({ geo: ball(r, 14, 10), color, at: [0, y, z], scale: [1.35, 0.85, 0.8] });
const mouth = (y: number, z: number, r: number): Part[] =>
  [-1, 1].map((s) => ({ geo: ring(r, r * 0.17, Math.PI, 14), color: DARK, at: [s * r, y, z] as [number, number, number], rot: [0.15, s * 0.2, Math.PI] as [number, number, number], scale: [1, 0.75, 1] as [number, number, number] }));

/** Animal redondo y sencillo, solo de recambio. */
function plain(color: string): PetModel {
  const b = base();
  const { hips, material } = b;
  hips.add(merged([{ geo: ball(0.35, 40, 28), color, scale: [1.02, 0.9, 1.06] }], material));
  const legs = [
    [-0.18, 0.2],
    [0.18, 0.2],
    [-0.19, -0.19],
    [0.19, -0.19],
  ].map(([x, z]) =>
    group(hips, [x, -0.16, z], merged([{ geo: capsule(0.115, 0.1), color, at: [0, -0.07, 0] }, { geo: ball(0.118, 20, 12), color, at: [0, -0.14, 0.035], scale: [1, 0.62, 1.2] }], material)),
  );
  const tail = group(hips, [0, 0.06, -0.35], merged([{ geo: ball(0.1), color }], material));
  const head = group(hips, [0, 0.33, 0.2]);
  head.add(merged([{ geo: ball(0.345, 44, 32), color, scale: [1.14, 0.92, 0.98] }, { geo: ball(0.13, 24, 16), color, at: [0, -0.1, 0.27], scale: [1.15, 0.72, 0.72] }, nose(-0.055, 0.365, 0.036), ...mouth(-0.105, 0.36, 0.03)], material));
  const ears = [-1, 1].map((s) => {
    const e = group(head, [s * 0.27, 0.22, -0.02], merged([{ geo: ball(0.115, 24, 18), color, scale: [1, 1, 0.62] }, { geo: ball(0.066, 18, 12), color: '#f0a99b', at: [0, 0.005, 0.055], scale: [1, 1, 0.45] }], material));
    return e;
  });
  return {
    root: b.root,
    hips,
    dispose: b.dispose,
    head,
    legs,
    ears,
    tail,
    ...addEyes(head, { x: 0.165, y: 0.015, z: 0.296, r: 0.053, tall: 1.2 }),
    shape: { hipY: 0.36, basePitch: 0, headY: 0.33, headZ: 0.2, biped: false },
    fit: { headR: 0.36, headTop: 0.28, eyeX: 0.165, eyeY: 0.015, eyeZ: 0.335, neckR: 0.29, neckAt: [0, 0.13, 0.13], neckTilt: 0.75 },
  };
}

/** Modelo de una variedad. Si su archivo no se ha podido cargar, uno sencillo con sus colores generales. */
export const petModel = (id: VarietyId): PetModel => sculpted(id) ?? plain(PLAIN[varietyOf(id).species]);
const PLAIN: Record<SpeciesId, string> = { gato: '#e6a05a', perro: '#e0ac68', conejo: '#cdb49c', zorro: '#e08a4f', vaca: '#e8dfd2', oso: '#a87b5a' };
