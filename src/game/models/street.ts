// Modelos del barrio: casas, tiendas, árboles y mobiliario de la calle. Con las mismas piezas y
// acabados que los muebles, para que dentro y fuera sean el mismo mundo. Todo apoya en y = 0 y
// mira hacia +z. Cada objeto repetido se construye una vez y la escena lo copia (InstancedMesh).
import * as THREE from 'three';
import type { House, PropKind } from '../../core/game/catalog/neighbourhood';
import { ball, box, capsule, cone, cyl, lathe, leaf, noise3, reshape, ring, rough, seeded, soft, tube, type Part } from './build';
import { furniture } from './furniture';

type V3 = [number, number, number];
const flat: V3 = [Math.PI / 2, 0, 0];
const WOOD = '#b98a5e', WOOD_DARK = '#8a6245', CREAM = '#f1ece2', IRON = '#46505a', STONE = '#b9b3a8';
const GOLDEN = 2.39996;
const yxz = (x: number, y: number, z = 0): V3 => {
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')));
  return [e.x, e.y, e.z];
};
const at = (parts: Part[], x: number, y: number, z: number, k = 1): Part[] =>
  parts.map((p) => ({ ...p, at: [(p.at?.[0] ?? 0) * k + x, (p.at?.[1] ?? 0) * k + y, (p.at?.[2] ?? 0) * k + z], scale: typeof p.scale === 'object' ? (p.scale.map((v) => v * k) as V3) : (p.scale ?? 1) * k }));

// --- Plantas ------------------------------------------------------------------------------

/** Copa: masas irregulares cubiertas de hojas sueltas, más clara donde da la luz. */
function crown(blobs: [number, number, number, number][], low: string, high: string, leaves: number, seed: number, size = 0.24): Part[] {
  const rnd = seeded(seed);
  const top = Math.max(...blobs.map(([, y, , r]) => y + r)), bottom = Math.min(...blobs.map(([, y, , r]) => y - r));
  const lit = (y: number) => (y - bottom) / (top - bottom);
  const parts: Part[] = blobs.map(([x, y, z, r], i) => ({
    geo: rough(rough(ball(r, 24, 17), r * 0.17, 2.4 / r, i + seed), r * 0.07, 7 / r, i + seed + 3), color: low, color2: high, as: 'hoja', at: [x, y, z],
    mix: (p) => lit(y + p.y) * 0.85 + (noise3(p.x * 6, p.y * 6, p.z * 6, i) - 0.5) * 0.7,
  }));
  for (let i = 0; i < leaves; i++) {
    const [x, y, z, r] = blobs[i % blobs.length];
    const v = 0.998 - 1.75 * rnd(), a = rnd() * Math.PI * 2, h = Math.sqrt(1 - v * v);
    const w = lit(y + v * r);
    parts.push({
      geo: leaf(size * (0.8 + rnd() * 0.5), size * 0.55, { bend: 0.5, seg: 2, cross: 2 }), color: low, color2: high, as: 'hoja', mix: () => w * 0.9 + (rnd() - 0.45) * 0.05 + (i % 3) * 0.08,
      at: [x + Math.sin(a) * h * r * 0.97, y + v * r * 0.97, z + Math.cos(a) * h * r * 0.97], rot: yxz(-v * 1.1 + 0.35 + rnd() * 0.5, a + (rnd() - 0.5) * 1.2),
    });
  }
  return parts;
}
const trunk = (h: number, r: number, branches: V3[]): Part[] => [
  { geo: reshape(lathe([[0.001, 0], [r * 1.9, 0], [r * 1.35, h * 0.07], [r * 1.05, h * 0.2], [r * 0.86, h * 0.7], [r * 0.7, h], [0.001, h]], 22), (p) => { const k = 1 + 0.13 * Math.sin(Math.atan2(p.z, p.x) * 7 + p.y * 1.5) * (0.4 + 0.6 * Math.max(0, 1 - p.y)); p.x = p.x * k + 0.05 * Math.sin(p.y * 1.7); p.z *= k; }), color: '#7d6049', color2: '#a08264', mix: (p) => noise3(p.x * 14, p.y * 3, p.z * 14, 2), as: 'madera' },
  ...branches.map((b): Part => ({ geo: tube([[0.04, h * 0.72, 0], [b[0] * 0.45, h * 0.72 + (b[1] - h * 0.72) * 0.6, b[2] * 0.45], b], r * 0.42, 8, 7), color: '#7d6049', as: 'madera' })),
];
const flowerBed = (n: number, R: number, seed: number, colors: string[]): Part[] => {
  const rnd = seeded(seed);
  return Array.from({ length: n }, (_, i) => {
    const r = R * Math.sqrt((i + 0.5) / n), a = i * GOLDEN, h = 0.15 + rnd() * 0.15, x = Math.sin(a) * r, z = Math.cos(a) * r;
    const c = colors[Math.floor(rnd() * colors.length)];
    return [
      { geo: cyl(0.006, 0.008, h, 5), color: '#5f8f55', as: 'hoja', at: [x, h / 2, z] } as Part,
      { geo: leaf(0.17, 0.075, { bend: 0.5, seg: 3, cross: 2 }), color: '#5f9a5c', color2: '#93c07c', as: 'hoja', at: [x, 0.02, z], rot: yxz(-0.8, a * 2) } as Part,
      ...[0, 1, 2, 3, 4].map((k): Part => ({ geo: leaf(0.082, 0.068, { bend: -0.3, seg: 2, cross: 2 }), color: c, color2: '#fff4e6', mix: (p) => p.z * 7, as: 'hoja', at: [x, h, z], rot: yxz(-0.35, k * 1.257 + a) })),
      { geo: ball(0.02, 7, 5), color: '#ecc566', as: 'miga', at: [x, h + 0.012, z] } as Part,
    ];
  }).flat();
};
const PETALS = ['#e39484', '#f1cfa0', '#c9a5d6', '#f5efe4', '#e9b7c0'];

// --- Mobiliario ------------------------------------------------------------------------------

const slats = (n: number, w: number, y: (i: number) => V3, rot: V3, color = WOOD): Part[] => Array.from({ length: n }, (_, i): Part => ({ geo: box(w, 0.045, 0.1, 0.014, 2), color, as: 'madera', at: y(i), rot }));
/** Toldo a rayas con el borde ondulado. */
export const awning = (w: number, d: number, a: string, b: string): Part[] => {
  const n = Math.round(w / 0.3);
  return Array.from({ length: n }, (_, i) => {
    const x = -w / 2 + (i + 0.5) * (w / n), c = i % 2 ? a : b;
    return [
      { geo: box(w / n, 0.03, d, 0.006, 1), color: c, as: 'tela', at: [x, -d * 0.2, d / 2], rot: [0.42, 0, 0] } as Part,
      { geo: cyl(w / n / 2, w / n / 2, 0.022, 14), color: c, as: 'tela', at: [x, -d * 0.42 - 0.07, d * 0.955], rot: flat, scale: [1, 1, 1.25] } as Part,
    ];
  }).flat();
};
const terraceChair = (a: number): Part[] => {
  const [s, c] = [Math.sin(a), Math.cos(a)], x = s * 0.72, z = c * 0.72;
  return [
    { geo: cyl(0.2, 0.19, 0.035, 20), color: '#c98877', as: 'madera', at: [x, 0.42, z] },
    ...[0, 1, 2, 3].map((k): Part => ({ geo: cyl(0.012, 0.014, 0.42, 7), color: IRON, as: 'metal', at: [x + Math.sin(k * 1.57 + 0.78 + a) * 0.15, 0.21, z + Math.cos(k * 1.57 + 0.78 + a) * 0.15] })),
    { geo: ring(0.19, 0.013, Math.PI, 16), color: IRON, as: 'metal', at: [x + s * 0.17, 0.46, z + c * 0.17], rot: yxz(0.1, a), scale: [1, 1.6, 1] },
  ];
};

