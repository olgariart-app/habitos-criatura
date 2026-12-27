// Piezas para construir modelos ligeros: cada modelo se compone de formas sencillas que se
// funden en una sola malla con color por vértice. Así cada mueble es una única orden de dibujo.
// Cada pieza lleva además su acabado (`as`): madera, tela, punto, cerámica… (ver finish.ts).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FINISH_INDEX, finished, type Finish } from './finish';

type V3 = [number, number, number];
export type Part = {
  geo: THREE.BufferGeometry;
  color: string;
  at?: V3;
  rot?: V3;
  scale?: V3 | number;
  /** De qué está hecha. */
  as?: Finish;
  /** Segundo color, mezclado según `mix` (0 a 1); sin `mix`, de abajo arriba. Coordenadas de la pieza sin girar. */
  color2?: string;
  mix?: (p: THREE.Vector3, n: THREE.Vector3) => number;
};

export const box = (w: number, h: number, d: number, r = 0.04, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const ball = (r: number, w = 28, h = 20) => new THREE.SphereGeometry(r, w, h);
export const cyl = (top: number, bottom: number, h: number, seg = 28) => new THREE.CylinderGeometry(top, bottom, h, seg);
export const cone = (r: number, h: number, seg = 24) => new THREE.ConeGeometry(r, h, seg);
export const ring = (r: number, tube: number, arc = Math.PI * 2, seg = 32) => new THREE.TorusGeometry(r, tube, 10, seg, arc);
export const capsule = (r: number, len: number) => new THREE.CapsuleGeometry(r, len, 6, 16);
/** Pieza de torno: perfil de puntos [radio, altura]. */
export const lathe = (points: [number, number][], seg = 32) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg);

const ease = (t: number) => t * t * (3 - 2 * t);
const hash = (x: number, y: number, z: number, s: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 53.3) * 43758.5453;
  return n - Math.floor(n);
};
/** Ruido suave en el espacio, de 0 a 1. */
export function noise3(x: number, y: number, z: number, s = 0): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [u, v, w] = [ease(x - i), ease(y - j), ease(z - k)];
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const side = (dz: number) => mix(mix(hash(i, j, k + dz, s), hash(i + 1, j, k + dz, s), u), mix(hash(i, j + 1, k + dz, s), hash(i + 1, j + 1, k + dz, s), u), v);
  return mix(side(0), side(1), w);
}
/** Une los vértices que coinciden, los mueve con `f` y vuelve a alisar. */
export function reshape(geo: THREE.BufferGeometry, f: (p: THREE.Vector3) => void): THREE.BufferGeometry {
  for (const name of Object.keys(geo.attributes)) if (name !== 'position') geo.deleteAttribute(name);
  const g = mergeVertices(geo, 1e-5);
  const a = g.attributes.position as THREE.BufferAttribute;
  const p = new THREE.Vector3();
  for (let i = 0; i < a.count; i++) {
    f(p.fromBufferAttribute(a, i));
    a.setXYZ(i, p.x, p.y, p.z);
  }
  g.computeVertexNormals();
  geo.dispose();
  return g;
}
/** Quita la perfección a una forma: bultos de `amount` metros y tamaño 1/`freq`. */
export const rough = (geo: THREE.BufferGeometry, amount: number, freq: number, seed = 1) =>
  reshape(geo, (p) => {
    const { x, y, z } = p.clone().multiplyScalar(freq);
    p.x += (noise3(x, y, z, seed) - 0.5) * 2 * amount;
    p.y += (noise3(x, y, z, seed + 7) - 0.5) * 2 * amount;
    p.z += (noise3(x, y, z, seed + 13) - 0.5) * 2 * amount;
  });
/** Bloque acolchado: caja muy redondeada con las caras abombadas. */
export const soft = (w: number, h: number, d: number, r: number, bulge = 0.02, seg = 10) => {
  const half = [w / 2, h / 2, d / 2];
  r = Math.min(r, ...half);
  return reshape(new THREE.BoxGeometry(2, 2, 2, seg, Math.max(4, Math.round(seg * 0.6)), seg), (p) => {
    // Más puntos cerca de los bordes, que es donde está la curva.
    const t = p.toArray().map((v) => Math.sin((v * Math.PI) / 2));
    const q = t.map((v, i) => v * half[i]);
    const inner = q.map((v, i) => Math.max(-half[i] + r, Math.min(half[i] - r, v)));
    const out = new THREE.Vector3(...(q.map((v, i) => v - inner[i]) as V3));
    if (out.lengthSq() > 0) out.setLength(r);
    p.set(inner[0] + out.x, inner[1] + out.y, inner[2] + out.z);
    const swell = (a: number, b: number) => bulge * (1 - a * a) * (1 - b * b);
    p.x += Math.sign(t[0]) * swell(t[1], t[2]) * Math.abs(t[0]);
    p.y += Math.sign(t[1]) * swell(t[0], t[2]) * Math.abs(t[1]);
    p.z += Math.sign(t[2]) * swell(t[0], t[1]) * Math.abs(t[2]);
  });
};
/** Cojín con las esquinas en punta y el centro lleno. */
export const pillow = (w: number, h: number, d: number, seg = 14) =>
  reshape(new THREE.BoxGeometry(2, 2, 2, seg, 2, seg), (p) => {
    const [x, z] = [p.x, p.z];
    const full = ((1 - x ** 4) * (1 - z ** 4)) ** 0.42;
    p.set((x * (1 - 0.1 * (1 - z * z)) * w) / 2, p.y * (h / 2) * Math.max(full, 0.04), (z * (1 - 0.1 * (1 - x * x)) * d) / 2);
    p.y *= 0.94 + noise3(x * 2.2, p.y, z * 2.2, 4) * 0.12;
  });
