// Accesorios. Se construyen con las medidas de cada mascota (`fit`), así el mismo gorro vale
// para cualquier especie y para los modelos definitivos que vengan después.
import * as THREE from 'three';
import type { WearSlot } from '../../core/game/catalog/items';
import { ball, box, cyl, lathe, leaf, noise3, reshape, ring, rough, solid, tube, type Part } from './build';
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
function glasses(f: Fit, o: { r: number; frame: string; tube: number; tint: string; opacity: number; squash?: number; strap?: string; as?: 'metal' | 'salsa' }): THREE.Object3D {
  const g = new THREE.Group();
  const k = f.lens ?? 1;
  o = { ...o, r: o.r * k, tube: o.tube * k };
  const z = f.eyeZ + 0.035;
  const parts: Part[] = [{ geo: ring(f.eyeX - o.r * 0.82, o.tube * 0.8, Math.PI, 12), color: o.frame, as: o.as ?? 'salsa', at: [0, f.eyeY + 0.01, z + 0.012], scale: [1, 0.5, 1] }];
  for (const s of [-1, 1]) {
    const turn = s * 0.24;
    parts.push({ geo: ring(o.r, o.tube), color: o.frame, as: o.as ?? 'salsa', at: [s * f.eyeX, f.eyeY, z], rot: [0, turn, 0], scale: [1, o.squash ?? 1, 1] });
    const from = s * (f.eyeX + o.r * 0.95);
    parts.push({ geo: box(0.016, 0.016, f.eyeZ * 0.95, 0.007), color: o.frame, as: o.as ?? 'salsa', at: [from + s * 0.012, f.eyeY + 0.01, z - f.eyeZ * 0.5], rot: [0, s * 0.1, 0] });
    const glass = new THREE.Mesh(new THREE.CircleGeometry(o.r, 28), lens(o.tint, o.opacity));
    glass.scale.y = o.squash ?? 1;
    glass.position.set(s * f.eyeX, f.eyeY, z + 0.004);
    glass.rotation.y = turn;
    g.add(glass);
  }
  if (o.strap) parts.push({ geo: band(f, f.eyeX + o.r * 0.9, f.eyeY + 0.01, 0.02), color: o.strap, as: 'cuero' });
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
    // Canalé vertical en la copa y en la vuelta.
    const ribs = (geo: THREE.BufferGeometry, n: number, k: number) => reshape(geo, (p) => { const m = 1 + k * Math.sin(Math.atan2(p.z, p.x) * n); p.x *= m; p.z *= m; });
    return onHead(f, 0.32, -0.12, [
      { geo: ribs(lathe(dome(r, r * 1.1), 112), 18, 0.016), color: '#6c88cf', as: 'punto' },
      { geo: ribs(new THREE.TorusGeometry(r * 0.98, r * 0.18, 12, 132).rotateX(Math.PI / 2), 26, 0.02), color: '#f0e9da', at: [0, r * 0.05, 0], scale: [1, 1.35, 1], as: 'punto' },
      { geo: rough(ball(r * 0.29, 40, 30), r * 0.045, 13 / r, 3), color: '#efc27a', color2: '#f7dca8', mix: (p) => noise3((p.x * 12) / r, (p.y * 12) / r, (p.z * 12) / r), at: [0, r * 1.22, 0], as: 'felpa' },
    ]);
  },
  gorra: (f) => {
    const r = f.headR * 0.76;
    const seams = [0, 1, 2].map((i): Part => ({ geo: tube(Array.from({ length: 13 }, (_, k) => { const a = (k / 12) * Math.PI; return [Math.cos(a) * r * 1.004, Math.max(0.004, Math.sin(a) ** 0.8 * r * 0.845), 0] as [number, number, number]; }), 0.0035, 32, 5), color: '#c46b5b', rot: [0, (i * Math.PI) / 3 + Math.PI / 6, 0], as: 'tela' }));
    // Visera curvada, más fina en el borde.
    const brim = reshape(new THREE.CylinderGeometry(r * 0.86, r * 0.86, 0.022, 48, 1), (p) => { p.y -= (p.x / r) ** 2 * r * 0.2; });
    return onHead(f, 0.24, -0.02, [
      { geo: lathe(dome(r, r * 0.84), 48), color: '#df8472', as: 'tela' },
      ...seams,
      { geo: brim, color: '#c96f5f', at: [0, 0.045, r * 0.98], scale: [1, 1, 0.94], as: 'tela' },
      { geo: ring(r * 0.99, 0.008, Math.PI * 2, 48), color: '#c96f5f', at: [0, 0.012, 0], rot: flat, as: 'tela' },
      { geo: ball(0.02, 14, 10), color: '#f0e9da', at: [0, r * 0.85, 0], scale: [1, 0.6, 1], as: 'tela' },
      { geo: cyl(r * 0.2, r * 0.2, 0.01, 28), color: '#f0e9da', at: [0, r * 0.42, r * 0.93], rot: [Math.PI / 2 - 0.42, 0, 0], as: 'tela' },
    ]);
  },
  boina: (f) => {
    const r = f.headR * 0.8;
    const g = onHead(f, 0.2, -0.16, [
      { geo: rough(ball(r, 40, 24), r * 0.03, 3 / r, 4), color: '#4d5478', color2: '#626a92', mix: (_, n) => n.y * 0.6, at: [r * 0.12, r * 0.2, 0], scale: [1.05, 0.34, 1.02], as: 'felpa' },
      { geo: ring(r * 0.74, r * 0.06, Math.PI * 2, 40), color: '#3c4263', at: [0, 0.004, 0], rot: flat, as: 'cuero' },
      { geo: tube([[r * 0.12, r * 0.5, 0], [r * 0.13, r * 0.6, 0], [r * 0.18, r * 0.68, 0.005]], 0.009, 8, 8), color: '#3c4263', as: 'tela' },
    ]);
    g.rotation.z = -0.14;
    return g;
  },
  'sombrero-ala': (f) => {
    const r = f.headR * 0.6;
    const brim = reshape(lathe([[0.001, 0], [r * 1.75, 0.012], [r * 1.8, 0.024], [r * 1.74, 0.034], [r * 1.0, 0.04], [r * 0.93, r * 0.8], [r * 0.7, r * 0.95], [0.001, r * 0.86]], 72), (p) => {
      const q = Math.hypot(p.x, p.z);
      if (q > r * 1.05) p.y += Math.cos(Math.atan2(p.z, p.x) * 2) * (q - r) * 0.13;
      else if (p.y > r * 0.5) p.y -= Math.max(0, 1 - Math.abs(p.x) / (r * 0.4)) * r * 0.16; // pliegue de la copa
    });
    return onHead(f, 0.14, -0.1, [
      { geo: brim, color: '#d6b98f', color2: '#c4a274', mix: (p) => Math.hypot(p.x, p.z) / (r * 1.9) - 0.3, as: 'felpa' },
      { geo: cyl(r * 0.985, r * 1.02, r * 0.24, 48), color: '#7a62a8', at: [0, 0.04 + r * 0.13, 0], as: 'tela' },
      { geo: leaf(r * 0.8, r * 0.24, { bend: 0.15, fold: 0.1, seg: 8 }), color: '#f0e9da', color2: '#b9a4d6', mix: (p) => p.z / (r * 0.8), at: [r * 0.98, r * 0.2, r * 0.1], rot: [-1.0, 0.15, 0], as: 'felpa' },
    ]);
  },
  'corona-hojas': (f) => {
    const r = f.headR * 0.78;
    const wave = Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return [Math.sin(a) * r, Math.sin(a * 7) * 0.007, Math.cos(a) * r] as [number, number, number]; });
    const parts: Part[] = [{ geo: tube(wave, 0.011, 96, 7, true), color: '#8a7150', as: 'madera' }, { geo: tube(wave.map(([x, y, z]) => [x, -y + 0.004, z]), 0.008, 96, 7, true), color: '#6f8f5a', as: 'hoja' }];
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2, len = 0.085 + (i % 3) * 0.014;
      const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.55 - (i % 2) * 0.35, a + (i % 2 ? 1.15 : 0.75), 0, 'YXZ')));
      parts.push({ geo: leaf(len, len * 0.5, { bend: 0.3, seg: 6 }), color: ['#5f9a70', '#7cb585', '#93c493'][i % 3], color2: '#c5e0ae', mix: (p) => Math.max(0, 1 - Math.abs(p.x) / 0.004) * 0.9, at: [Math.sin(a) * r, 0.006, Math.cos(a) * r], rot: [e.x, e.y, e.z], as: 'hoja' });
    }
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + 0.2;
      for (let k = 0; k < 3; k++) parts.push({ geo: ball(0.014, 12, 9), color: '#dc8f7e', color2: '#f3c3ae', at: [Math.sin(a + k * 0.07) * (r + 0.014), 0.018 + (k % 2) * 0.016, Math.cos(a + k * 0.07) * (r + 0.014)], as: 'jugoso' });
    }
    return onHead(f, 0.26, -0.16, parts);
  },
  'casco-espacial': (f) => {
    const g = new THREE.Group();
    const r = f.headR * 1.42;
    const glass = new THREE.Mesh(ball(r, 36, 26), new THREE.MeshStandardMaterial({ color: '#cfe0ff', roughness: 0.05, transparent: true, opacity: 0.2, depthWrite: false }));
    glass.position.set(0, 0.02, 0.02);
    const collar = solid([
      { geo: ring(r * 0.78, 0.045, Math.PI * 2, 40), color: '#eef0f6', at: [0, -r * 0.62, 0.02], rot: flat, as: 'cuero' },
      { geo: ball(0.045, 14, 10), color: '#f39486', at: [r * 0.8, -r * 0.55, 0.12] },
      { geo: cyl(0.012, 0.012, 0.16, 8), color: '#c3cadd', as: 'metal', at: [-r * 0.62, r * 0.88, 0], rot: [0, 0, 0.5] },
      { geo: ball(0.028, 12, 8), color: '#f3c46b', at: [-r * 0.66, r * 0.97, 0] },
    ]);
    g.add(glass, collar);
    return g;
  },
  'gafas-redondas': (f) => glasses(f, { r: 0.082, frame: '#454c70', tube: 0.01, tint: '#dfe8ff', opacity: 0.16 }),
  'gafas-sol': (f) => glasses(f, { r: 0.09, frame: '#2f3454', tube: 0.013, tint: '#343a63', opacity: 0.86, squash: 0.82 }),
  'gafas-piloto': (f) => glasses(f, { r: 0.094, frame: '#c08a4a', tube: 0.022, tint: '#9fd3e6', opacity: 0.4, as: 'metal', strap: '#7a5638' }),
  visor: (f) => {
    const g = new THREE.Group();
    const { rx, rz, cz } = outline(f);
    const edge = f.eyeX + 0.12 * (f.lens ?? 1), out = 1.1;
    const half = Math.asin(Math.min(0.95, edge / (rx * out)));
    const pane = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.16 * (f.lens ?? 1), 36, 1, true, -half, half * 2), new THREE.MeshStandardMaterial({ color: '#a98ae8', emissive: '#6f7cf5', emissiveIntensity: 0.55, roughness: 0.15, transparent: true, opacity: 0.88, side: THREE.DoubleSide }));
    pane.position.set(0, f.eyeY + 0.012, cz);
    pane.scale.set(rx * out, 1, rz * out);
    // Marco arriba y abajo, y un cierre a cada lado.
    const tall = 0.08 * (f.lens ?? 1);
    const edgeAt = (y: number): [number, number, number][] => Array.from({ length: 17 }, (_, i) => { const a = -half + (half * 2 * i) / 16; return [Math.sin(a) * rx * out, y, cz + Math.cos(a) * rz * out]; });
    const rims: Part[] = [-1, 1].map((s): Part => ({ geo: tube(edgeAt(f.eyeY + 0.012 + s * tall), 0.011, 40, 8), color: '#eef0f6', as: 'cuero' }));
    for (const s of [-1, 1]) rims.push({ geo: box(0.03, tall * 2 + 0.02, 0.05, 0.012), color: '#5d5487', at: [s * Math.sin(half) * rx * out, f.eyeY + 0.012, cz + Math.cos(half) * rz * out], rot: [0, s * half, 0], as: 'cuero' });
    g.add(pane, solid([...rims, { geo: band(f, edge * 0.94, f.eyeY + 0.012, 0.018), color: '#eef0f6', as: 'cuero' }]));
    return g;
  },
  panuelo: (f) => {
    const r = f.neckR;
    // Triángulo de tela con caída, pliegues y lunares.
    const cloth = reshape(new THREE.ConeGeometry(r * 0.86, r * 1.2, 3, 8, false), (p) => { p.z = p.z * 0.14 + 0.012 * Math.sin((p.x / r) * 7 + p.y * 9) * (0.5 - p.y / (r * 1.2)); });
    const dots = [[0, -0.12], [-0.3, 0.02], [0.3, 0.02], [0, 0.18], [-0.17, -0.02 - 0.12], [0.17, -0.14], [-0.42, 0.2], [0.42, 0.2]];
    return neck(f, [
      { geo: rough(new THREE.TorusGeometry(r, 0.036, 12, 56), 0.007, 22, 2), color: '#ebbf74', rot: flat, scale: [1, 1, 0.9], as: 'tela' },
      {
        geo: cloth, color: '#e9b866', color2: '#fbf1dc', as: 'tela',
        mix: (p) => (dots.some(([x, y]) => Math.hypot(p.x / r - x, p.y / r - y) < 0.07) ? 1 : 0),
        at: [0, -r * 0.42, r * 1.1 + (f.chest ?? 0)], rot: [Math.PI - 0.1 + f.neckTilt * 0.5, 0, 0],
      },
    ]);
  },
  collar: (f) =>
    neck(f, [
      { geo: ring(f.neckR, 0.024, Math.PI * 2, 48), color: '#7b95d6', rot: flat, scale: [1, 1, 1.3], as: 'cuero' },
      ...[-1, 1].map((s): Part => ({ geo: ring(f.neckR + 0.0235, 0.0025, Math.PI * 2, 64), color: '#dfe6f7', at: [0, s * 0.012, 0], rot: flat, as: 'tela' })),
      { geo: ring(0.016, 0.004, Math.PI * 2, 18), color: '#d8b36a', at: [0, -0.03, f.neckR + 0.024 + (f.chest ?? 0) * 0.6], rot: [0, Math.PI / 2, 0], as: 'metal' },
      { geo: lathe([[0.001, -0.007], [0.042, -0.007], [0.047, 0], [0.042, 0.007], [0.037, 0.004], [0.001, 0.004]], 32), color: '#e2bd70', at: [0, -0.075, f.neckR + 0.016 + (f.chest ?? 0)], rot: [Math.PI / 2 - 0.2, 0, 0], as: 'metal' },
      ...[[0, -0.081, 0.013], [-0.015, -0.064, 0.008], [0, -0.058, 0.0085], [0.015, -0.064, 0.008]].map(([x, y, q]): Part => ({ geo: ball(q, 12, 8), scale: [1, 1, 0.4], color: '#a9803c', at: [x, y, f.neckR + 0.022 + (f.chest ?? 0) - (y + 0.075) * 0.2], as: 'metal' })),
    ]),
  bufanda: (f) => {
    const r = f.neckR, z = f.chest ?? 0;
    const wrap = (dy: number, k: number, seed: number): Part => ({ geo: rough(new THREE.TorusGeometry(r * k, 0.043, 12, 60), 0.012, 12, seed), color: '#7fc0a8', color2: '#f0e9da', mix: (p) => (Math.sin(Math.atan2(p.y, p.x) * 9) > 0.78 ? 1 : 0), at: [0, dy, 0], rot: [Math.PI / 2 + dy * 1.2, 0, 0], scale: [1, 1, 0.95], as: 'punto' });
    const tail = (len: number): THREE.BufferGeometry => reshape(new THREE.BoxGeometry(0.1, len, 0.028, 5, 10, 2), (p) => { p.z += 0.012 * Math.sin(p.y * 24) + 0.006 * Math.cos(p.x * 60); });
    return neck(f, [
      wrap(0.03, 0.98, 3),
      wrap(-0.03, 1.03, 8),
      { geo: rough(ball(0.056, 20, 14), 0.008, 16, 5), color: '#74b69e', at: [r * 0.42, -0.02, r * 0.96 + z], as: 'punto' },
      ...[[0.44, 0.25, 0.35, 0.1], [0.3, 0.2, 0.15, -0.12]].flatMap(([x, len, yaw, roll], i): Part[] => [
        { geo: tail(len), color: '#7fc0a8', color2: '#f0e9da', mix: (p) => (p.y < -len * 0.18 && p.y > -len * 0.36 ? 1 : 0), at: [r * x, -0.03 - len / 2, r * 0.97 + z + i * 0.012], rot: [-0.2, yaw, roll], as: 'punto' },
        ...[-2, -1, 0, 1, 2].map((k): Part => ({ geo: cyl(0.006, 0.004, 0.04, 6), color: '#f0e9da', at: [r * x + k * 0.02 + roll * len * 0.45, -0.045 - len, r * 0.97 + z + i * 0.012 + len * 0.1 - k * 0.02 * yaw], rot: [-0.2, 0, roll], as: 'punto' })),
      ]),
    ]);
  },
  pajarita: (f) => {
    const wing = (s: number) => reshape(new THREE.BoxGeometry(2, 2, 2, 10, 8, 3), (p) => {
      const t = (p.x * s + 1) / 2; // 0 en el nudo, 1 en la punta
      const h = 0.022 + 0.046 * t ** 0.8;
      p.set(s * t * 0.105, p.y * h, p.z * (0.012 + 0.012 * Math.sin(t * Math.PI)) * (1 - 0.35 * p.y * p.y) + 0.006 * Math.cos(p.y * 7) * (1 - t));
    });
    return neck(f, [
      { geo: ring(f.neckR, 0.013, Math.PI * 2, 48), color: '#64518f', rot: flat, as: 'tela' },
      ...[-1, 1].map((s): Part => ({ geo: wing(s), color: '#8d78bf', color2: '#efe8f8', mix: (p) => (Math.hypot(((Math.abs(p.x) * 45) % 1) - 0.5, (((p.y + 1) * 45) % 1) - 0.5) < 0.24 ? 1 : 0), at: [s * 0.01, 0, f.neckR + 0.025], as: 'tela' })),
      { geo: box(0.036, 0.046, 0.04, 0.014), color: '#64518f', at: [0, 0, f.neckR + 0.032], as: 'tela' },
    ]);
  },
  auriculares: (f) => {
    const r = f.neckR;
    return neck(f, [
      { geo: ring(r * 1.02, 0.02, Math.PI * 1.25, 40), color: '#3a3f5c', rot: [Math.PI / 2, 0, -Math.PI * 0.125 + Math.PI], scale: [1, 1, 1.3], as: 'cuero' },
      ...[-1, 1].flatMap((s): Part[] => {
        const at: [number, number, number] = [s * r * 0.86, -0.01, r * 0.62], rot: [number, number, number] = [Math.PI / 2, 0, s * -0.55];
        return [
          { geo: cyl(0.066, 0.072, 0.05, 32), color: '#e39484', at, rot, as: 'cuero' },
          { geo: new THREE.TorusGeometry(0.052, 0.02, 12, 36).rotateX(Math.PI / 2).translate(0, -0.028, 0), color: '#3a3f5c', at, rot, as: 'cuero' },
          { geo: new THREE.TorusGeometry(0.066, 0.005, 8, 36).rotateX(Math.PI / 2).translate(0, 0.025, 0), color: '#e2bd70', at, rot, as: 'metal' },
          { geo: cyl(0.04, 0.046, 0.06, 28), color: '#3a3f5c', at, rot, as: 'tela' },
        ];
      }),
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
