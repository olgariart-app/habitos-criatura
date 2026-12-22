// Piezas para construir modelos ligeros: cada modelo se compone de formas sencillas que se
// funden en una sola malla con color por vértice. Así cada mueble es una única orden de dibujo.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type V3 = [number, number, number];
export type Part = { geo: THREE.BufferGeometry; color: string; at?: V3; rot?: V3; scale?: V3 | number };

export const box = (w: number, h: number, d: number, r = 0.04, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const ball = (r: number, w = 28, h = 20) => new THREE.SphereGeometry(r, w, h);
export const cyl = (top: number, bottom: number, h: number, seg = 28) => new THREE.CylinderGeometry(top, bottom, h, seg);
export const cone = (r: number, h: number, seg = 24) => new THREE.ConeGeometry(r, h, seg);
export const ring = (r: number, tube: number, arc = Math.PI * 2, seg = 32) => new THREE.TorusGeometry(r, tube, 10, seg, arc);
export const capsule = (r: number, len: number) => new THREE.CapsuleGeometry(r, len, 6, 16);
/** Pieza de torno: perfil de puntos [radio, altura]. */
export const lathe = (points: [number, number][], seg = 32) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg);

/** Coloca una geometría y le quita lo que no usa, para poder fundirla con otras. */
export function placed(p: Omit<Part, 'color'>): THREE.BufferGeometry {
  const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
  for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  const s = p.scale ?? 1;
  g.applyMatrix4(
    new THREE.Matrix4().compose(
      new THREE.Vector3(...(p.at ?? [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(p.rot ?? [0, 0, 0]))),
      typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s),
    ),
  );
  p.geo.dispose();
  return g;
}

export function merge(parts: Part[]): THREE.BufferGeometry {
  const list = parts.map((p) => {
    const g = placed(p);
    const n = g.attributes.position.count;
    const c = new THREE.Color(p.color);
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return g;
  });
  const out = mergeGeometries(list)!;
  list.forEach((g) => g.dispose());
  return out;
}

/** Acabado mate, como un juguete de vinilo. `glow` = piezas con luz propia. */
export const matte = (o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, ...o });

export function solid(parts: Part[], o: THREE.MeshStandardMaterialParameters = {}): THREE.Mesh {
  const m = new THREE.Mesh(merge(parts), matte(o));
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