export const PROPS: Record<Exclude<PropKind, 'estanque' | 'pelota'>, (rnd?: () => number) => Part[]> = {
  arbol: () => [
    ...trunk(2.3, 0.2, [[0.75, 2.7, 0.2], [-0.7, 2.8, -0.2], [0.1, 3, -0.6]]),
    ...crown([[0, 3.5, 0, 1.15], [0.95, 3.05, 0.25, 0.85], [-0.95, 3.15, -0.15, 0.9], [0.2, 2.95, 0.9, 0.8], [-0.1, 3.05, -0.95, 0.82], [0.3, 4.25, 0.1, 0.8]], '#557f4d', '#a3c57a', 560, 3, 0.27),
  ],
  'arbol-flor': () => [
    ...trunk(1.9, 0.15, [[0.6, 2.3, 0.2], [-0.6, 2.35, 0.1], [0, 2.5, -0.5]]),
    ...crown([[0, 2.95, 0, 0.95], [0.75, 2.6, 0.2, 0.7], [-0.75, 2.65, 0.1, 0.72], [0.1, 2.5, 0.7, 0.66], [0, 2.6, -0.75, 0.68]], '#c98d94', '#f7dcd8', 520, 8, 0.19),
  ],
  pino: () => [
    ...trunk(1.2, 0.17, []),
    ...[0, 1, 2, 3, 4].flatMap((i): Part[] => {
      const r = 1.25 - i * 0.23, y = 1.05 + i * 0.62;
      return [
        { geo: reshape(new THREE.ConeGeometry(r, 1.05, 32, 3), (p) => { const k = 1 + 0.09 * Math.sin(Math.atan2(p.z, p.x) * 9 + i * 2) * (0.5 - p.y); p.x *= k; p.z *= k; p.y -= Math.hypot(p.x, p.z) * 0.12; }), color: '#466b50', color2: '#83a878', mix: (p) => (0.55 - p.y) * 0.5 + (noise3(p.x * 7, p.y * 7, p.z * 7, i) - 0.4), as: 'hoja', at: [0, y + 0.4, 0] },
        ...Array.from({ length: 22 }, (_, k): Part => { const a = (k / 22) * Math.PI * 2 + i; return { geo: leaf(0.3, 0.13, { bend: 0.5, seg: 2, cross: 2 }), color: '#527a58', color2: '#93b684', mix: () => 0.25 + (k % 3) * 0.25, as: 'hoja', at: [Math.sin(a) * r * 0.84, y - 0.02, Math.cos(a) * r * 0.84], rot: yxz(0.35, a) }; }),
      ];
    }),
  ],
  seto: (rnd = seeded(5)) => [
    { geo: rough(soft(1.24, 0.82, 0.66, 0.2, 0.04, 14), 0.045, 5, 4), color: '#4f7d50', color2: '#93b974', mix: (p) => (p.y + 0.41) * 0.8 + (noise3(p.x * 12, p.y * 12, p.z * 12) - 0.5) * 0.6, as: 'hoja', at: [0, 0.4, 0] },
    ...Array.from({ length: 100 }, (_, i): Part => {
      const s = i % 2 ? 1 : -1, top = i % 3 === 0;
      return { geo: leaf(0.11, 0.075, { bend: 0.4, seg: 2, cross: 2 }), color: '#5c8c56', color2: '#a6c984', mix: () => (i % 5) / 5, as: 'hoja', at: [(rnd() - 0.5) * 1.15, top ? 0.82 : 0.12 + rnd() * 0.64, top ? (rnd() - 0.5) * 0.56 : s * 0.34], rot: yxz(top ? -0.9 : 0.3, top ? rnd() * 6 : (s > 0 ? 0 : Math.PI) + rnd() - 0.5) };
    }),
  ],
  farola: () => [
    { geo: lathe([[0.001, 0], [0.14, 0], [0.13, 0.08], [0.07, 0.14], [0.055, 0.5], [0.038, 0.56], [0.034, 2.7], [0.05, 2.74], [0.001, 2.76]], 20), color: IRON, as: 'metal' },
    { geo: tube([[0, 2.68, 0], [0, 2.95, 0.05], [0, 3.02, 0.25], [0, 2.94, 0.42]], 0.022, 14, 8), color: IRON, as: 'metal' },
    { geo: lathe([[0.03, 0.26], [0.1, 0.22], [0.2, 0.05], [0.21, 0.02], [0.18, 0.02], [0.02, 0.2]].reverse() as [number, number][], 24), color: IRON, as: 'metal', at: [0, 2.7, 0.42] },
    ...[-1, 1].flatMap((s) => at([
      { geo: lathe([[0.001, -0.17], [0.09, -0.15], [0.16, -0.06], [0.18, 0.02], [0.001, 0.02]], 18), color: '#a87b52', as: 'punto' },
      { geo: rough(ball(0.18, 14, 9), 0.03, 8, 3), color: '#5f9058', color2: '#9cc37e', as: 'hoja', at: [0, 0.03, 0], scale: [1, 0.5, 1] },
      ...at(flowerBed(9, 0.17, 4, PETALS).filter((_, i) => i % 8 > 1), 0, -0.06, 0),
      ...Array.from({ length: 9 }, (_, i): Part => ({ geo: leaf(0.13, 0.08, { bend: 0.6, seg: 2, cross: 2 }), color: '#5f9058', color2: '#a6c984', mix: () => (i % 3) / 3, as: 'hoja', at: [Math.sin(i * 0.7) * 0.16, 0.02 - (i % 3) * 0.07, Math.cos(i * 0.7) * 0.16], rot: yxz(1.1, i * 0.7) })),
    ], s * 0.27, 2.08, 0)),
    { geo: box(0.62, 0.025, 0.025, 0.01), color: IRON, as: 'metal', at: [0, 2.32, 0] },
  ],
  banco: () => [
    ...slats(4, 1.5, (i) => [0, 0.44 + (i === 0 ? 0.0 : 0.012), 0.2 - i * 0.12], [0.03, 0, 0]),
    ...slats(3, 1.5, (i) => [0, 0.6 + i * 0.13, -0.24 - i * 0.035], [Math.PI / 2 - 0.25, 0, 0]),
    ...[-1, 1].flatMap((s): Part[] => [
      { geo: tube([[s * 0.62, 0, 0.27], [s * 0.62, 0.3, 0.22], [s * 0.62, 0.42, 0], [s * 0.62, 0.4, -0.18], [s * 0.62, 0.92, -0.33]], 0.024, 18, 8), color: IRON, as: 'metal' },
      { geo: tube([[s * 0.62, 0, -0.32], [s * 0.62, 0.22, -0.24], [s * 0.62, 0.41, -0.16]], 0.024, 10, 8), color: IRON, as: 'metal' },
      { geo: tube([[s * 0.66, 0.44, 0.22], [s * 0.68, 0.64, 0.2], [s * 0.68, 0.68, 0], [s * 0.66, 0.66, -0.26]], 0.02, 14, 8), color: IRON, as: 'metal' },
    ]),
  ],
  buzon: () => [
    { geo: cyl(0.035, 0.045, 0.78, 12), color: WOOD_DARK, as: 'madera', at: [0, 0.39, 0] },
    { geo: reshape(new THREE.CylinderGeometry(0.17, 0.17, 0.46, 28, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), () => undefined), color: '#d58572', as: 'cuero', at: [0, 0.92, 0] },
    { geo: box(0.34, 0.16, 0.46, 0.02), color: '#d58572', as: 'cuero', at: [0, 0.86, 0] },
    { geo: box(0.24, 0.16, 0.02, 0.01), color: CREAM, as: 'cuero', at: [0, 0.89, 0.232] },
    { geo: ball(0.016, 10, 8), color: '#d9b25f', as: 'metal', at: [0, 0.95, 0.25] },
    { geo: box(0.02, 0.2, 0.05, 0.008), color: '#ebc074', as: 'cuero', at: [0.185, 1.02, 0.08] },
    ...at(flowerBed(8, 0.17, 6, PETALS), 0.05, 0, 0.14, 0.9),
  ],
  papelera: () => [
    { geo: lathe([[0.001, 0], [0.2, 0], [0.24, 0.62], [0.22, 0.62], [0.19, 0.05], [0.001, 0.05]], 28), color: '#5f7d68', as: 'cuero' },
    ...Array.from({ length: 14 }, (_, i): Part => ({ geo: box(0.055, 0.56, 0.018, 0.006, 1), color: WOOD, as: 'madera', at: [Math.sin(i * 0.4488) * 0.232, 0.31, Math.cos(i * 0.4488) * 0.232], rot: yxz(0.06, i * 0.4488) })),
    { geo: ring(0.24, 0.02, Math.PI * 2, 28), color: IRON, as: 'metal', at: [0, 0.62, 0], rot: flat },
  ],
  maceta: () => [
    { geo: lathe([[0.001, 0], [0.2, 0], [0.24, 0.05], [0.27, 0.36], [0.31, 0.38], [0.31, 0.46], [0.27, 0.46], [0.25, 0.38], [0.001, 0.38]], 32), color: '#c98a6e', as: 'barro' },
    { geo: rough(ball(0.27, 20, 12), 0.03, 7, 2), color: '#5b8c55', color2: '#9dc37f', as: 'hoja', at: [0, 0.48, 0], scale: [1, 0.55, 1] },
    ...at(flowerBed(20, 0.26, 9, PETALS), 0, 0.42, 0, 1.05),
  ],
  bici: () => {
    const wheel = (z: number): Part[] => [
      { geo: new THREE.TorusGeometry(0.33, 0.024, 10, 40).rotateY(Math.PI / 2), color: '#3b3f46', as: 'cuero', at: [0, 0.35, z] },
      ...Array.from({ length: 7 }, (_, i): Part => ({ geo: cyl(0.0035, 0.0035, 0.64, 5), color: '#cfd3d8', as: 'metal', at: [0, 0.35, z], rot: [(i / 7) * Math.PI, 0, 0] })),
      { geo: cyl(0.03, 0.03, 0.07, 12), color: '#cfd3d8', as: 'metal', at: [0, 0.35, z], rot: [0, 0, Math.PI / 2] },
    ];
    const bar = (a: V3, b: V3, r = 0.018, c = '#7f9ad8'): Part => ({ geo: tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], r, 6, 8), color: c, as: 'cuero' });
    return [
      ...wheel(-0.52), ...wheel(0.52),
      bar([0, 0.35, -0.52], [0, 0.4, -0.08]), bar([0, 0.4, -0.08], [0, 0.82, 0.38]), bar([0, 0.4, -0.08], [0, 0.86, -0.22]), bar([0, 0.35, -0.52], [0, 0.78, -0.2]), bar([0, 0.78, -0.2], [0, 0.82, 0.38]), bar([0, 0.98, 0.36], [0, 0.35, 0.52]),
      { geo: tube([[-0.24, 0.98, 0.22], [-0.2, 1, 0.34], [0, 0.98, 0.38], [0.2, 1, 0.34], [0.24, 0.98, 0.22]], 0.015, 18, 8), color: '#cfd3d8', as: 'metal' },
      { geo: soft(0.16, 0.07, 0.28, 0.035, 0.01, 7), color: WOOD_DARK, as: 'cuero', at: [0, 0.9, -0.24] },
      { geo: soft(0.34, 0.24, 0.26, 0.04, 0.005, 6), color: '#c9a067', as: 'tela', at: [0, 0.84, 0.6] },
      ...at(flowerBed(10, 0.12, 3, PETALS), 0, 0.9, 0.6),
    ];
  },
  'mesa-terraza': () => [
    { geo: lathe([[0.001, 0], [0.2, 0], [0.21, 0.02], [0.03, 0.05], [0.025, 0.66], [0.001, 0.66]], 24), color: IRON, as: 'metal' },
    { geo: lathe([[0.001, 0], [0.4, 0], [0.42, 0.018], [0.4, 0.036], [0.001, 0.036]], 36), color: CREAM, as: 'ceramica', at: [0, 0.66, 0] },
    ...terraceChair(1.4), ...terraceChair(4.6),
    { geo: lathe([[0.001, 0], [0.035, 0], [0.045, 0.07], [0.038, 0.07], [0.001, 0.02]], 18), color: '#7dbda3', as: 'ceramica', at: [0.12, 0.7, 0.08] },
    ...at(flowerBed(4, 0.025, 12, PETALS), 0.12, 0.7, 0.08, 0.7),
    { geo: cyl(0.02, 0.02, 2.05, 10), color: WOOD, as: 'madera', at: [0, 1.4, 0] },
    // Sombrilla de gajos
    ...Array.from({ length: 8 }, (_, i): Part => ({ geo: reshape(new THREE.ConeGeometry(1.15, 0.42, 6, 3, true, (i / 8) * Math.PI * 2, Math.PI / 4), (p) => { p.y -= Math.hypot(p.x, p.z) ** 2 * 0.1; }), color: i % 2 ? '#e8a595' : CREAM, as: 'tela', at: [0, 2.3, 0] })),
    ...Array.from({ length: 8 }, (_, i): Part => ({ geo: reshape(new THREE.ConeGeometry(1.13, 0.41, 6, 3, true, (i / 8) * Math.PI * 2, Math.PI / 4), (p) => { p.y -= Math.hypot(p.x, p.z) ** 2 * 0.1; }).scale(-1, 1, 1), color: '#e9d8c8', as: 'tela', at: [0, 2.28, 0] })),
    { geo: ball(0.035, 12, 8), color: WOOD_DARK, as: 'madera', at: [0, 2.51, 0] },
  ],
  cartel: () => [
    { geo: cyl(0.045, 0.055, 1.5, 12), color: WOOD_DARK, as: 'madera', at: [0, 0.75, 0] },
    ...[[1.26, 0.25, CREAM], [0.98, -0.4, '#c9d9c4']].map(([y, r, c]): Part => { const g = new THREE.Shape(); g.moveTo(-0.3, -0.1); g.lineTo(0.3, -0.1); g.lineTo(0.42, 0); g.lineTo(0.3, 0.1); g.lineTo(-0.3, 0.1); return { geo: new THREE.ExtrudeGeometry(g, { depth: 0.03, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }), color: c as string, as: 'madera', at: [0, y as number, 0.04], rot: [0, r as number, 0] }; }),
    ...at([{ geo: ball(0.04, 10, 7), color: '#6b9a63', as: 'hoja' }, { geo: cyl(0.01, 0.012, 0.07, 6), color: WOOD_DARK, as: 'madera', at: [0, -0.05, 0] }], 0.02, 1.27, 0.1),
  ],
  fuente: () => [
    { geo: lathe([[0.001, 0], [1.66, 0], [1.7, 0.06], [1.6, 0.12], [1.56, 0.34], [1.68, 0.4], [1.7, 0.47], [1.62, 0.5], [1.42, 0.48], [1.38, 0.4], [1.36, 0.14], [0.001, 0.12]], 64), color: '#cfc7b8', as: 'barro' },
    { geo: lathe([[0.001, 0.1], [0.34, 0.1], [0.3, 0.2], [0.16, 0.34], [0.13, 0.8], [0.2, 0.9], [0.62, 1.02], [0.7, 1.12], [0.66, 1.15], [0.4, 1.06], [0.13, 1.04], [0.09, 1.34], [0.15, 1.42], [0.3, 1.5], [0.31, 1.55], [0.1, 1.5], [0.001, 1.52]], 44), color: '#cfc7b8', as: 'barro' },
    ...Array.from({ length: 16 }, (_, i): Part => ({ geo: soft(0.5, 0.05, 0.24, 0.02, 0, 5), color: i % 2 ? '#bfb6a5' : '#cbc3b3', as: 'barro', at: [Math.sin((i / 16) * Math.PI * 2) * 1.9, 0.015, Math.cos((i / 16) * Math.PI * 2) * 1.9], rot: [0, (i / 16) * Math.PI * 2, 0] })),
  ],
  arenero: () => [
    { geo: rough(new THREE.CylinderGeometry(1.35, 1.35, 0.1, 40, 3), 0.03, 3, 3), color: '#ecd8ad', as: 'tierra', at: [0, 0.0, 0] },
    ...[[0.7, -0.5, 0.35], [-0.75, 0.35, 0.28]].map(([x, z, r]): Part => ({ geo: rough(ball(r, 20, 12), 0.03, 6, 2), color: '#ecd8ad', as: 'tierra', at: [x, 0.03, z], scale: [1, 0.45, 1] })),
    ...Array.from({ length: 18 }, (_, i): Part => ({ geo: rough(cyl(0.085, 0.085, 0.24 + (i % 3) * 0.03, 12), 0.01, 8, i), color: '#a77b54', color2: '#d3b088', mix: (p) => (p.y > 0.11 ? 1 : 0), as: 'madera', at: [Math.sin(i * 0.349) * 1.42, 0.07, Math.cos(i * 0.349) * 1.42] })).filter((_, i) => i !== 0 && i !== 17 && i !== 1),
    { geo: lathe([[0.001, 0], [0.09, 0], [0.12, 0.17], [0.11, 0.17], [0.08, 0.02], [0.001, 0.02]], 22), color: '#7f9ad8', as: 'cuero', at: [0.55, 0.05, 0.6], rot: [0, 0, 0.25] },
    { geo: capsule(0.012, 0.16), color: '#e39484', as: 'cuero', at: [0.2, 0.09, 0.75], rot: [0, 0.5, 1.4] },
    { geo: soft(0.09, 0.02, 0.12, 0.01, 0, 4), color: '#e39484', as: 'cuero', at: [0.31, 0.075, 0.7], rot: [0, 0.5, 0] },
  ],
  hojas: () => [
    { geo: rough(ball(0.95, 26, 12), 0.08, 4, 6), color: '#c98a4e', color2: '#e2b26a', as: 'miga', scale: [1, 0.2, 1] },
    ...Array.from({ length: 190 }, (_, i): Part => {
      const rnd = seeded(i * 37 + 11), r = 1.25 * Math.sqrt((i + 0.5) / 190), a = i * GOLDEN;
      return { geo: leaf(0.17, 0.12, { bend: 0.35 * (rnd() - 0.3), seg: 3, cross: 2 }), color: ['#d58b45', '#e5b45c', '#b8623f', '#c99a55', '#a9a25a'][i % 5], as: 'hoja', at: [Math.sin(a) * r, 0.02 + 0.19 * Math.sqrt(Math.max(0, 1 - (r / 0.98) ** 2)), Math.cos(a) * r], rot: yxz((rnd() - 0.5) * 0.9, rnd() * 6) };
    }),
  ],
  parterre: () => [
    { geo: rough(ball(1, 28, 10), 0.03, 5, 3), color: '#6b5040', as: 'tierra', scale: [1, 0.07, 1] },
    ...Array.from({ length: 22 }, (_, i): Part => ({ geo: rough(ball(0.1, 10, 7), 0.025, 9, i), color: ['#c4bdb0', '#aca69b', '#d6cfc2'][i % 3], as: 'barro', at: [Math.sin(i * 0.2856) * 1.02, 0.03, Math.cos(i * 0.2856) * 1.02], scale: [1.1, 0.7, 0.9] })),
    ...at(flowerBed(64, 0.84, 5, PETALS), 0, 0.03, 0, 1.15),
  ],
  quiosco: () => [
    { geo: cyl(1.15, 1.18, 0.12, 6), color: STONE, as: 'barro', at: [0, 0.06, 0] },
    { geo: cyl(1.05, 1.05, 0.95, 6), color: '#7f9f8a', as: 'madera', at: [0, 0.59, 0] },
    { geo: cyl(1.17, 1.17, 0.06, 6), color: WOOD, as: 'madera', at: [0, 1.09, 0] },
    ...Array.from({ length: 6 }, (_, i): Part => ({ geo: box(0.09, 1.3, 0.09, 0.02), color: '#6a8a75', as: 'madera', at: [Math.sin((i * Math.PI) / 3) * 1.0, 1.72, Math.cos((i * Math.PI) / 3) * 1.0] })),
    { geo: cyl(0.55, 0.55, 1.2, 6), color: '#3f4d46', as: 'madera', at: [0, 1.7, 0] },
    { geo: reshape(new THREE.ConeGeometry(1.5, 0.75, 6, 5), (p) => { p.y -= 0.18 * Math.sin(Math.min(1, Math.hypot(p.x, p.z) / 1.5) * Math.PI); }), color: '#8a5f54', color2: '#b98774', as: 'madera', at: [0, 2.72, 0] },
    { geo: ball(0.09, 14, 10), color: '#d9b25f', as: 'metal', at: [0, 3.13, 0] },
    ...Array.from({ length: 12 }, (_, i): Part => { const a = Math.floor(i / 4) * (Math.PI / 3) + Math.PI / 6, u = ((i % 4) - 1.5) * 0.22; return { geo: box(0.18, 0.25, 0.02, 0.005, 1), color: ['#e39484', '#7f9ad8', '#ebc074', '#f1ece2', '#a592cf'][(i * 3) % 5], as: 'papel', at: [Math.sin(a) * 1.0 + Math.cos(a) * u, 1.24, Math.cos(a) * 1.0 - Math.sin(a) * u], rot: yxz(-0.3, a) }; }),
  ],
  roca: () => [
    { geo: rough(ball(0.46, 22, 15), 0.16, 2.6, 5), color: '#a29c93', color2: '#8ba077', mix: (p, n) => (n.y > 0.35 ? (noise3(p.x * 6, p.y * 6, p.z * 6) - 0.3) * 1.6 : 0), as: 'barro', at: [0, 0.18, 0], scale: [1.15, 0.8, 0.95] },
    { geo: rough(ball(0.2, 14, 10), 0.06, 5, 9), color: '#b0aaa0', as: 'barro', at: [0.48, 0.07, 0.2] },
  ],
  puestoflores: () => [
    ...[0, 1].flatMap((k): Part[] => [
      { geo: box(1.3, 0.06, 0.36, 0.015), color: WOOD, as: 'madera', at: [0, 0.3 + k * 0.3, 0.14 - k * 0.34] },
      ...[-1, 1].map((s): Part => ({ geo: box(0.06, 0.3 + k * 0.3, 0.3, 0.012), color: WOOD_DARK, as: 'madera', at: [s * 0.55, (0.3 + k * 0.3) / 2, 0.14 - k * 0.34] })),
      ...[-0.42, 0, 0.42].flatMap((x, i) => at([
        { geo: lathe([[0.001, 0], [0.1, 0], [0.13, 0.2], [0.12, 0.2], [0.1, 0.16], [0.001, 0.16]], 20), color: ['#c3cad0', '#8fb3a2', '#d8a58f'][(i + k) % 3], as: 'metal' } as Part,
        ...at(flowerBed(13, 0.12, i + k * 5 + 2, [PETALS[(i + k * 2) % 5], PETALS[(i + k * 2) % 5], '#f5efe4']), 0, 0.12, 0),
      ], x, 0.33 + k * 0.3, 0.14 - k * 0.34)),
    ]),
  ],
  pizarra: () => [-1, 1].flatMap((s): Part[] => [
    { geo: box(0.5, 0.78, 0.035, 0.012), color: WOOD, as: 'madera', at: [0, 0.4, s * 0.13], rot: [-s * 0.28, 0, 0] },
    { geo: box(0.41, 0.62, 0.012, 0.004, 1), color: '#3c4a45', as: 'papel', at: [0, 0.41, s * 0.148], rot: [-s * 0.28, 0, 0] },
    ...[0.18, 0.09, 0, -0.1].map((y, i): Part => ({ geo: box([0.24, 0.3, 0.2, 0.27][i], 0.014, 0.006, 0.002, 1), color: '#f1ece2', as: 'papel', at: [0, 0.42 + y, s * (0.156 - y * 0.28)], rot: [-s * 0.28, 0, 0] })),
  ]),
  tocon: () => [
    { geo: rough(new THREE.CylinderGeometry(0.33, 0.42, 0.42, 28, 4), 0.03, 6, 2), color: '#86674d', color2: '#d9b98c', mix: (p) => (p.y > 0.19 ? 0.6 + 0.4 * Math.sin(Math.hypot(p.x, p.z) * 95) : 0), as: 'madera', at: [0, 0.2, 0] },
    ...[0, 1, 2].map((i): Part => ({ geo: lathe([[0.02, 0], [0.025, 0.09], [0.075, 0.1], [0.06, 0.14], [0.001, 0.165]], 16), color: '#efe3cf', color2: '#cf7f6a', mix: (p) => (p.y > 0.098 ? 1 : 0), as: 'cuero', at: [0.4 + (i % 2) * 0.1, 0, 0.1 + i * 0.12], scale: 1 - i * 0.18 })),
  ],
};
/** Bombilla de la farola, aparte para poder encenderla. */
export const lampGlow = (): Part[] => [{ geo: ball(0.1, 16, 10), color: '#fff0cf', at: [0, 2.76, 0.42], scale: [1, 0.8, 1] }];
export const ballModel = () => furniture('pelota-rayas');

