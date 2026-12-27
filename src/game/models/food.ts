// Comida. Cada producto es un plato hecho de piezas sueltas (croquetas, verduras, granos…) que
// se comen una a una: `eat` va quitando las últimas. El contenido se apoya en y = 0 y cabe en
// el cuenco de la habitación; `dish` es su propia vajilla, distinta en cada categoría.
import * as THREE from 'three';
import type { FoodItem, FoodTier } from '../../core/game/catalog/items';
import { ball, capsule, cyl, lathe, leaf, noise3, reshape, ring, rough, seeded, soft, solid, tube, type Part } from './build';

type V3 = [number, number, number];
const flat: V3 = [Math.PI / 2, 0, 0];
const GOLDEN = 2.39996;
/** Altura del montón a una distancia del centro. */
const dome = (r: number, R: number, h: number) => h * Math.sqrt(Math.max(0, 1 - (r / R) ** 2));

/** Reparte `n` piezas sobre un montón redondo; las de más arriba, al final. */
function heap(n: number, R: number, h: number, seed: number, piece: (at: V3, i: number, rnd: () => number) => Part | Part[]): Part[] {
  const rnd = seeded(seed);
  const spots = Array.from({ length: n }, (_, i) => {
    const r = R * Math.sqrt((n - i - 0.5) / n), a = i * GOLDEN;
    return [Math.sin(a) * r, dome(r, R * 1.05, h) + rnd() * 0.006, Math.cos(a) * r] as V3;
  });
  return spots.flatMap((at, i) => piece(at, i, rnd));
}
const spin = (rnd: () => number): V3 => [rnd() * 6, rnd() * 6, rnd() * 6];