/** Tubo que pasa por los puntos. */
export const tube = (points: V3[], r: number, seg = 24, sides = 10, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed), seg, r, sides, closed);
/** Hoja que nace en el origen y crece hacia +z, plegada por el nervio y caída en la punta. `cuts`: hendiduras de monstera. */
export function leaf(len: number, wide: number, o: { bend?: number; fold?: number; cuts?: number; seg?: number; cross?: number; point?: number } = {}): THREE.BufferGeometry {
  const seg = o.seg ?? (o.cuts ? 26 : 10), cross = o.cross ?? 6;
  const g = new THREE.PlaneGeometry(1, 1, cross, seg);
  const a = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < a.count; i++) {
    const s = a.getX(i) * 2, t = a.getY(i) + 0.5;
    let half = Math.sin(Math.PI * t ** (o.point ?? 0.75)) ** 0.8;
    if (o.cuts) half = Math.max(half, t < 0.12 ? 0.55 * (t / 0.12) : 0) * (1 - (t > 0.2 && t < 0.92 ? 0.55 * Math.max(0, Math.sin(t * Math.PI * 2 * o.cuts)) ** 3 : 0));
    const x = s * half * (wide / 2);
    a.setXYZ(i, x, Math.abs(x) * (o.fold ?? 0.35) - (o.bend ?? 0.3) * len * t * t, len * t * (1 - 0.12 * (o.bend ?? 0.3)));
  }
  // Dos caras: así el revés también recibe luz bien.
  g.computeVertexNormals();
  const back = g.clone();
  back.index!.array.reverse();
  const n = back.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < n.array.length; i++) n.array[i] *= -1;
  const both = mergeGeometries([g, back])!;
  g.dispose();
  back.dispose();
  return both;
}

type Solid = { inverse: THREE.Matrix4; half: THREE.Vector3; center: THREE.Vector3; round: 'todo' | 'eje' | 'no'; near: THREE.Box3 };

/** Coloca una geometría y le quita lo que no usa, para poder fundirla con otras. */
export function placed(p: Omit<Part, 'color'>): THREE.BufferGeometry {
  return place(p).g;
}
function place(p: Omit<Part, 'color'>): { g: THREE.BufferGeometry; local: Float32Array; localNormal: Float32Array; solid: Solid | null } {
  const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
  for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  const s = p.scale ?? 1;
  const local = (g.attributes.position.array as Float32Array).slice();
  const localNormal = (g.attributes.normal.array as Float32Array).slice();
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...(p.at ?? [0, 0, 0])),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...(p.rot ?? [0, 0, 0]))),
    typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s),
  );
  g.computeBoundingBox();
  const b = g.boundingBox!;
  const type = p.geo.type;
  // Los aros y las hojas dejan hueco: no hacen sombra de contacto.
  const hollow = /Torus|Tube|Plane|Circle|Lathe/.test(type) || p.as === 'hoja';
  const solid: Solid | null = hollow
    ? null
    : { inverse: m.clone().invert(), half: b.getSize(new THREE.Vector3()).multiplyScalar(0.5).max(new THREE.Vector3(1e-4, 1e-4, 1e-4)), center: b.getCenter(new THREE.Vector3()), round: /Sphere|Capsule/.test(type) ? 'todo' : /Cylinder|Cone/.test(type) ? 'eje' : 'no', near: b.clone().applyMatrix4(m) };
  g.applyMatrix4(m);
  p.geo.dispose();
  return { g, local, localNormal, solid };
}

/** Hasta dónde llega la sombra que una pieza deja en su vecina, en metros; en las pequeñas, su propio tamaño. */
const REACH = 0.07;
const q = new THREE.Vector3();
function inside(s: Solid, p: THREE.Vector3): boolean {
  if (!s.near.containsPoint(p)) return false;
  q.copy(p).applyMatrix4(s.inverse).sub(s.center).divide(s.half);
  if (s.round === 'todo') return q.lengthSq() < 1;
  if (s.round === 'eje') return Math.abs(q.y) < 1 && q.x * q.x + q.z * q.z < 1;
  return Math.abs(q.x) < 0.98 && Math.abs(q.y) < 0.98 && Math.abs(q.z) < 0.98;
}

