// MODELOS DE LAS MASCOTAS. Cada especie devuelve el mismo esqueleto, `PetModel`; el movimiento
// (petAnimator.ts) y los accesorios solo conocen ese esqueleto. Todas son esculpidas
// (`pets/sculpted.ts`); los modelos sencillos de aquí las sustituyen si su archivo no se puede cargar.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Look, SpeciesId } from '../../core/game/catalog/species';
import { ball, capsule, cone, placed, ring, type Part } from './build';
import { furMaterial } from './furMaterial';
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
  material: { setLook(l: Look): void };
  /** Posturas propias; lo que no se indique es lo común. */
  poses?: PoseTable;
  /** Modelos con esqueleto propio: después de mover las partes de arriba, coloca el suyo. */
  drive?(m: Motion): void;
  /** Más o menos detalle según lo cerca que se ve. */
  setDetail?(near: boolean): void;
  shape: { hipY: number; basePitch: number; headY: number; headZ: number; biped: boolean };
  /** Medidas para colocar accesorios (respecto a la cabeza o al cuerpo). */
  fit: { headR: number; headTop: number; eyeX: number; eyeY: number; eyeZ: number; neckR: number; neckAt: [number, number, number]; neckTilt: number; /** Fondo de los gorros. */ headZ?: number; /** Tamaño de las gafas (1 si no se indica). */ lens?: number; /** Radio de lo que rodea la cabeza, si no es el de los gorros. */ strap?: number; /** Lo que sobresale el pecho: separa lo que cuelga del cuello. */ chest?: number };
  dispose(): void;
};

type FurPart = Omit<Part, 'color'> & { color?: string; zone?: 1 | 2 | 3; /** Dirección de la punta, para las marcas. */ tipAxis?: [number, number, number, number] };