// --- Casas ------------------------------------------------------------------------------------

const DEEP = 3;
const windowAt = (x: number, y: number, w: number, h: number, frame: string, o: { shutters?: string; box?: boolean; bars?: [number, number] } = {}): { parts: Part[]; glass: Part[] } => {
  const [bx, by] = o.bars ?? [1, 1];
  return {
    parts: [
      ...[-1, 1].map((s): Part => ({ geo: box(0.09, h + 0.18, 0.14, 0.02), color: frame, as: 'madera', at: [x + s * (w / 2 + 0.04), y, 0.02] })),
      ...[-1, 1].map((s): Part => ({ geo: box(w + 0.16, 0.09, 0.14, 0.02), color: frame, as: 'madera', at: [x, y + s * (h / 2 + 0.04), 0.02] })),
      { geo: box(w + 0.34, 0.07, 0.24, 0.02), color: frame, as: 'madera', at: [x, y - h / 2 - 0.1, 0.07] },
      ...Array.from({ length: bx }, (_, i): Part => ({ geo: box(0.04, h, 0.06, 0.01, 1), color: frame, as: 'madera', at: [x + ((i + 1) / (bx + 1) - 0.5) * w, y, 0.03] })),
      ...Array.from({ length: by }, (_, i): Part => ({ geo: box(w, 0.04, 0.06, 0.01, 1), color: frame, as: 'madera', at: [x, y + ((i + 1) / (by + 1) - 0.5) * h, 0.03] })),
      ...(o.shutters ? [-1, 1].flatMap((s): Part[] => [
        { geo: box(w * 0.46, h + 0.12, 0.05, 0.015), color: o.shutters!, as: 'madera', at: [x + s * (w * 0.73 + 0.11), y, 0.05] },
        ...Array.from({ length: 6 }, (_, i): Part => ({ geo: box(w * 0.36, 0.035, 0.03, 0.01, 1), color: o.shutters!, as: 'madera', at: [x + s * (w * 0.73 + 0.11), y + (i - 2.5) * (h / 6.4), 0.08], rot: [0.4, 0, 0] })),
      ]) : []),
      ...(o.box ? [
        { geo: box(w + 0.1, 0.18, 0.22, 0.02), color: WOOD, as: 'madera', at: [x, y - h / 2 - 0.2, 0.17] } as Part,
        ...[-0.32, 0, 0.32].flatMap((k, i) => at(flowerBed(9, 0.13, i + Math.round(x * 3) + 20, PETALS), x + k * w, y - h / 2 - 0.13, 0.18)),
      ] : []),
    ],
    glass: [{ geo: box(w, h, 0.02, 0.004, 1), color: '#a9c6d6', color2: '#dbe9ee', mix: (p) => (Math.abs(((p.x + p.y * 0.8) / w + 5) % 1 - 0.5) < 0.12 ? 1 : 0.2), at: [x, y, 0] }],
  };
};
/** Casa con el frente en z = 0. `glass` va aparte: de noche se ilumina. */
export function house(h: House): { parts: Part[]; glass: Part[] } {
  const parts: Part[] = [], glass: Part[] = [];
  const add = (w: { parts: Part[]; glass: Part[] }) => {
    parts.push(...w.parts);
    glass.push(...w.glass);
  };
  const { w } = h, shop = h.kind !== 'casa';
  parts.push(
    { geo: box(w, h.h, DEEP, 0.05, 2), color: h.wall, as: 'papel', at: [0, h.h / 2, -DEEP / 2] },
    { geo: box(w + 0.1, 0.34, DEEP + 0.1, 0.03, 2), color: STONE, as: 'barro', at: [0, 0.17, -DEEP / 2] },
    { geo: box(w + 0.12, 0.14, DEEP + 0.12, 0.03, 2), color: CREAM, as: 'madera', at: [0, h.h - 0.05, -DEEP / 2] },
  );
  // Tejado de hileras de tejas, a dos aguas
  const run = DEEP / 2 + 0.3, slope = 0.72, len = run / Math.cos(slope), rows = 7;
  for (const s of [1, -1]) for (let i = 0; i < (s > 0 ? rows : 1); i++) {
    const t = s > 0 ? (i + 0.5) / rows : 0.5, long = s > 0 ? (len / rows) * 1.25 : len;
    const y = h.h + (1 - t) * run * Math.tan(slope), z = -DEEP / 2 + s * t * run;
    parts.push({ geo: box(w + 0.5, 0.07, long, 0.02, 1), color: h.roof, color2: '#d8b7a0', mix: (p) => (noise3(Math.floor(p.x / 0.28) * 3.1, i * 2.7, s, 5) - 0.35) * 0.5 - (Math.abs((((p.x / 0.28) % 1) + 1) % 1 - 0.5) > 0.42 ? 0.2 : 0), as: 'barro', at: [0, y, z], rot: [s * (slope - 0.06), 0, 0] });
  }
  // Tejas curvas de cada hilera: rompen la línea recta del borde
  for (let i = 0; i < rows; i++) {
    const n = Math.round((w + 0.5) / 0.28), t = (i + 1) / rows;
    for (let k = 0; k < n; k++) parts.push({ geo: new THREE.CapsuleGeometry(0.125, 0.16, 2, 7), color: h.roof, color2: '#d8b7a0', mix: () => (noise3(k * 3.7, i * 5.3, 2, 9) - 0.3) * 0.55, as: 'barro', scale: [1, 1, 0.4], at: [-(w + 0.5) / 2 + (k + 0.5 + (i % 2) * 0.25) * 0.28 - 0.03, h.h + (1 - t) * run * Math.tan(slope) + 0.1, -DEEP / 2 + t * run - 0.04], rot: [slope + Math.PI / 2, 0, 0] });
  }
  parts.push({ geo: capsule(0.1, w + 0.35), color: h.roof, as: 'barro', at: [0, h.h + run * Math.tan(slope) + 0.06, -DEEP / 2], rot: [0, 0, Math.PI / 2] });
  for (const s of [-1, 1]) {
    const g = new THREE.Shape([new THREE.Vector2(-DEEP / 2, 0), new THREE.Vector2(DEEP / 2, 0), new THREE.Vector2(0, (DEEP / 2) * Math.tan(slope))]);
    parts.push({ geo: new THREE.ExtrudeGeometry(g, { depth: 0.1, bevelEnabled: false }), color: h.wall, as: 'barro', at: [s * (w / 2 - 0.06) - 0.05, h.h - 0.02, -DEEP / 2], rot: [0, Math.PI / 2, 0] });
  }
  parts.push(
    { geo: box(0.5, 1.3, 0.5, 0.03, 2), color: '#b98470', as: 'barro', at: [w * 0.28, h.h + 1.1, -DEEP / 2 - 0.4] },
    { geo: box(0.62, 0.12, 0.62, 0.03, 2), color: STONE, as: 'barro', at: [w * 0.28, h.h + 1.78, -DEEP / 2 - 0.4] },
  );
  // Puerta
  const dx = h.home ? 0 : shop ? -w * 0.32 : w * 0.24;
  const doorH = 1.85, doorW = 1.0;
  if (!h.home) parts.push({ geo: box(doorW, doorH, 0.08, 0.02), color: h.door, as: 'madera', at: [dx, doorH / 2 + 0.06, 0.03] }, { geo: ball(0.04, 12, 8), color: '#d9b25f', as: 'metal', at: [dx + 0.36, 0.95, 0.1] });
  else parts.push({ geo: box(doorW, doorH, 0.02, 0.004, 1), color: '#4b3a33', as: 'papel', at: [dx, doorH / 2 + 0.06, 0.012] });
  parts.push(
    ...[-1, 1].map((s): Part => ({ geo: box(0.13, doorH + 0.14, 0.16, 0.025), color: CREAM, as: 'madera', at: [dx + s * (doorW / 2 + 0.06), doorH / 2 + 0.07, 0.05] })),
    { geo: box(doorW + 0.34, 0.15, 0.2, 0.025), color: CREAM, as: 'madera', at: [dx, doorH + 0.15, 0.06] },
    { geo: box(doorW + 0.4, 0.07, 0.5, 0.025), color: STONE, as: 'barro', at: [dx, 0.03, 0.24] },
    { geo: soft(doorW * 0.8, 0.03, 0.34, 0.015, 0.003, 6), color: '#b08a62', as: 'felpa', at: [dx, 0.075, 0.3] },
  );
  if (!h.home) for (const [x, y, ww, hh] of [[0, 0.52, 0.66, 0.55], [0, 1.32, 0.66, 0.7]]) parts.push({ geo: box(ww, hh, 0.03, 0.02), color: h.door, as: 'madera', at: [dx + x, y, 0.075] });
  if (shop) {
    // Escaparate, toldo y letrero con dibujo
    const sx = w * 0.15, sw = w * 0.56;
    add(windowAt(sx, 1.2, sw, 1.3, h.door, { bars: [2, 0] }));
    parts.push({ geo: box(sw + 0.3, 0.45, 0.14, 0.02), color: h.door, as: 'madera', at: [sx, 0.3, 0.05] });
    const colors: Record<string, [string, string]> = { panaderia: ['#d98e72', CREAM], libreria: ['#6f86c4', CREAM], floristeria: ['#7fae8a', CREAM] };
    parts.push(...at(awning(w * 0.92, 0.95, ...colors[h.kind]), 0, 2.55, 0.05));
    parts.push({ geo: box(w * 0.62, 0.46, 0.09, 0.03), color: h.door, as: 'madera', at: [0, 2.9, 0.08] });
    const sign: Record<string, () => Part[]> = {
      panaderia: () => [
        { geo: rough(ball(0.16, 22, 14), 0.01, 9, 2), color: '#c98d4c', color2: '#ecc88c', as: 'miga', scale: [1.9, 0.85, 0.6] },
        ...[-1, 0, 1].map((k): Part => ({ geo: capsule(0.018, 0.12), color: '#f1dcb0', as: 'miga', at: [k * 0.12, 0.04, 0.085], rot: [0, 0, -0.5] })),
      ],
      libreria: () => [-1, 1].flatMap((s): Part[] => [
        { geo: box(0.3, 0.26, 0.03, 0.01), color: '#efe6d3', as: 'papel', at: [s * 0.15, 0, 0], rot: [0, -s * 0.3, 0] },
        ...[0.06, 0, -0.06].map((y): Part => ({ geo: box(0.18, 0.012, 0.01, 0.002, 1), color: '#8d93a8', as: 'papel', at: [s * 0.15, y, 0.025], rot: [0, -s * 0.3, 0] })),
      ]),
      floristeria: () => [
        ...[0, 1, 2, 3, 4, 5].map((k): Part => ({ geo: ball(0.075, 14, 10), color: '#efb7ab', color2: '#fbe6dc', as: 'cuero', at: [Math.sin(k * 1.047) * 0.11, Math.cos(k * 1.047) * 0.11, 0], scale: [1, 1, 0.5] })),
        { geo: ball(0.07, 14, 10), color: '#ebc074', as: 'miga', at: [0, 0, 0.03], scale: [1, 1, 0.6] },
      ],
    };
    parts.push(...at(sign[h.kind](), 0, 2.9, 0.15));
    // Lo que se ve dentro del escaparate, pegado al cristal
    const goods: Part[] = [];
    for (let i = 0; i < 5; i++) {
      const x = sx + (i - 2) * (sw / 5.4);
      if (h.kind === 'panaderia') goods.push({ geo: rough(ball(0.13, 16, 11), 0.012, 9, i), color: ['#c98d4c', '#b97a3c', '#dca763'][i % 3], color2: '#f0cf98', as: 'miga', at: [x, 0.72 + (i % 2) * 0.02, 0.09], scale: [i % 2 ? 1.3 : 1.7, 0.8, 0.7] });
      if (h.kind === 'libreria') goods.push({ geo: box(0.28, 0.38, 0.05, 0.01), color: ['#e39484', '#7dbda3', '#ebc074', '#a592cf', '#f1ece2'][i], as: 'cuero', at: [x, 0.8, 0.07], rot: [-0.12, (i - 2) * 0.1, 0] }, { geo: cyl(0.06, 0.06, 0.012, 18), color: CREAM, as: 'papel', at: [x, 0.84, 0.105], rot: [Math.PI / 2 - 0.12, 0, 0] });
      if (h.kind === 'floristeria') goods.push(...at([{ geo: lathe([[0.001, 0], [0.07, 0], [0.09, 0.14], [0.001, 0.13]], 16), color: '#c98a6e', as: 'barro' } as Part, ...at(flowerBed(7, 0.08, i + 40, PETALS), 0, 0.1, 0)], x, 0.6, 0.12));
    }
    parts.push(...goods);
    for (const x of [-w * 0.27, w * 0.27]) if (h.h > 4.2) add(windowAt(x, 3.78, 0.85, 0.75, CREAM));
  } else if (h.home) {
    for (const s of [-1, 1]) add(windowAt(s * 1.85, 1.35, 0.95, 1.05, CREAM, { shutters: '#8fae9b', box: true }));
    add(windowAt(0, 2.95, 0.8, 0.7, CREAM));
    // Tejadillo de la puerta, farolillo y enredadera
    parts.push({ geo: box(1.7, 0.08, 0.75, 0.03), color: h.roof, as: 'barro', at: [0, 2.24, 0.34], rot: [0.28, 0, 0] });
    for (const s of [-1, 1]) parts.push({ geo: tube([[s * 0.72, 1.86, 0.05], [s * 0.72, 1.95, 0.3], [s * 0.72, 2.14, 0.52]], 0.035, 8, 8), color: WOOD_DARK, as: 'madera' });
    const rnd = seeded(77);
    parts.push({ geo: tube([[2.75, 0, 0.05], [2.66, 1, 0.05], [2.74, 2, 0.05], [2.4, 2.8, 0.05], [1.6, 3.2, 0.05]], 0.022, 26, 6), color: WOOD_DARK, as: 'madera' });
    for (let i = 0; i < 95; i++) {
      const t = i / 95, x = t < 0.6 ? 2.7 : 2.7 - (t - 0.6) * 3.2, y = t < 0.6 ? t * 3.9 : 2.34 + (t - 0.6) * 2.2;
      parts.push({ geo: leaf(0.19, 0.15, { bend: 0.4, seg: 2, cross: 2 }), color: '#4f8255', color2: '#9ac27f', mix: () => (i % 4) / 4, as: 'hoja', at: [x + (rnd() - 0.5) * 0.42, y + (rnd() - 0.5) * 0.4, 0.06 + rnd() * 0.07], rot: yxz(0.7 + rnd() * 0.5, (rnd() - 0.5) * 1.6) });
    }
  } else {
    add(windowAt(-w * 0.2, 1.35, 1.35, 1.1, CREAM, { box: true, bars: [2, 1] }));
    if (h.h > 4) for (const x of [-w * 0.22, w * 0.22]) add(windowAt(x, 3.4, 0.9, 0.95, CREAM, { shutters: h.door, box: x < 0 }));
    else add(windowAt(w * 0.24, 2.75, 0.75, 0.6, CREAM));
  }
  return { parts, glass };
}
/** Hoja de la puerta de casa, con las bisagras en x = 0: se abre al salir. */
export const homeDoor = (color: string): Part[] => [
  { geo: box(1, 1.85, 0.07, 0.02), color, as: 'madera', at: [0.5, 0.985, 0] },
  ...[[0.52, 0.55], [1.34, 0.72]].map(([y, hh]): Part => ({ geo: box(0.66, hh, 0.03, 0.02), color, as: 'madera', at: [0.5, y, 0.045] })),
  { geo: ball(0.045, 12, 8), color: '#d9b25f', as: 'metal', at: [0.88, 0.95, 0.075] },
];