const kibble = (kind: number, seed: number) => {
  if (kind === 0) return rough(new THREE.TorusGeometry(0.013, 0.0078, 7, 12), 0.0022, 90, seed);
  // Hueso y galletita: redondos, con el borde irregular.
  if (kind === 1) return reshape(ball(0.018, 14, 8), (p) => { const k = 1 + 0.24 * Math.cos(Math.atan2(p.z, p.x) * 4); p.x *= k * 1.1; p.z *= k * 1.1; p.y *= 0.55; });
  return rough(ball(0.017, 10, 7), 0.004, 60, seed);
};
const broccoli = (s: number, seed: number): Part[] => {
  const rnd = seeded(seed);
  return [
    { geo: cyl(0.009 * s, 0.013 * s, 0.035 * s, 10), color: '#b9d48f', as: 'jugoso', at: [0, 0.012 * s, 0] },
    ...Array.from({ length: 11 }, (_, i): Part => {
      const y = 1 - i / 13, a = i * GOLDEN, r = Math.sqrt(1 - y * y) * 0.024 * s;
      return { geo: rough(ball((0.0125 + rnd() * 0.003) * s, 12, 9), 0.0032 * s, 190 / s, i + seed), color: '#3f7a3c', color2: '#74a852', mix: (p) => 0.4 + p.y * 40, as: 'miga', at: [Math.sin(a) * r, (0.034 + y * 0.014) * s, Math.cos(a) * r] };
    }),
  ];
};
const carrot = (r: number, h = 0.009): Part => ({ geo: reshape(cyl(r, r * 0.95, h, 26), (p) => { const k = 1 + 0.03 * Math.sin(Math.atan2(p.z, p.x) * 5); p.x *= k; p.z *= k; }), color: '#ea8a3e', color2: '#f7b768', mix: (p) => (Math.abs(p.y) > h * 0.3 ? (Math.hypot(p.x, p.z) < r * 0.5 ? 0.9 : 0.15) : 0), as: 'jugoso' });
const pea = (color = '#7fab45'): Part => ({ geo: ball(0.0095, 12, 9), color, color2: '#a5cb69', as: 'jugoso' });
const cube = (s: number, color: string, color2: string, seed: number): Part => ({ geo: rough(soft(s, s * 0.85, s, s * 0.25, s * 0.06, 5), s * 0.07, 45, seed), color, color2, mix: (p) => noise3(p.x * 70, p.y * 70, p.z * 70, seed), as: 'jugoso' });
const herb = (len: number, color = '#5f9a4c'): Part => ({ geo: leaf(len, len * 0.6, { bend: 0.4, seg: 5 }), color, color2: '#a3cf7d', mix: (p) => Math.max(0, 1 - Math.abs(p.x) / 0.0015), as: 'hoja' });
/** Coloca un grupo de piezas en un punto, girado sobre sí mismo. */
function put(parts: Part[], at: V3, turn = 0, tilt = 0): Part[] {
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, turn, 0, 'YXZ')).setPosition(...at);
  return parts.map((p) => {
    const own = new THREE.Matrix4().compose(new THREE.Vector3(...(p.at ?? [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(p.rot ?? [0, 0, 0]))), new THREE.Vector3(1, 1, 1));
    const [pos, q, s] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()];
    m.clone().multiply(own).decompose(pos, q, s);
    const e = new THREE.Euler().setFromQuaternion(q);
    return { ...p, at: pos.toArray() as V3, rot: [e.x, e.y, e.z] };
  });
}
const rice = (n: number, R: number, h: number, seed: number, color = '#f7f1e2'): Part[] => [
  { geo: rough(ball(R, 24, 14), 0.006, 40, seed), color: '#efe6d2', as: 'miga', scale: [1, h / R, 1], at: [0, -0.004, 0] },
  ...heap(n, R * 0.98, h, seed, (at, _, rnd): Part => ({ geo: new THREE.CapsuleGeometry(0.0046, 0.0095, 3, 7), color, as: 'jugoso', at, rot: spin(rnd) })),
];
const sauce = (color: string, R = 0.15, y = 0.016): Part => ({ geo: rough(ball(R, 32, 12), 0.004, 22, 4), color, as: 'salsa', scale: [1, 0.16, 1], at: [0, y - R * 0.13, 0] });
const berry = (r: number, color: string): Part[] => [
  { geo: ball(r, 14, 10), color, color2: '#8f9fd0', mix: (p, n) => 0.15 + 0.3 * noise3(p.x * 200, p.y * 200, p.z * 200) + 0.2 * Math.max(0, n.y), as: 'jugoso' },
  { geo: ring(r * 0.32, r * 0.13, Math.PI * 2, 8), color: '#33406e', at: [0, r * 0.93, 0], rot: flat, as: 'miga' },
];
const raspberry = (r: number): Part[] =>
  Array.from({ length: 24 }, (_, i): Part => {
    const y = 1 - (2 * (i + 0.5)) / 24, a = i * GOLDEN, k = Math.sqrt(1 - y * y);
    return { geo: ball(r * 0.3, 7, 5), color: '#c9405a', color2: '#e8798a', as: 'jugoso', at: [Math.sin(a) * k * r * 0.8, y * r * 0.95, Math.cos(a) * k * r * 0.8] };
  });
/** Bola de helado: rugosa, con el borde deshilachado abajo. */
const scoop = (r: number, color: string, color2: string, seed: number): Part[] => [
  { geo: reshape(ball(r, 36, 26), (p) => { const u = p.clone().normalize(); p.multiplyScalar(1 + 0.09 * (noise3(u.x * 5, u.y * 9, u.z * 5, seed) - 0.5) + 0.05 * (noise3(u.x * 15, u.y * 22, u.z * 15, seed) - 0.5)); }), color, color2, mix: (p) => (noise3(p.x * 45, p.y * 90, p.z * 45, seed) - 0.48) * 4, as: 'miga' },
  { geo: reshape(new THREE.TorusGeometry(r * 0.9, r * 0.17, 9, 44).rotateX(Math.PI / 2), (p) => { const a = Math.atan2(p.z, p.x); p.y += r * 0.1 * (noise3(Math.cos(a) * 4, 0, Math.sin(a) * 4, seed) - 0.5); p.multiplyScalar(1 + 0.12 * (noise3(Math.cos(a) * 7, 2, Math.sin(a) * 7, seed) - 0.5)); }), color, at: [0, -r * 0.5, 0], as: 'miga' },
];

