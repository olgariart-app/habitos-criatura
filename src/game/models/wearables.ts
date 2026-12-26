// Accesorios. Se construyen con las medidas de cada mascota (`fit`), así el mismo gorro vale
// para cualquier especie y para los modelos definitivos que vengan después.
import * as THREE from 'three';
import type { WearSlot } from '../../core/game/catalog/items';
import { ball, box, cone, cyl, lathe, ring, solid, type Part } from './build';
import type { PetModel } from './petModels';

type Fit = PetModel['fit'];
type Make = (f: Fit) => THREE.Object3D;

const lens = (color: string, opacity: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.12, metalness: 0.1, transparent: opacity < 1, opacity });

/** Contorno de la cabeza a la altura de los ojos: una elipse que pasa por la cara. */
function outline(f: Fit) {
  const cz = f.headZ ?? 0, rx = f.strap ?? f.headR * 1.04;
  return { rx, cz, rz: (f.eyeZ - cz) / Math.sqrt(1 - (f.eyeX / rx) ** 2) };
}

/** Cinta que rodea la cabeza por detrás, desde el borde de unas gafas hasta el otro. */
function band(f: Fit, from: number, y: number, tube: number): THREE.BufferGeometry {
  const { rx, rz, cz } = outline(f);
  const start = Math.asin(Math.min(0.95, from / rx)), n = 24;
  const pts = Array.from({ length: n + 1 }, (_, i) => {
    const a = start + ((Math.PI * 2 - start * 2) * i) / n;
    return new THREE.Vector3(Math.sin(a) * (rx + tube * 0.3), y, cz + Math.cos(a) * (rz + tube * 0.3));
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, tube, 8);
}

/** Dos lentes delante de los ojos con su puente. */
function glasses(f: Fit, o: { r: number; frame: string; tube: number; tint: string; opacity: number; squash?: number; strap?: string }): THREE.Object3D {
  const g = new THREE.Group();
  const k = f.lens ?? 1;
  o = { ...o, r: o.r * k, tube: o.tube * k };
  const z = f.eyeZ + 0.035;
  const parts: Part[] = [{ geo: ring(f.eyeX - o.r * 0.82, o.tube * 0.8, Math.PI, 12), color: o.frame, at: [0, f.eyeY + 0.01, z + 0.012], scale: [1, 0.5, 1] }];
  for (const s of [-1, 1]) {
    const turn = s * 0.24;
    parts.push({ geo: ring(o.r, o.tube), color: o.frame, at: [s * f.eyeX, f.eyeY, z], rot: [0, turn, 0], scale: [1, o.squash ?? 1, 1] });
    const from = s * (f.eyeX + o.r * 0.95);
    parts.push({ geo: box(0.016, 0.016, f.eyeZ * 0.95, 0.007), color: o.frame, at: [from + s * 0.012, f.eyeY + 0.01, z - f.eyeZ * 0.5], rot: [0, s * 0.1, 0] });
    const glass = new THREE.Mesh(new THREE.CircleGeometry(o.r, 28), lens(o.tint, o.opacity));
    glass.scale.y = o.squash ?? 1;
    glass.position.set(s * f.eyeX, f.eyeY, z + 0.004);
    glass.rotation.y = turn;
    g.add(glass);
  }
  if (o.strap) parts.push({ geo: band(f, f.eyeX + o.r * 0.9, f.eyeY + 0.01, 0.02), color: o.strap });
  g.add(solid(parts));
  return g;
}

/** Aro alrededor del cuello, inclinado según la postura de la especie. */
function neck(f: Fit, parts: Part[]): THREE.Object3D {
  const g = new THREE.Group();
  g.position.set(...f.neckAt);
  g.rotation.x = f.neckTilt;
  g.add(solid(parts));
  return g;
}
/** Perfil redondeado para la copa de un gorro. */
const dome = (r: number, h: number) => Array.from({ length: 13 }, (_, i): [number, number] => [Math.max(0.001, r * Math.cos((i / 12) * (Math.PI / 2)) ** 0.8), h * Math.sin((i / 12) * (Math.PI / 2))]);
const flat: [number, number, number] = [Math.PI / 2, 0, 0];

const onHead = (f: Fit, sink: number, tilt: number, parts: Part[]): THREE.Object3D => {
  const g = new THREE.Group();
  g.position.set(0, f.headTop - sink * f.headR, f.headZ ?? -0.02);
  g.rotation.x = tilt;
  g.add(solid(parts));
  return g;
};

const MAKE: Record<string, Make> = {
  'gorro-lana': (f) => {
    const r = f.headR * 0.68;
    return onHead(f, 0.32, -0.12, [
      { geo: lathe(dome(r, r * 1.1)), color: '#5f7fdc' },
      { geo: ring(r * 0.98, r * 0.17, Math.PI * 2, 36), color: '#f2efe6', at: [0, r * 0.05, 0], rot: flat },
      { geo: ball(r * 0.26, 18, 12), color: '#f3c46b', at: [0, r * 1.2, 0] },
    ]);
  },
  gorra: (f) => {
    const r = f.headR * 0.76;
    return onHead(f, 0.24, -0.02, [
      { geo: lathe(dome(r, r * 0.84)), color: '#e8806f' },
      { geo: cyl(r * 0.8, r * 0.8, 0.024, 36), color: '#c9604f', at: [0, 0.035, r * 1.02], scale: [1, 1, 0.92], rot: [0.02, 0, 0] },
      { geo: ball(0.02, 12, 8), color: '#f2efe6', at: [0, r * 0.85, 0] },
    ]);
  },
  boina: (f) => {
    const r = f.headR * 0.8;
    const g = onHead(f, 0.2, -0.16, [
      { geo: ball(r, 32, 20), color: '#454c70', at: [r * 0.12, r * 0.2, 0], scale: [1.05, 0.34, 1.02] },
      { geo: cyl(0.012, 0.016, 0.06, 10), color: '#454c70', at: [r * 0.12, r * 0.58, 0] },
    ]);
    g.rotation.z = -0.14;
    return g;
  },
  'sombrero-ala': (f) => {
    const r = f.headR * 0.6;
    return onHead(f, 0.14, -0.1, [
      { geo: lathe([[0.001, 0], [r * 1.75, 0.02], [r * 1.8, 0.035], [r * 1.0, 0.04], [r * 0.93, r * 0.8], [r * 0.7, r * 0.95], [0.001, r * 0.86]], 40), color: '#d9b98a' },
      { geo: cyl(r * 0.985, r * 1.01, r * 0.24, 36), color: '#7552c4', at: [0, 0.04 + r * 0.13, 0] },
    ]);
  },
  'corona-hojas': (f) => {
    const r = f.headR * 0.78;
    const parts: Part[] = [{ geo: ring(r, 0.016, Math.PI * 2, 36), color: '#5d8f63', rot: flat }];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      parts.push({ geo: ball(0.05, 12, 8), color: i % 3 ? '#6fb583' : '#8fcf9b', at: [Math.sin(a) * r, 0.025, Math.cos(a) * r], rot: [0.5, a, i % 2 ? 0.6 : -0.6], scale: [0.55, 1.15, 0.28] });
      if (i % 4 === 0) parts.push({ geo: ball(0.022, 10, 8), color: '#f3c46b', at: [Math.sin(a + 0.2) * r, 0.05, Math.cos(a + 0.2) * r] });
    }
    return onHead(f, 0.26, -0.16, parts);
  },
  'casco-espacial': (f) => {
    const g = new THREE.Group();
    const r = f.headR * 1.42;
    const glass = new THREE.Mesh(ball(r, 36, 26), new THREE.MeshStandardMaterial({ color: '#cfe0ff', roughness: 0.05, transparent: true, opacity: 0.2, depthWrite: false }));
    glass.position.set(0, 0.02, 0.02);
    const collar = solid([
      { geo: ring(r * 0.78, 0.045, Math.PI * 2, 40), color: '#f2f4fb', at: [0, -r * 0.62, 0.02], rot: flat },
      { geo: ball(0.045, 14, 10), color: '#f39486', at: [r * 0.8, -r * 0.55, 0.12] },
      { geo: cyl(0.012, 0.012, 0.16, 8), color: '#aab3cf', at: [-r * 0.62, r * 0.88, 0], rot: [0, 0, 0.5] },
      { geo: ball(0.028, 12, 8), color: '#f3c46b', at: [-r * 0.66, r * 0.97, 0] },
    ]);
    g.add(glass, collar);
    return g;
  },
  'gafas-redondas': (f) => glasses(f, { r: 0.082, frame: '#454c70', tube: 0.01, tint: '#dfe8ff', opacity: 0.16 }),
  'gafas-sol': (f) => glasses(f, { r: 0.09, frame: '#2f3454', tube: 0.013, tint: '#343a63', opacity: 0.86, squash: 0.82 }),
  'gafas-piloto': (f) => glasses(f, { r: 0.094, frame: '#c08a4a', tube: 0.022, tint: '#9fd3e6', opacity: 0.4, strap: '#7a5638' }),
  visor: (f) => {
    const g = new THREE.Group();
    const { rx, rz, cz } = outline(f);
    const edge = f.eyeX + 0.12 * (f.lens ?? 1), out = 1.1;
    const half = Math.asin(Math.min(0.95, edge / (rx * out)));
    const pane = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.16 * (f.lens ?? 1), 36, 1, true, -half, half * 2), new THREE.MeshStandardMaterial({ color: '#a98ae8', emissive: '#6f7cf5', emissiveIntensity: 0.55, roughness: 0.15, transparent: true, opacity: 0.88, side: THREE.DoubleSide }));
    pane.position.set(0, f.eyeY + 0.012, cz);
    pane.scale.set(rx * out, 1, rz * out);
    g.add(pane, solid([{ geo: band(f, edge * 0.94, f.eyeY + 0.012, 0.018), color: '#f2f4fb' }]));
    return g;
  },
  panuelo: (f) => {
    const r = f.neckR;
    return neck(f, [
      { geo: ring(r, 0.034, Math.PI * 2, 36), color: '#f3c46b', rot: flat, scale: [1, 1, 0.9] },
      { geo: cone(r * 0.8, r * 1.15, 3), color: '#eeb756', at: [0, -r * 0.42, r * 1.1 + (f.chest ?? 0)], rot: [Math.PI - 0.1 + f.neckTilt * 0.5, 0, 0], scale: [1, 1, 0.14] },
    ]);
  },
  collar: (f) =>
    neck(f, [
      { geo: ring(f.neckR, 0.024, Math.PI * 2, 36), color: '#7195f5', rot: flat, scale: [1, 1, 1.3] },
      { geo: cyl(0.045, 0.045, 0.014, 24), color: '#f3c46b', at: [0, -0.055, f.neckR + 0.012 + (f.chest ?? 0)], rot: [Math.PI / 2 - 0.2, 0, 0] },
    ]),
  bufanda: (f) => {
    const r = f.neckR;
    return neck(f, [
      { geo: ring(r, 0.055, Math.PI * 2, 36), color: '#70c9ae', rot: flat, scale: [1, 1, 0.95] },
      { geo: box(0.1, 0.24, 0.035, 0.016), color: '#70c9ae', at: [r * 0.45, -0.14, r * 0.95 + (f.chest ?? 0)], rot: [-0.2, 0.35, 0.1] },
      { geo: box(0.102, 0.03, 0.037, 0.012), color: '#f2efe6', at: [r * 0.46, -0.2, r * 0.97 + (f.chest ?? 0)], rot: [-0.2, 0.35, 0.1] },
    ]);
  },
  pajarita: (f) =>
    neck(f, [
      { geo: ring(f.neckR, 0.013, Math.PI * 2, 36), color: '#5a3fa8', rot: flat },
      ...[-1, 1].map((s): Part => ({ geo: cone(0.058, 0.1, 18), color: '#8f6fe0', at: [s * 0.055, 0, f.neckR + 0.025], rot: [0, 0, s * (Math.PI / 2)], scale: [1, 1, 0.5] })),
      { geo: ball(0.024, 12, 10), color: '#5a3fa8', at: [0, 0, f.neckR + 0.035] },
    ]),
  auriculares: (f) => {
    const r = f.neckR;
    return neck(f, [
      { geo: ring(r * 1.02, 0.02, Math.PI * 1.25, 32), color: '#2f3454', rot: [Math.PI / 2, 0, -Math.PI * 0.125 + Math.PI], scale: [1, 1, 1.3] },
      ...[-1, 1].flatMap((s): Part[] => [
        { geo: cyl(0.07, 0.07, 0.05, 26), color: '#f39486', at: [s * r * 0.86, -0.01, r * 0.62], rot: [Math.PI / 2, 0, s * -0.55] },
        { geo: cyl(0.05, 0.05, 0.06, 26), color: '#2f3454', at: [s * r * 0.86, -0.01, r * 0.62], rot: [Math.PI / 2, 0, s * -0.55] },
      ]),
    ]);
  },
};

/** Coloca un accesorio en la mascota y devuelve cómo quitarlo. */
export function wear(m: PetModel, slot: WearSlot, itemId: string): () => void {
  const make = MAKE[itemId];
  if (!make) return () => undefined;
  const o = make(m.fit);
  const parent = slot === 'cuello' ? m.hips : m.head;
  parent.add(o);
  return () => {
    parent.remove(o);
    o.traverse((c) => {
      const mesh = c as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    });
  };
}
export const wearableIds = Object.keys(MAKE);