/** Funde piezas añadiendo los datos que usa el material de las mascotas. */
function furMesh(parts: FurPart[], material: THREE.Material): THREE.Mesh {
  const list = parts.map((p) => {
    const g = placed(p);
    const pos = g.attributes.position;
    const n = pos.count;
    const c = new THREE.Color(p.color ?? '#ffffff');
    const color = new Float32Array(n * 3);
    const tip = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      color.set([c.r, c.g, c.b], i * 3);
      if (p.tipAxis) {
        const [x, y, z, len] = p.tipAxis;
        tip[i] = Math.max(0, Math.min(1, (pos.getX(i) * x + pos.getY(i) * y + pos.getZ(i) * z) / len));
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(color, 3));
    g.setAttribute('fur', new THREE.BufferAttribute(new Float32Array(n).fill(p.color ? 0 : 1), 1));
    g.setAttribute('zone', new THREE.BufferAttribute(new Float32Array(n).fill(p.zone ?? 3), 1));
    g.setAttribute('tip', new THREE.BufferAttribute(tip, 1));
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

function base(look: Look) {
  const root = new THREE.Group();
  const hips = new THREE.Group();
  root.add(hips);
  const material = furMaterial(look);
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
const nose = (y: number, z: number, r: number, color = DARK): FurPart => ({ geo: ball(r, 14, 10), color, at: [0, y, z], scale: [1.35, 0.85, 0.8] });
const mouth = (y: number, z: number, r: number): FurPart[] =>
  [-1, 1].map((s) => ({ geo: ring(r, r * 0.17, Math.PI, 14), color: DARK, at: [s * r, y, z] as [number, number, number], rot: [0.15, s * 0.2, Math.PI] as [number, number, number], scale: [1, 0.75, 1] as [number, number, number] }));

/** Boro: bloque redondo y pesado, orejas pequeñas, patas anchas. */
function boro(look: Look): PetModel {
  const b = base(look);
  const { hips, material } = b;
  hips.add(furMesh([{ geo: ball(0.35, 40, 28), zone: 1, scale: [1.02, 0.9, 1.06] }], material));
  const legs = [
    [-0.18, 0.2],
    [0.18, 0.2],
    [-0.19, -0.19],
    [0.19, -0.19],
  ].map(([x, z]) =>
    group(hips, [x, -0.16, z], furMesh([{ geo: capsule(0.115, 0.1), at: [0, -0.07, 0], tipAxis: [0, -1, 0, 0.18] }, { geo: ball(0.118, 20, 12), at: [0, -0.14, 0.035], scale: [1, 0.62, 1.2], tipAxis: [0, -1, 0, 0.01] }], material)),
  );
  const tail = group(hips, [0, 0.06, -0.35], furMesh([{ geo: ball(0.1), tipAxis: [0, 0, -1, 0.05] }], material));
  const head = group(hips, [0, 0.33, 0.2]);
  head.add(furMesh([{ geo: ball(0.345, 44, 32), zone: 2, scale: [1.14, 0.92, 0.98] }, { geo: ball(0.13, 24, 16), zone: 2, at: [0, -0.1, 0.27], scale: [1.15, 0.72, 0.72] }, nose(-0.055, 0.365, 0.036), ...mouth(-0.105, 0.36, 0.03)], material));
  const ears = [-1, 1].map((s) => {
    const e = group(head, [s * 0.27, 0.22, -0.02], furMesh([{ geo: ball(0.115, 24, 18), scale: [1, 1, 0.62], tipAxis: [0, 1, 0, 0.1] }, { geo: ball(0.066, 18, 12), color: '#f0a99b', at: [0, 0.005, 0.055], scale: [1, 1, 0.45] }], material));
    return e;
  });
  return {
    ...b,
    head,
    legs,
    ears,
    tail,
    ...addEyes(head, { x: 0.165, y: 0.015, z: 0.296, r: 0.053, tall: 1.2 }),
    shape: { hipY: 0.36, basePitch: 0, headY: 0.33, headZ: 0.2, biped: false },
    fit: { headR: 0.36, headTop: 0.28, eyeX: 0.165, eyeY: 0.015, eyeZ: 0.335, neckR: 0.29, neckAt: [0, 0.13, 0.13], neckTilt: 0.75 },
  };
}

/** Zuri: ligero, orejas enormes, hocico fino y cola espesa. */
function zuri(look: Look): PetModel {
  const b = base(look);
  const { hips, material } = b;
  hips.add(furMesh([{ geo: ball(0.27, 36, 26), zone: 1, scale: [0.86, 0.9, 1.22] }, { geo: ball(0.17, 24, 18), at: [0, 0.1, 0.19], scale: [1, 1.1, 0.95] }], material));
  const legs = [
    [-0.115, 0.2],
    [0.115, 0.2],
    [-0.13, -0.19],
    [0.13, -0.19],
  ].map(([x, z]) =>
    group(hips, [x, -0.1, z], furMesh([{ geo: capsule(0.062, 0.2), at: [0, -0.11, 0], tipAxis: [0, -1, 0, 0.26] }, { geo: ball(0.072, 18, 12), at: [0, -0.225, 0.025], scale: [1, 0.6, 1.3], tipAxis: [0, -1, 0, 0.01] }], material)),
  );
  // Cola: gota grande que se curva hacia arriba
  const tail = group(
    hips,
    [0, 0.06, -0.28],
    furMesh(
      [
        { geo: ball(0.085, 20, 14), at: [0, 0.02, -0.08], scale: [1, 1, 1.5], tipAxis: [0, 0.6, -0.8, 0.6] },
        { geo: ball(0.15, 28, 20), at: [0, 0.13, -0.24], rot: [0.75, 0, 0], scale: [1, 1, 1.45], tipAxis: [0, 0.6, -0.8, 0.6] },
        { geo: ball(0.115, 24, 18), at: [0, 0.32, -0.37], rot: [1.05, 0, 0], scale: [1, 0.95, 1.5], tipAxis: [0, 0.6, -0.8, 0.6] },
      ],
      material,
    ),
  );
  const head = group(hips, [0, 0.34, 0.27]);
  head.add(furMesh([{ geo: ball(0.265, 40, 30), zone: 2, scale: [1.1, 0.92, 0.96] }, { geo: cone(0.115, 0.24, 28), zone: 2, at: [0, -0.075, 0.27], rot: [Math.PI / 2 + 0.06, 0, 0], scale: [1.05, 1, 0.8] }, { geo: ball(0.05, 18, 12), zone: 2, at: [0, -0.082, 0.335] }, nose(-0.06, 0.375, 0.032), ...mouth(-0.113, 0.362, 0.02)], material));
  const ears = [-1, 1].map((s) => {
    const e = group(
      head,
      [s * 0.165, 0.165, -0.03],
      furMesh(
        [
          { geo: ball(0.115, 28, 24), at: [0, 0.2, 0], scale: [0.95, 2.15, 0.42], tipAxis: [0, 1, 0, 0.42] },
          { geo: ball(0.075, 22, 18), color: '#f4d3c4', at: [0, 0.19, 0.035], scale: [0.9, 2.25, 0.3] },
        ],
        material,
      ),
    );
    e.rotation.z = -s * 0.36;
    return e;
  });
  return {
    ...b,
    head,
    legs,
    ears,
    tail,
    ...addEyes(head, { x: 0.13, y: 0.022, z: 0.222, r: 0.047, tall: 1.28, tilt: -0.12 }),
    shape: { hipY: 0.37, basePitch: 0, headY: 0.34, headZ: 0.27, biped: false },
    fit: { headR: 0.27, headTop: 0.215, eyeX: 0.13, eyeY: 0.022, eyeZ: 0.255, neckR: 0.175, neckAt: [0, 0.16, 0.2], neckTilt: 0.5 },
  };
}

/** Tiko: de pie sobre dos patas, cresta, morro ancho y cola gruesa. */
function tiko(look: Look): PetModel {
  const b = base(look);
  const { hips, material } = b;
  const spike = (y: number, z: number, s: number, tilt: number): FurPart => ({ geo: cone(0.075, 0.17, 18), at: [0, y, z], rot: [tilt, 0, 0], scale: [0.5 * s, s, s], tipAxis: [0, 0, 0, 1], color: undefined });
  const crest = (list: FurPart[]): FurPart[] => list.map((p) => ({ ...p, color: '#f0b860' }));
  hips.add(furMesh([{ geo: ball(0.285, 38, 28), zone: 1, scale: [0.98, 1.14, 0.98] }, ...crest([spike(0.2, -0.24, 0.9, -0.85), spike(0.03, -0.31, 1, -1.25)])], material));
  const arm = (s: number) => group(hips, [s * 0.22, 0.09, 0.14], furMesh([{ geo: capsule(0.052, 0.1), at: [0, -0.07, 0.02], tipAxis: [0, -1, 0, 0.15] }], material));
  const leg = (s: number) =>
    group(hips, [s * 0.155, -0.15, -0.01], furMesh([{ geo: ball(0.125, 24, 18), at: [0, -0.03, 0], scale: [0.85, 1.1, 1], tipAxis: [0, -1, 0, 0.24] }, { geo: ball(0.105, 22, 14), at: [0, -0.16, 0.055], scale: [0.95, 0.55, 1.45], tipAxis: [0, -1, 0, 0.01] }], material));
  const legs = [arm(-1), arm(1), leg(-1), leg(1)];
  const tail = group(
    hips,
    [0, -0.13, -0.2],
    furMesh(
      [
        { geo: ball(0.17, 26, 18), at: [0, 0, -0.06], scale: [0.95, 0.85, 1.2], tipAxis: [0, 0, -1, 0.5] },
        { geo: cone(0.135, 0.42, 26), at: [0, -0.005, -0.3], rot: [-Math.PI / 2 + 0.14, 0, 0], tipAxis: [0, 0, -1, 0.5] },
        { geo: ball(0.045, 16, 12), at: [0, 0.018, -0.48], tipAxis: [0, 0, -1, 0.5] },
        ...crest([spike(0.16, -0.12, 0.8, -0.35), spike(0.11, -0.27, 0.62, -0.35)]),
      ],
      material,
    ),
  );
  const head = group(hips, [0, 0.42, 0.07]);
  head.add(
    furMesh(
      [
        { geo: ball(0.275, 40, 30), zone: 2, scale: [1.08, 0.94, 0.98] },
        { geo: ball(0.165, 32, 22), zone: 2, at: [0, -0.075, 0.2], scale: [1.18, 0.74, 0.95] },
        { geo: ball(0.014, 10, 8), color: DARK, at: [-0.05, -0.015, 0.338] },
        { geo: ball(0.014, 10, 8), color: DARK, at: [0.05, -0.015, 0.338] },
        { geo: ring(0.075, 0.009, Math.PI, 22), color: DARK, at: [0, -0.075, 0.352], rot: [0.05, 0, Math.PI], scale: [1, 0.5, 1.6] },
        ...crest([spike(0.29, 0.06, 1.05, 0.1), spike(0.265, -0.1, 1.2, -0.45), spike(0.14, -0.235, 1.05, -1)]),
      ],
      material,
    ),
  );
  // Penachos a los lados, en lugar de orejas
  const ears = [-1, 1].map((s) => {
    const e = group(head, [s * 0.25, 0.09, -0.07], furMesh([{ geo: cone(0.06, 0.2, 18), color: '#f0b860', at: [0, 0.08, 0], scale: [1, 1, 0.5] }], material));
    e.rotation.z = -s * 1.05;
    return e;
  });
  return {
    ...b,
    head,
    legs,
    ears,
    tail,
    ...addEyes(head, { x: 0.15, y: 0.07, z: 0.215, r: 0.05, tall: 1.18 }),
    shape: { hipY: 0.39, basePitch: 0, headY: 0.42, headZ: 0.07, biped: true },
    fit: { headR: 0.28, headTop: 0.225, eyeX: 0.15, eyeY: 0.07, eyeZ: 0.25, neckR: 0.205, neckAt: [0, 0.225, 0.03], neckTilt: 0.12 },
  };
}

const SIMPLE: Partial<Record<SpeciesId, (look: Look) => PetModel>> = { zuri, tiko };

/** Modelo de una especie. Si el archivo de una esculpida no se ha podido cargar, usa uno sencillo. */
export const petModel = (species: SpeciesId, look: Look): PetModel => sculpted(species, look) ?? (SIMPLE[species] ?? boro)(look);