// --- Seres pequeños ------------------------------------------------------------------------------

export const duck = (body: string): Part[] => [
  { geo: reshape(ball(0.2, 22, 16), (p) => { p.z *= 1.35; p.y *= 0.72; if (p.z < -0.1) p.y += (-p.z - 0.1) * 0.55; }), color: body, color2: '#fffaf0', mix: (p) => 0.3 - p.y * 3, as: 'felpa', at: [0, 0.07, 0] },
  { geo: ball(0.105, 18, 14), color: body, as: 'felpa', at: [0, 0.31, 0.2] },
  { geo: capsule(0.058, 0.1), color: body, as: 'felpa', at: [0, 0.2, 0.17], rot: [0.25, 0, 0] },
  { geo: soft(0.085, 0.03, 0.1, 0.014, 0.004, 6), color: '#e59a4c', as: 'cuero', at: [0, 0.295, 0.32] },
  ...[-1, 1].flatMap((s): Part[] => [
    { geo: ball(0.014, 8, 6), color: '#2b2f3a', as: 'salsa', at: [s * 0.062, 0.34, 0.275] },
    { geo: reshape(ball(0.12, 14, 10), (p) => { p.x *= 0.3; p.z *= 1.25; p.y *= 0.7; }), color: body, color2: '#cdbfa6', mix: (p) => 0.4 - p.z * 3, as: 'felpa', at: [s * 0.19, 0.11, -0.03] },
  ]),
];
export const bird = (): Part[] => [
  { geo: reshape(ball(0.09, 16, 12), (p) => { p.z *= 1.25; }), color: '#a58a72', color2: '#efe2cf', mix: (p) => 0.35 - p.y * 9, as: 'felpa', at: [0, 0.11, 0] },
  { geo: ball(0.058, 14, 10), color: '#9a7c64', as: 'felpa', at: [0, 0.2, 0.075] },
  { geo: cone(0.017, 0.045, 8), color: '#d9994f', as: 'cuero', at: [0, 0.195, 0.145], rot: [Math.PI / 2, 0, 0] },
  { geo: box(0.05, 0.012, 0.12, 0.004), color: '#7f6654', as: 'felpa', at: [0, 0.125, -0.14], rot: [0.25, 0, 0] },
  ...[-1, 1].flatMap((s): Part[] => [
    { geo: ball(0.009, 8, 6), color: '#25282f', as: 'salsa', at: [s * 0.038, 0.215, 0.115] },
    { geo: cyl(0.005, 0.005, 0.06, 5), color: '#c98a4c', as: 'cuero', at: [s * 0.028, 0.025, 0.01] },
  ]),
];
export const birdWing = (): Part[] => [{ geo: leaf(0.16, 0.1, { bend: 0.15, seg: 3, cross: 2, point: 0.6 }), color: '#8a6f5a', color2: '#c9b196', mix: (p) => p.z * 4, as: 'felpa' }];
export const butterflyWing = (color: string): Part[] => [
  { geo: leaf(0.13, 0.13, { bend: 0, fold: 0, seg: 5, cross: 4, point: 1.3 }), color, color2: '#fff3dc', mix: (p) => (Math.hypot(p.x, p.z - 0.08) < 0.022 ? 1 : p.z > 0.115 ? 0 : 0.25), as: 'papel', rot: yxz(0, 0.35) },
  { geo: leaf(0.095, 0.095, { bend: 0, fold: 0, seg: 4, cross: 4, point: 1.3 }), color, color2: '#fff3dc', mix: (p) => p.z * 6, as: 'papel', rot: yxz(0, -0.75) },
];
export const squirrel = (): Part[] => [
  { geo: reshape(ball(0.1, 18, 14), (p) => { p.y *= 1.35; }), color: '#b5744a', color2: '#f3dfc6', mix: (p) => (p.z > 0.05 ? 0.9 : 0), as: 'felpa', at: [0, 0.13, 0] },
  { geo: ball(0.078, 18, 14), color: '#b5744a', as: 'felpa', at: [0, 0.31, 0.04] },
  { geo: tube([[0, 0.05, -0.08], [0, 0.1, -0.2], [0, 0.3, -0.22], [0, 0.44, -0.14], [0, 0.4, -0.08]], 0.052, 20, 10), color: '#c4875a', as: 'felpa' },
  ...[-1, 1].flatMap((s): Part[] => [
    { geo: cone(0.022, 0.06, 8), color: '#b5744a', as: 'felpa', at: [s * 0.042, 0.395, 0.03] },
    { geo: ball(0.012, 8, 6), color: '#25282f', as: 'salsa', at: [s * 0.036, 0.325, 0.106] },
    { geo: capsule(0.018, 0.06), color: '#a5683f', as: 'felpa', at: [s * 0.05, 0.19, 0.09], rot: [1.1, 0, 0] },
  ]),
  { geo: ball(0.028, 10, 8), color: '#8a5a3a', color2: '#d3a26c', as: 'madera', at: [0, 0.2, 0.135] },
  { geo: ball(0.01, 8, 6), color: '#3a2c28', as: 'salsa', at: [0, 0.305, 0.117] },
];