const MAKE: Record<string, () => Part[]> = {
  // --- Básica: sencilla y del día a día
  racion: () =>
    heap(74, 0.142, 0.06, 7, (at, i, rnd): Part => ({ geo: kibble(i % 3, i), color: ['#a8713f', '#c08a4e', '#8f5b33'][Math.floor(rnd() * 3)], color2: '#d9ab6c', mix: (p) => noise3(p.x * 120, p.y * 120, p.z * 120, i) - 0.25, as: 'miga', at, rot: [rnd() * 1.6 - 0.8, rnd() * 6, rnd() * 1.6 - 0.8] })),
  verduras: () => [
    ...heap(26, 0.138, 0.028, 3, (at, i, rnd) => (i % 3 === 0 ? { ...cube(0.034, '#efa94a', '#f7cd7e', i), at, rot: spin(rnd) } : i % 3 === 1 ? { ...carrot(0.021), at, rot: [rnd() - 0.5, rnd() * 6, rnd() - 0.5] } : { ...cube(0.032, '#e9dfa8', '#cfe0a0', i), at, rot: spin(rnd) })),
    ...[0, 1, 2, 3, 4].flatMap((i) => put(broccoli(1.35, i + 3), [Math.sin(i * 1.26) * 0.075, 0.026, Math.cos(i * 1.26) * 0.075], i, 0.35)),
    ...[0, 1, 2, 3].map((i): Part => ({ ...carrot(0.024), at: [Math.sin(i * 1.7 + 0.5) * 0.04, 0.05 + i * 0.005, Math.cos(i * 1.7 + 0.5) * 0.04], rot: [0.5 - i * 0.25, i, 0.3] })),
    ...heap(16, 0.1, 0.055, 9, (at): Part => ({ ...pea(), at: [at[0], at[1] + 0.008, at[2]] })),
  ],
  arroz: () => [
    ...rice(230, 0.142, 0.05, 5),
    ...heap(15, 0.105, 0.056, 21, (at, i, rnd): Part => ({ geo: rough(new THREE.CapsuleGeometry(0.0105, 0.036, 5, 9), 0.005, 60, i), color: '#e6bd88', color2: '#c98f52', mix: (p) => (noise3(p.x * 90, p.y * 60, p.z * 90, i) - 0.35) * 2, as: 'miga', at, rot: [Math.PI / 2 + (rnd() - 0.5) * 0.6, 0, rnd() * 6] })),
    ...heap(13, 0.115, 0.056, 31, (at, i): Part => ({ ...pea(), at: [at[0] * (i % 2 ? 1 : 0.8), at[1] + 0.003, at[2]] })),
    ...heap(12, 0.11, 0.057, 43, (at, i, rnd): Part => ({ ...cube(0.0165, '#ec8f45', '#f6b36c', i), at: [at[2], at[1], at[0]], rot: spin(rnd) })),
  ],

  // --- Premium: platos completos
  estofado: () => [
    sauce('#b9582b'),
    ...heap(15, 0.118, 0.022, 5, (at, i, rnd) => (i % 3 === 0 ? { ...cube(0.044, '#f0d58c', '#dda94e', i), at, rot: spin(rnd) } : i % 3 === 1 ? { ...carrot(0.024, 0.02), at, rot: [0.4 * rnd(), rnd() * 6, 0.5 * rnd()] } : { ...cube(0.04, '#d9793a', '#ef9f58', i), at, rot: spin(rnd) })),
    // Champiñones laminados
    ...[0, 1, 2, 3].flatMap((i) => put([
      { geo: reshape(ball(0.026, 18, 12), (p) => { if (p.y < 0) p.y *= 0.25; p.z *= 0.28; }), color: '#efe2cb', color2: '#a97b56', mix: (p) => (Math.abs(p.z) < 0.004 || p.y > 0.019 ? 0.8 : 0), as: 'jugoso' },
      { geo: soft(0.015, 0.026, 0.009, 0.004, 0, 4), color: '#f3e8d5', at: [0, -0.014, 0], as: 'jugoso' },
    ], [Math.sin(i * 1.57 + 0.6) * 0.066, 0.036, Math.cos(i * 1.57 + 0.6) * 0.066], i * 1.9, -0.95)),
    ...heap(14, 0.105, 0.032, 17, (at): Part => ({ ...pea(), at: [at[0], at[1] + 0.006, at[2]] })),
    { geo: rough(ball(0.03, 18, 10), 0.004, 40, 2), color: '#fbf5e8', as: 'salsa', at: [0.012, 0.043, 0.006], scale: [1.2, 0.3, 1] },
    ...[0, 1, 2].flatMap((i) => put([herb(0.04)], [0.012, 0.05, 0.004], i * 2.1 + 0.3, -0.35)),
  ],
  salmon: () => [
    ...rice(230, 0.143, 0.036, 12),
    // Aguacate en abanico
    ...[0, 1, 2, 3, 4].flatMap((i) => put([{ geo: reshape(new THREE.TorusGeometry(0.036, 0.0145, 8, 18, Math.PI * 0.9), (p) => { p.z *= 0.42; }), color: '#cfdc83', color2: '#6f9a45', mix: (p) => Math.max(0, (Math.hypot(p.x, p.y) - 0.041) / 0.008), as: 'jugoso' }], [-0.07 + i * 0.006, 0.026 + i * 0.002, -0.035 + i * 0.016], 0.5 + i * 0.1, -0.9)),
    ...heap(8, 0.04, 0.012, 3, (at): Part => ({ ...pea('#9cc95a'), scale: [1.35, 1, 1], at: [at[0] - 0.055, at[1] + 0.03, at[2] + 0.075] })),
    // Pepino
    ...[0, 1, 2].map((i): Part => ({ geo: cyl(0.023, 0.023, 0.0055, 26), color: '#5f9450', color2: '#dcebbd', mix: (p) => (Math.hypot(p.x, p.z) < 0.0215 && Math.abs(p.y) > 0.001 ? (Math.hypot(p.x, p.z) < 0.011 ? 0.8 : 1) : 0), as: 'jugoso', at: [0.02 + i * 0.018, 0.036 + i * 0.004, 0.098 - i * 0.008], rot: [0.5, 0, -0.2 - i * 0.12] })),
    // Lomo de salmón en láminas, con sus vetas
    ...[0, 1, 2, 3, 4].flatMap((i) => put([{ geo: reshape(soft(0.026, 0.044, 0.112, 0.012, 0.004, 9), (p) => { p.y += 0.007 * Math.cos(p.z * 26); p.x += p.y * 0.35; }), color: '#f08a63', color2: '#fbd6bd', mix: (p) => (Math.sin(p.z * 330 + Math.abs(p.y) * 260 + noise3(p.z * 50, p.y * 50, 1) * 2) > 0.72 ? 0.9 : p.y > 0.021 ? 0.35 : 0), as: 'jugoso' }], [0.012 + i * 0.023, 0.05 - i * 0.002, -0.02 + i * 0.004], 0.28 + i * 0.05, 0)),
    ...heap(26, 0.05, 0.004, 77, (at, i, rnd): Part => ({ geo: ball(0.0032, 6, 5), scale: [1, 0.6, 1.6], color: i % 4 === 0 ? '#3a3540' : '#f6e7bf', as: 'papel', at: [at[0] * 1.1 + 0.056, 0.0735 + at[1] * 0.4, at[2] * 0.9 - 0.012], rot: [0, rnd() * 6, 0] })),
    ...put([
      { geo: cyl(0.027, 0.027, 0.006, 28), color: '#f0c943', color2: '#fbeeb0', mix: (p) => { const r = Math.hypot(p.x, p.z); return r > 0.0245 || Math.abs(p.y) < 0.002 ? 0 : r > 0.0215 || Math.abs(Math.sin(Math.atan2(p.z, p.x) * 4)) < 0.2 ? 1 : 0.35; }, as: 'jugoso' },
    ], [0.098, 0.05, 0.058], 0.7, 0.95),
    ...[0, 1, 2].flatMap((i) => put([herb(0.034, '#6fa653')], [0.05, 0.078, 0.02], i * 1.9, -0.5)),
  ],
  pavo: () => [
    sauce('#7d4524'),
    // Puré de boniato
    { geo: reshape(ball(0.07, 30, 20), (p) => { const a = Math.atan2(p.z, p.x), r = Math.hypot(p.x, p.z); p.y = p.y * 0.5 + 0.007 * Math.sin(r * 190 + a) * (p.y > 0 ? 1 : 0); }), color: '#ec9a4c', color2: '#f8c587', mix: (p) => p.y * 20, as: 'miga', at: [-0.066, 0.022, -0.028] },
    // Judías verdes
    ...Array.from({ length: 11 }, (_, i): Part => ({ geo: tube([[-0.05, 0, 0], [-0.015, 0.006 + (i % 3) * 0.002, 0.003], [0.02, 0.006, -0.002], [0.05, 0, 0.003]], 0.0062, 14, 8), color: '#5d9440', color2: '#93c062', as: 'jugoso', at: [-0.03 + (i % 4) * 0.008, 0.024 + Math.floor(i / 5) * 0.0105, 0.062 + (i % 5) * 0.0125], rot: [0, 0.35 + (i % 3) * 0.1 - 0.1, 0] })),
    // Pavo asado en lonchas, con la piel dorada
    ...[0, 1, 2, 3].flatMap((i) => put([{ geo: rough(soft(0.021, 0.088, 0.112, 0.01, 0.003, 9), 0.004, 40, i), color: '#f0dcc0', color2: '#a65f27', mix: (p) => Math.max(0, (Math.hypot(p.y / 0.044, p.z / 0.056) - 0.8) * 3) + (noise3(p.x * 40, p.y * 110, p.z * 40, i) - 0.55) * 0.5, as: 'jugoso' }], [0.028 + i * 0.026, 0.05 - i * 0.005, -0.022], 0.18, 0).map((p) => ({ ...p, rot: [p.rot![0], p.rot![1], -0.5 - i * 0.09] as V3 }))),
    { geo: rough(ball(0.04, 20, 10), 0.006, 30, 8), color: '#6b3618', as: 'salsa', at: [0.05, 0.083, -0.02], scale: [1, 0.16, 0.7] },
    // Arándanos rojos y romero
    ...[0, 1, 2, 3, 4].map((i): Part => ({ geo: ball(0.0125, 14, 10), color: '#a92f3c', color2: '#dc7a75', mix: (_, n) => Math.max(0, n.y) * 0.5, as: 'jugoso', at: [0.085 + (i % 2) * 0.02, 0.03 + (i % 3) * 0.006, 0.055 + i * 0.008] })),
    { geo: tube([[0, 0, 0], [0.02, 0.012, 0.012], [0.045, 0.014, 0.018]], 0.002, 10, 5), color: '#7a5b3c', as: 'madera', at: [-0.085, 0.056, -0.03] },
    ...Array.from({ length: 18 }, (_, i): Part => ({ geo: capsule(0.0017, 0.015), color: '#5d8a57', color2: '#8db783', as: 'hoja', at: [-0.083 + i * 0.0024, 0.06 + Math.sin((i / 18) * 1.6) * 0.012, -0.028 + i * 0.001], rot: [(i % 2 ? 1 : -1) * 0.9, 0, -0.7] })),
  ],

  // --- Golosinas: pequeñas y de fiesta
  galleta: () => {
    const cookie = (r: number, seed: number): Part[] => {
      const rnd = seeded(seed + 3);
      const top = 0.0125;
      return [
        { geo: reshape(ball(r, 44, 20), (p) => { const a = Math.atan2(p.z, p.x), k = 1 + 0.055 * (noise3(Math.cos(a) * 3, seed, Math.sin(a) * 3) - 0.5); p.x *= k; p.z *= k; p.y = Math.sign(p.y) * Math.abs(p.y / r) ** 0.55 * top + 0.003 * (noise3(p.x * 85, 0, p.z * 85, seed) - 0.5); }), color: '#c98f4c', color2: '#edc98b', mix: (p) => (p.y > 0 ? 1.05 - (Math.hypot(p.x, p.z) / r) ** 3 : 0) * (0.65 + 0.4 * noise3(p.x * 70, 1, p.z * 70, seed)), as: 'miga' },
        // Copos de avena y pepitas
        ...Array.from({ length: 22 }, (_, i): Part => { const d = r * 0.86 * Math.sqrt((i + 0.5) / 22), a = i * GOLDEN + seed; return { geo: rough(ball(0.0066, 9, 6), 0.0012, 90, i), scale: [1.25, 0.28, 0.85], color: '#f6e4bd', as: 'papel', at: [Math.sin(a) * d, top + 0.0005, Math.cos(a) * d], rot: [rnd() * 0.4 - 0.2, rnd() * 6, rnd() * 0.4 - 0.2] }; }),
        ...Array.from({ length: 7 }, (_, i): Part => { const a = i * 0.9 + seed, d = r * (i % 2 ? 0.72 : 0.36); return { geo: rough(ball(0.0095, 10, 8), 0.002, 80, i), scale: [1, 0.7, 1], color: '#6a3f2a', color2: '#8d5a3e', as: 'jugoso', at: [Math.sin(a) * d, top + 0.001, Math.cos(a) * d] }; }),
      ];
    };
    return [...put(cookie(0.06, 1), [-0.03, 0.014, -0.022], 0.3), ...put(cookie(0.058, 2), [0.036, 0.024, 0.0], 1.4, 0.16), ...put(cookie(0.062, 3), [-0.012, 0.056, 0.03], 2.2, 0.62)];
  },
  magdalena: () => [
    { geo: reshape(lathe([[0.001, 0], [0.042, 0], [0.058, 0.055], [0.055, 0.056], [0.001, 0.05]], 96), (p) => { const k = 1 + 0.035 * Math.sin(Math.atan2(p.z, p.x) * 24) * Math.min(1, Math.hypot(p.x, p.z) / 0.03); p.x *= k; p.z *= k; }), color: '#e9b7a8', color2: '#f8e3d8', mix: (p) => 0.5 + 0.5 * Math.sin(Math.atan2(p.z, p.x) * 24), as: 'papel' },
    { geo: rough(ball(0.067, 34, 20), 0.005, 34, 3), color: '#d6964a', color2: '#f0c47c', mix: (p) => (noise3(p.x * 50, p.y * 50, p.z * 50, 2) - 0.2) * 1.2, as: 'miga', at: [0, 0.06, 0], scale: [1, 0.55, 1] },
    ...[0, 1, 2, 3, 4, 5, 6].flatMap((i) => put(berry(0.0085, '#3f4c86'), [Math.sin(i * 0.9) * 0.054, 0.079 - (i % 2) * 0.006, Math.cos(i * 0.9) * 0.054], i, 0.9)),
    // Crema con manga pastelera
    ...[[0.04, 0.09], [0.029, 0.108], [0.017, 0.124]].map(([r, y]): Part => ({ geo: reshape(new THREE.TorusGeometry(r * 0.62, r * 0.5, 14, 56).rotateX(Math.PI / 2), (p) => { const a = Math.atan2(p.z, p.x), q = Math.hypot(p.x, p.z); const k = 1 + 0.07 * Math.sin(a * 9 + q * 70); p.x *= k; p.z *= k; p.y += 0.004 * Math.sin(a); }), color: '#fdf4e6', color2: '#f3dcc8', mix: (p) => 0.5 - p.y * 40, as: 'jugoso', at: [0, y, 0] })),
    { geo: reshape(ball(0.013, 14, 10), (p) => { p.y = p.y * 1.4 + Math.max(0, p.y) * 0.5; }), color: '#fdf4e6', as: 'jugoso', at: [0, 0.136, 0] },
    ...put(berry(0.0155, '#46549a'), [0.024, 0.122, 0.022], 0.6, 0.8),
    ...put(berry(0.0135, '#3f4c86'), [0.004, 0.147, 0.006], 0, 0.3),
    ...put([herb(0.028, '#6fae6a')], [-0.002, 0.146, 0], -1.4, -0.6),
    ...put([herb(0.024, '#6fae6a')], [-0.002, 0.146, 0], -2.4, -0.5),
  ],
  helado: () => [
    // Copa de barquillo
    { geo: reshape(lathe([[0.001, 0], [0.034, 0], [0.04, 0.006], [0.066, 0.046], [0.074, 0.058], [0.07, 0.062], [0.06, 0.05], [0.001, 0.03]], 72), (p) => { if (Math.hypot(p.x, p.z) > 0.05) p.y += 0.004 * Math.sin(Math.atan2(p.z, p.x) * 8); }), color: '#d99b52', color2: '#f0c888', mix: (p) => { const a = Math.atan2(p.z, p.x) * 9, y = p.y * 130; return Math.min(Math.abs(Math.sin(a + y / 2)), Math.abs(Math.sin(a - y / 2))) < 0.24 ? 0 : 1; }, as: 'miga' },
    ...put(scoop(0.046, '#c98bb0', '#8f3f78', 3), [-0.024, 0.077, 0.006]),
    ...put(scoop(0.044, '#fbf0da', '#efd9ae', 8), [0.029, 0.079, -0.004]),
    ...put(scoop(0.041, '#e4738a', '#b43a58', 5), [0.003, 0.127, 0.002]),
    // Sirope
    { geo: reshape(ball(0.0425, 34, 20), (p) => { const a = Math.atan2(p.z, p.x), low = 0.012 + 0.014 * Math.sin(a * 5); if (p.y < low) p.y = low - 0.001, p.multiplyScalar(0.97); }), color: '#8d2442', as: 'salsa', at: [0.003, 0.128, 0.002] },
    ...put(raspberry(0.017), [0.004, 0.176, 0.004], 0, 0.2),
    ...put(berry(0.0135, '#46549a'), [-0.024, 0.164, 0.016], 0, 0.5),
    ...put([herb(0.036, '#6fae6a')], [0.008, 0.168, -0.006], 1.2, -0.7),
    ...put([herb(0.032, '#6fae6a')], [0.008, 0.168, -0.006], 2.5, -0.5),
    // Barquillo enrollado
    { geo: cyl(0.0085, 0.0085, 0.11, 18), color: '#d99b52', color2: '#8a5230', mix: (p) => (Math.sin(p.y * 210 + Math.atan2(p.z, p.x)) > 0.45 ? 1 : 0), as: 'miga', at: [0.052, 0.142, -0.024], rot: [-0.25, 0, -0.42] },
  ],
};