/** Funde las piezas en una malla: color, acabado y una sombra suave donde se tocan unas con otras. */
export function merge(parts: Part[], as: Finish = 'liso'): THREE.BufferGeometry {
  const all = parts.map((p) => place(p));
  const solids = all.map((x) => x.solid);
  const [at, n, probe, lp, ln] = Array.from({ length: 5 }, () => new THREE.Vector3());
  const c = new THREE.Color();
  const ends: number[] = [];
  let total = 0;
  parts.forEach((part, k) => {
    const { g, local, localNormal } = all[k];
    const count = g.attributes.position.count;
    const finish = part.as ?? as;
    const c1 = new THREE.Color(part.color), c2 = part.color2 ? new THREE.Color(part.color2) : null;
    g.computeBoundingBox();
    const size = g.boundingBox!.getSize(probe);
    const reach = Math.min(REACH, Math.max(size.x, size.y, size.z) * 0.6);
    const box = g.boundingBox!.clone().expandByScalar(reach);
    const around = solids.filter((s, i): s is Solid => i !== k && !!s && s.near.intersectsBox(box));
    const s = part.scale ?? 1, [sx, sy, sz] = typeof s === 'number' ? [s, s, s] : s;
    let [lo, hi] = [Infinity, -Infinity];
    for (let i = 1; i < local.length; i += 3) [lo, hi] = [Math.min(lo, local[i]), Math.max(hi, local[i])];
    // La veta de la madera sigue el lado más largo.
    let axis = 0;
    if (finish === 'madera') {
      const size = [0, 1, 2].map((i) => {
        let [a, b] = [Infinity, -Infinity];
        for (let j = i; j < local.length; j += 3) [a, b] = [Math.min(a, local[j]), Math.max(b, local[j])];
        return (b - a) * [sx, sy, sz][i];
      });
      axis = size.indexOf(Math.max(...size));
    }
    const colors = new Float32Array(count * 3), grain = new Float32Array(count * 3), gn = new Int8Array(count * 3), kind = new Uint8Array(count);
    kind.fill(FINISH_INDEX[finish]);
    const shift = k * 0.377;
    for (let i = 0; i < count; i++) {
      const j = i * 3;
      at.fromBufferAttribute(g.attributes.position as THREE.BufferAttribute, i);
      n.fromBufferAttribute(g.attributes.normal as THREE.BufferAttribute, i);
      c.copy(c1);
      if (c2) c.lerp(c2, Math.max(0, Math.min(1, part.mix ? part.mix(lp.fromArray(local, j), ln.fromArray(localNormal, j)) : (local[j + 1] - lo) / Math.max(hi - lo, 1e-6))));
      let dark = 0;
      if (around.length) {
        for (const d of [0.17, 0.5, 1]) {
          probe.copy(at).addScaledVector(n, d * reach);
          if (around.some((o) => inside(o, probe))) dark += d < 0.2 ? 0.2 : 0.13;
        }
      }
      c.multiplyScalar(1 - dark).toArray(colors, j);
      const L = [local[j] * sx, local[j + 1] * sy, local[j + 2] * sz], N = [localNormal[j], localNormal[j + 1], localNormal[j + 2]];
      for (let e = 0; e < 3; e++) {
        grain[j + e] = L[(axis + e) % 3] + shift;
        gn[j + e] = Math.round(N[(axis + e) % 3] * 127);
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.setAttribute('grain', new THREE.BufferAttribute(grain, 3));
    g.setAttribute('grainNormal', new THREE.BufferAttribute(gn, 3, true));
    g.setAttribute('kind', new THREE.BufferAttribute(kind, 1));
    ends.push((total += count));
  });
  const out = mergeGeometries(all.map((x) => x.g))!;
  all.forEach((x) => x.g.dispose());
  /** Dónde acaba cada pieza: la comida se va quitando pieza a pieza. */
  out.userData.ends = ends;
  return out;
}

/** Material con el acabado de cada pieza. */
export const matte = (o: THREE.MeshStandardMaterialParameters = {}) => finished(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, ...o }));

export function solid(parts: Part[], as: Finish = 'liso', o: THREE.MeshStandardMaterialParameters = {}): THREE.Mesh {
  const m = new THREE.Mesh(merge(parts, as), matte(o));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
export const glowing = (parts: Part[], intensity = 0.9): THREE.Mesh => {
  const m = new THREE.Mesh(merge(parts), new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  (m.material as THREE.MeshBasicMaterial).color.setScalar(intensity);
  return m;
};

/** Textura dibujada en un lienzo. */
export function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, repeat?: [number, number]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

export function seeded(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