/** Los recuerdos que se encuentran por el suelo. */
export const KEEPSAKE: Record<string, () => Part[]> = {
  pluma: () => [{ geo: leaf(0.34, 0.1, { bend: 0.3, fold: 0.15, seg: 9 }), color: '#8fa9c9', color2: '#f3f1ec', mix: (p) => p.z * 3, as: 'felpa', at: [0, 0.05, -0.15] }],
  pina: () => Array.from({ length: 40 }, (_, i): Part => { const y = i / 40, r = 0.085 * Math.sin(Math.PI * (0.18 + y * 0.8)); return { geo: soft(0.05, 0.016, 0.05, 0.007, 0, 3), color: '#8a5f3f', color2: '#c99a68', as: 'madera', at: [Math.sin(i * GOLDEN) * r, 0.03 + y * 0.2, Math.cos(i * GOLDEN) * r], rot: yxz(-0.5, i * GOLDEN) }; }),
  boton: () => [
    { geo: lathe([[0.001, 0], [0.09, 0], [0.1, 0.02], [0.085, 0.032], [0.07, 0.02], [0.001, 0.02]], 30), color: '#d9816e', as: 'cuero', at: [0, 0.01, 0] },
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]): Part => ({ geo: cyl(0.011, 0.011, 0.004, 12), color: '#5d3a34', as: 'papel', at: [x * 0.022, 0.032, z * 0.022] })),
  ],
  canica: () => [{ geo: ball(0.075, 26, 18), color: '#5f8fd6', color2: '#f3f6ff', mix: (p) => (Math.abs(Math.sin(p.x * 40 + p.y * 30)) > 0.8 ? 0.9 : 0.1), as: 'salsa', at: [0, 0.075, 0] }],
  trebol: () => [
    ...[0, 1, 2, 3].flatMap((k) => [-1, 1].map((s): Part => ({ geo: leaf(0.12, 0.085, { bend: 0.1, seg: 5, cross: 4, point: 1.5 }), color: '#5f9d5a', color2: '#b9d996', mix: (p) => 1 - p.z * 9, as: 'hoja', at: [0, 0.14, 0], rot: yxz(-0.12, k * 1.571 + s * 0.27) }))),
    { geo: tube([[0, 0, 0.05], [0.01, 0.08, 0.02], [0, 0.14, 0]], 0.006, 8, 6), color: '#5f9d5a', as: 'hoja' },
  ],
  concha: () => [{ geo: reshape(ball(0.1, 48, 14), (p) => { const a = Math.atan2(p.x, p.z + 0.09); const k = 1 + 0.06 * Math.sin(a * 16); p.x *= k * 1.1; p.z *= k; p.y = Math.max(0, p.y) * 0.5; }), color: '#efc3b0', color2: '#fbf0e6', mix: (p) => 0.5 + 0.5 * Math.sin(Math.atan2(p.x, p.z + 0.09) * 16), as: 'ceramica', at: [0, 0.01, 0] }],
  piedra: () => [{ geo: rough(ball(0.1, 24, 16), 0.012, 6, 3), color: '#8f98a3', color2: '#dfe3e6', mix: (p) => (Math.abs(p.x * 0.5 + p.z * 0.9 - 0.02) < 0.012 ? 1 : 0), as: 'cuero', at: [0, 0.045, 0], scale: [1.25, 0.5, 0.95] }],
  cascabel: () => [
    { geo: ball(0.08, 24, 18), color: '#e0b455', color2: '#6b4a22', mix: (p) => (p.y < -0.02 && Math.abs(p.x) < 0.007 ? 1 : 0), as: 'metal', at: [0, 0.08, 0] },
    { geo: ring(0.08, 0.007, Math.PI * 2, 30), color: '#c99a3f', as: 'metal', at: [0, 0.08, 0], rot: flat },
    { geo: ring(0.02, 0.006, Math.PI * 2, 14), color: '#c99a3f', as: 'metal', at: [0, 0.175, 0] },
  ],
};
export const grassTuft = (): Part[] => Array.from({ length: 6 }, (_, i): Part => ({ geo: leaf(0.17 + (i % 3) * 0.05, 0.028, { bend: 0.45, fold: 0.2, seg: 2, cross: 2 }), color: '#6f9a55', color2: '#b3cf82', mix: (p) => p.z * 5, as: 'hoja', at: [Math.sin(i * 2.1) * 0.03, 0, Math.cos(i * 2.1) * 0.03], rot: yxz(-1.15, i * 1.05) }));
export const daisy = (): Part[] => [
  { geo: cyl(0.004, 0.005, 0.12, 4), color: '#6f9a55', as: 'hoja', at: [0, 0.06, 0] },
  ...Array.from({ length: 6 }, (_, k): Part => ({ geo: leaf(0.045, 0.03, { bend: -0.2, seg: 2, cross: 2 }), color: '#ffffff', color2: '#fbeee2', as: 'hoja', at: [0, 0.12, 0], rot: yxz(-0.2, k * 1.047) })),
  { geo: ball(0.013, 7, 5), color: '#ecc566', as: 'miga', at: [0, 0.126, 0] },
];
/** Árbol sencillo para el fondo, fuera de la zona. */
export const farTree = (): Part[] => [...trunk(1.8, 0.17, []), ...crown([[0, 3, 0, 1.2], [0.8, 2.6, 0.2, 0.85], [-0.8, 2.65, 0, 0.85]], '#6b9160', '#adc78c', 110, 5, 0.34)];