/** Vajilla de cada categoría: barro sencillo, cerámica honda sobre madera, plato de postre con pie. */
const DISH: Record<FoodTier, () => { parts: Part[]; y: number; scale: number }> = {
  basica: () => ({
    y: 0.062,
    scale: 1,
    parts: [
      { geo: lathe([[0.001, 0.006], [0.11, 0.006], [0.12, 0], [0.13, 0.004], [0.165, 0.045], [0.176, 0.088], [0.17, 0.094], [0.162, 0.086], [0.146, 0.05], [0.001, 0.04]], 48), color: '#c98a68', color2: '#f0e6d6', mix: (p) => (p.y > 0.066 || (Math.hypot(p.x, p.z) < 0.16 && p.y > 0.03) ? 1 : 0), as: 'barro' },
    ],
  }),
  premium: () => ({
    y: 0.078,
    scale: 1,
    parts: [
      { geo: lathe([[0.001, 0], [0.2, 0], [0.214, 0.006], [0.216, 0.018], [0.206, 0.024], [0.001, 0.024]], 56), color: '#a9784f', color2: '#7d5436', mix: (p) => (Math.hypot(p.x, p.z) > 0.21 ? 0.7 : 0), as: 'madera' },
      { geo: lathe([[0.001, 0.008], [0.09, 0.008], [0.1, 0], [0.112, 0.004], [0.158, 0.034], [0.196, 0.068], [0.194, 0.075], [0.182, 0.073], [0.15, 0.046], [0.001, 0.03]], 56), color: '#3f5563', color2: '#6f8a94', mix: (p) => (p.y > 0.06 ? 0.9 : Math.max(0, noise3(p.x * 30, p.y * 60, p.z * 30, 5) - 0.45)), at: [0, 0.024, 0], as: 'ceramica' },
    ],
  }),
  golosina: () => ({
    y: 0.079,
    scale: 1.12,
    parts: [
      { geo: lathe([[0.001, 0.004], [0.055, 0.004], [0.062, 0], [0.066, 0.006], [0.03, 0.022], [0.022, 0.045], [0.034, 0.06], [0.001, 0.062]], 40), color: '#f6efe6', as: 'ceramica' },
      // Borde ondulado
      { geo: reshape(lathe([[0.001, 0], [0.1, 0.002], [0.13, 0.01], [0.136, 0.014], [0.128, 0.016], [0.1, 0.009], [0.001, 0.007]], 96), (p) => { const r = Math.hypot(p.x, p.z); if (r > 0.09) { const k = 1 + 0.035 * Math.abs(Math.sin(Math.atan2(p.z, p.x) * 9)); p.x *= k; p.z *= k; } }), color: '#f6efe6', color2: '#e3a596', mix: (p) => (Math.hypot(p.x, p.z) > 0.126 ? 1 : 0), at: [0, 0.06, 0], as: 'ceramica' },
    ],
  }),
};

export type FoodModel = { root: THREE.Group; /** Altura a la que empieza el contenido. */ y: number; /** Cuánto queda, de 1 a 0. */ eat: (left: number) => void; dispose: () => void };

/** Plato servido. Sin `dish`, solo el contenido, para ponerlo en un cuenco de la habitación. */
export function foodModel(item: Pick<FoodItem, 'id' | 'tier'>, dish: boolean): FoodModel {
  const root = new THREE.Group();
  const plate = DISH[item.tier]();
  const content = solid((MAKE[item.id] ?? MAKE.racion)(), 'miga');
  if (dish) {
    content.position.y = plate.y - (item.tier === 'golosina' ? 0.009 : 0.004);
    content.scale.setScalar(plate.scale);
    root.add(solid(plate.parts));
  }
  root.add(content);
  const { geometry } = content;
  const ends = geometry.userData.ends as number[];
  return {
    root,
    y: plate.y,
    eat: (left) => {
      const n = Math.ceil(Math.max(0, Math.min(1, left)) * ends.length);
      content.visible = n > 0;
      if (n > 0) geometry.setDrawRange(0, ends[n - 1]);
    },
    dispose: () => {
      for (const m of root.children as THREE.Mesh[]) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
    },
  };
}
export const foodIds = Object.keys(MAKE);
