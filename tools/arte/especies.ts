// Lo que cambia de una especie a otra. El cuerpo, las patas y la textura son comunes (`mascota.ts`).
// Las medidas de la cabeza van en su propio espacio; `hd` las lleva al mundo.
import type { V } from './malla';

export const S = 1.5; // cabeza estilizada, sin llegar a dominar el cuerpo
export const H: V = [0, 0.415, 0.165];
export const hd = (x: number, y: number, z: number): V => [H[0] + x * S, H[1] + (y - 0.49) * S, H[2] + (z - 0.22) * S];

export type Cap = (bone: string, a: V, b: V, ra: number, rb: number, k?: number, flat?: number, gold?: boolean) => void;
export type EarDef = {
  at: V; // raíz en el espacio de la cabeza (lado derecho)
  up: V; // hacia dónde crece
  front: V; // hacia dónde se abre
  h: number;
  half: (t: number) => number; // media anchura a lo largo de la oreja
  cup: number; // hondura; negativa, la oreja se curva hacia la cabeza
  k: number;
  round?: number; // oreja redonda: radio
  inner: boolean; // interior claro y rosado
};
/** Ala: contorno en su propio plano (ancho, alto) y varillas que la sujetan. */
export type WingDef = { at: V; up: V; front: V; outline: [number, number][]; ribs: [number, number][] };
type Zone = 'cuerpo' | 'cola' | 'oreja' | 'cara';
/** Mancha redonda: centro y radio. En la cara, en su propio espacio. */
type Spot = { zone: 'cuerpo' | 'cara'; at: V; r: number };
export type SpeciesArt = {
  head(cap: Cap): void;
  ear: EarDef;
  /** Puntos y grosores de la cola, de la raíz a la punta. */
  tail: [V, number][];
  tailTip?: (cap: Cap) => void;
  /** Piezas propias del cuerpo (cresta). */
  extra?: (cap: Cap) => void;
  wing?: WingDef;
  /** Corpulencia del tronco y grosor de las patas (1 si no se indica). */
  /** Sin pechera ni vientre claros. */
  plain?: boolean;
  bulk?: number;
  leg?: number;
  /** Rayas más anchas, donde la malla tiene menos detalle. */
  wide?: number;
  /** La marca «puntas» no oscurece la cola. */
  paleTip?: boolean;
  tailFur: [number, number];
  haunch: number; // volumen del muslo
  foot: number; // hasta dónde llega el pie de atrás
  eye: { at: V; r: number };
  noseY: number;
  sock: number; // altura de los calcetines claros; 0, sin ellos
  /** Altura (espacio de la cabeza) por debajo de la que la cara es clara. */
  mask: (ax: number, z: number) => number;
  /** Desde dónde es clara la cola (1: nunca). */
  paleTail: number;
  /** Marca «manchas»: orejas de color (lado o las dos) y manchas sueltas. */
  patches: { ears: -1 | 0 | 1 | 2; spots: Spot[] };
};

export const near = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const both = (f: (s: number, n: 'I' | 'D') => void) => { f(-1, 'I'); f(1, 'D'); };
const band = (x: number, at: number, w: number) => near(w, w * 0.45, Math.abs(x - at));

const TAIL_FOX: [V, number][] = Array.from({ length: 13 }, (_, i) => {
  const t = i / 12;
  return [[0, 0.27 - 0.075 * Math.sin(Math.PI * Math.min(1, t * 1.25)) + 0.27 * t ** 2.1, -0.175 - 0.33 * t + 0.1 * t ** 3], 0.024 + 0.058 * Math.sin(Math.PI * Math.min(1, t * 1.02) ** 1.25) ** 0.9];
});

const TAIL_DRAGON: [V, number][] = Array.from({ length: 13 }, (_, i) => {
  const t = i / 12;
  return [[0, 0.255 - 0.1 * Math.sin(Math.PI * Math.min(1, t * 1.15)) + 0.17 * t ** 2.4, -0.165 - 0.34 * t + 0.04 * t ** 4], 0.066 * (1 - t) ** 1.15 + 0.0155];
});

export const SPECIES_ART: Record<'gato' | 'perro' | 'conejo' | 'zorro' | 'oso' | 'dragon', SpeciesArt> = {
  gato: {
    head(cap) {
      cap('cabeza', hd(0, 0.522, 0.226), hd(0, 0.516, 0.25), 0.067 * S, 0.063 * S, 0.03, 1.17);
      cap('cabeza', hd(0, 0.505, 0.27), hd(0, 0.5, 0.298), 0.034 * S, 0.02 * S, 0.05);
      cap('cabeza', hd(0, 0.482, 0.27), hd(0, 0.48, 0.294), 0.024 * S, 0.0145 * S, 0.03);
      both((s) => {
        cap('cabeza', hd(s * 0.04, 0.499, 0.244), hd(s * 0.062, 0.489, 0.234), 0.036 * S, 0.024 * S, 0.04);
        cap('cabeza', hd(s * 0.0125, 0.4915, 0.298), hd(s * 0.0155, 0.491, 0.3), 0.0175 * S, 0.0165 * S, 0.016);
      });
    },
    ear: { at: [0.0405, 0.558, 0.232], up: [0.3, 0.95, -0.03], front: [0.36, 0, 0.93], h: 0.118, half: (t) => (0.032 + 0.018 * near(0, 0.3, t)) * (1 - t) ** 0.72 + 0.004, cup: 0.62, k: 0.022, inner: true },
    tail: Array.from({ length: 13 }, (_, i) => {
      const t = i / 12;
      return [[0, 0.285 + 0.03 * Math.sin(t * Math.PI) * -1 + 0.3 * t ** 1.7, -0.175 - 0.2 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5) + 0.075 * near(0.72, 1, t)], 0.027 - 0.004 * t];
    }),
    tailFur: [0.006, 0.008],
    haunch: 1, foot: -0.09,
    eye: { at: [0.0345, 0.5175, 0.3], r: 0.0215 },
    noseY: 0.5035,
    sock: 0.062,
    mask: (ax) => 0.5 - 0.35 * Math.max(0, ax - 0.022) + 0.5 * Math.max(0, 0.012 - ax),
    paleTail: 1,
    patches: { ears: 1, spots: [{ zone: 'cara', at: [0.05, 0.555, 0.25], r: 0.034 }, { zone: 'cara', at: [-0.06, 0.52, 0.25], r: 0.022 }, { zone: 'cuerpo', at: [-0.07, 0.31, -0.02], r: 0.055 }, { zone: 'cuerpo', at: [0.06, 0.32, -0.13], r: 0.065 }] },
  },
  perro: {
    head(cap) {
      cap('cabeza', hd(0, 0.524, 0.224), hd(0, 0.517, 0.25), 0.066 * S, 0.061 * S, 0.03, 1.1);
      cap('cabeza', hd(0, 0.5, 0.275), hd(0, 0.4965, 0.324), 0.0365 * S, 0.0265 * S, 0.045, 1.08);
      cap('cabeza', hd(0, 0.478, 0.275), hd(0, 0.4765, 0.316), 0.024 * S, 0.0165 * S, 0.03);
      both((s, n) => {
        cap('cabeza', hd(s * 0.038, 0.499, 0.244), hd(s * 0.05, 0.49, 0.236), 0.036 * S, 0.028 * S, 0.04);
        cap('cabeza', hd(s * 0.0125, 0.488, 0.318), hd(s * 0.015, 0.485, 0.323), 0.0195 * S, 0.0185 * S, 0.018);
        cap(`oreja${n}`, hd(s * 0.042, 0.568, 0.23), hd(s * 0.062, 0.567, 0.234), 0.018 * S, 0.014 * S, 0.03);
      });
    },
    ear: { at: [0.056, 0.575, 0.233], up: [0.4, -0.91, 0.1], front: [0.88, 0.4, 0.26], h: 0.152, half: (t) => 0.026 * (1 - t) ** 0.5 + 0.036 * Math.sin(Math.PI * t ** 0.85) ** 0.8, cup: -0.35, k: 0.014, inner: false },
    tail: Array.from({ length: 11 }, (_, i) => {
      const t = i / 10;
      return [[0, 0.285 + 0.2 * t ** 1.25, -0.175 - 0.125 * Math.sin(t * Math.PI * 0.62)], 0.031 - 0.012 * t + 0.008 * Math.sin(t * Math.PI)];
    }),
    tailFur: [0.007, 0.012],
    haunch: 1, foot: -0.09,
    eye: { at: [0.0335, 0.5215, 0.3], r: 0.0195 },
    noseY: 0.508,
    sock: 0.085,
    mask: (ax, z) => 0.5 + 0.09 * near(0.0125, 0.004, ax) * near(0.23, 0.27, z) - 0.3 * Math.max(0, ax - 0.03),
    paleTail: 0.74,
    patches: { ears: 2, spots: [{ zone: 'cara', at: [0.042, 0.528, 0.285], r: 0.033 }, { zone: 'cuerpo', at: [0.02, 0.36, -0.09], r: 0.078 }] },
  },
  conejo: {
    head(cap) {
      cap('cabeza', hd(0, 0.523, 0.224), hd(0, 0.512, 0.258), 0.063 * S, 0.057 * S, 0.03, 1.06);
      cap('cabeza', hd(0, 0.503, 0.275), hd(0, 0.498, 0.303), 0.038 * S, 0.0235 * S, 0.05);
      cap('cabeza', hd(0, 0.48, 0.27), hd(0, 0.479, 0.298), 0.024 * S, 0.015 * S, 0.03);
      both((s) => {
        cap('cabeza', hd(s * 0.034, 0.493, 0.25), hd(s * 0.047, 0.486, 0.244), 0.038 * S, 0.031 * S, 0.04);
        cap('cabeza', hd(s * 0.0115, 0.4905, 0.304), hd(s * 0.014, 0.489, 0.306), 0.0175 * S, 0.0165 * S, 0.016);
      });
    },
    ear: { at: [0.025, 0.572, 0.222], up: [0.2, 0.97, -0.13], front: [0.4, 0.05, 0.91], h: 0.255, half: (t) => 0.017 * (1 - t) ** 0.5 + 0.024 * Math.sin(Math.PI * t ** 0.8) ** 0.75, cup: 0.8, k: 0.02, inner: true },
    tail: [[[0, 0.275, -0.19], 0.04], [[0, 0.287, -0.206], 0.047], [[0, 0.297, -0.219], 0.046], [[0, 0.306, -0.226], 0.04]],
    tailFur: [0.016, 0.019],
    haunch: 1.14, foot: -0.058,
    eye: { at: [0.0365, 0.5195, 0.29], r: 0.021 },
    noseY: 0.504,
    sock: 0.05,
    mask: (ax) => 0.4985 - 0.35 * Math.max(0, ax - 0.02) + 0.3 * Math.max(0, 0.01 - ax),
    paleTail: 0,
    patches: { ears: 2, spots: [{ zone: 'cara', at: [0.05, 0.535, 0.26], r: 0.036 }, { zone: 'cara', at: [-0.05, 0.535, 0.26], r: 0.036 }, { zone: 'cuerpo', at: [0, 0.33, -0.12], r: 0.095 }] },
  },
  zorro: {
    head(cap) {
      cap('cabeza', hd(0, 0.522, 0.228), hd(0, 0.514, 0.252), 0.066 * S, 0.062 * S, 0.03, 1.14);
      cap('cabeza', hd(0, 0.5, 0.28), hd(0, 0.4925, 0.335), 0.036 * S, 0.0185 * S, 0.05, 1.05);
      both((s) => {
        cap('cabeza', hd(s * 0.044, 0.5, 0.252), hd(s * 0.08, 0.481, 0.23), 0.032 * S, 0.012 * S, 0.03);
        cap('cabeza', hd(s * 0.01, 0.4865, 0.322), hd(s * 0.011, 0.4865, 0.332), 0.0155 * S, 0.0145 * S, 0.014);
      });
    },
    ear: { at: [0.043, 0.552, 0.232], up: [0.41, 0.91, 0.02], front: [0.4, -0.1, 0.91], h: 0.172, half: (t) => 0.03 * (1 - t) ** 0.5 + 0.045 * Math.sin(Math.PI * t ** 0.72) ** 0.8, cup: 0.86, k: 0.018, inner: true },
    tail: TAIL_FOX,
    tailTip(cap) {
      const [tx, ty, tz] = TAIL_FOX[10][0];
      for (const [dx, dy, dz] of [[0, 0.115, -0.005], [0.03, 0.088, -0.022], [-0.03, 0.088, -0.022], [0, 0.085, 0.03]]) cap('cola3', [tx + dx * 0.4, ty + 0.01, tz + dz * 0.5], [tx + dx, ty + dy, tz + dz], 0.04, 0.004, 0.018);
    },
    tailFur: [0.008, 0.017],
    haunch: 1, foot: -0.09,
    eye: { at: [0.0355, 0.5165, 0.3], r: 0.02 },
    noseY: 0.5005,
    sock: 0,
    mask: (ax) => 0.499 + 0.22 * Math.max(0, ax - 0.03),
    paleTail: 0.64,
    paleTip: true,
    wide: 1.7,
    patches: { ears: 1, spots: [{ zone: 'cara', at: [0.05, 0.54, 0.25], r: 0.035 }, { zone: 'cuerpo', at: [0.03, 0.34, -0.08], r: 0.08 }] },
  },
  oso: {
    head(cap) {
      cap('cabeza', hd(0, 0.525, 0.222), hd(0, 0.518, 0.248), 0.07 * S, 0.065 * S, 0.03, 1.16);
      cap('cabeza', hd(0, 0.499, 0.27), hd(0, 0.4965, 0.306), 0.041 * S, 0.0325 * S, 0.035, 1.12);
      cap('cabeza', hd(0, 0.48, 0.272), hd(0, 0.479, 0.3), 0.027 * S, 0.019 * S, 0.03);
      both((s) => {
        cap('cabeza', hd(s * 0.044, 0.5, 0.236), hd(s * 0.062, 0.49, 0.226), 0.04 * S, 0.031 * S, 0.04);
        cap('cabeza', hd(s * 0.0125, 0.489, 0.306), hd(s * 0.0155, 0.488, 0.31), 0.0195 * S, 0.0185 * S, 0.018);
      });
    },
    ear: { at: [0.058, 0.561, 0.215], up: [0.6, 0.8, -0.04], front: [0.22, 0.05, 0.97], h: 0.062, round: 0.035, half: (t) => 0.036 * Math.sqrt(Math.max(0, 1 - (Math.max(0, t - 0.35) / 0.65) ** 2)), cup: 0.3, k: 0.024, inner: true },
    tail: [[[0, 0.285, -0.185], 0.036], [[0, 0.292, -0.2], 0.038], [[0, 0.297, -0.211], 0.036], [[0, 0.3, -0.218], 0.031]],
    tailFur: [0.011, 0.013],
    bulk: 1.24, leg: 1.36, plain: true, wide: 1.7,
    haunch: 1.06, foot: -0.082,
    eye: { at: [0.0345, 0.5235, 0.3], r: 0.0185 },
    noseY: 0.509,
    sock: 0,
    // Solo el hocico es claro, no las mejillas
    mask: (ax, z) => 0.5185 - 0.12 * near(0.02, 0.05, ax) - 0.12 * near(0.292, 0.274, z),
    paleTail: 1,
    patches: { ears: 2, spots: [{ zone: 'cara', at: [0.036, 0.53, 0.285], r: 0.032 }, { zone: 'cara', at: [-0.036, 0.53, 0.285], r: 0.032 }, { zone: 'cuerpo', at: [0, 0.33, 0.06], r: 0.1 }] },
  },
  dragon: {
    head(cap) {
      cap('cabeza', hd(0, 0.523, 0.224), hd(0, 0.517, 0.25), 0.066 * S, 0.062 * S, 0.03, 1.13);
      cap('cabeza', hd(0, 0.499, 0.275), hd(0, 0.496, 0.32), 0.039 * S, 0.031 * S, 0.045, 1.2);
      cap('cabeza', hd(0, 0.478, 0.272), hd(0, 0.4775, 0.312), 0.026 * S, 0.019 * S, 0.03, 1.15);
      both((s) => {
        cap('cabeza', hd(s * 0.04, 0.499, 0.24), hd(s * 0.06, 0.49, 0.228), 0.037 * S, 0.026 * S, 0.04);
        cap('cabeza', hd(s * 0.015, 0.505, 0.33), hd(s * 0.017, 0.503, 0.334), 0.0155 * S, 0.0145 * S, 0.016); // ollares
        // Cuernos cortos, curvados hacia atrás
        const horn: V[] = [[0.034, 0.575, 0.215], [0.044, 0.599, 0.198], [0.051, 0.616, 0.174], [0.053, 0.624, 0.15]];
        horn.slice(0, -1).forEach((p, i) => cap('cabeza', hd(s * p[0], p[1], p[2]), hd(s * horn[i + 1][0], horn[i + 1][1], horn[i + 1][2]), [0.0165, 0.0138, 0.0105][i] * S, [0.0138, 0.0105, 0.0058][i] * S, 0.005, 1, true));
      });
    },
    // Orejas en forma de aleta, a los lados
    ear: { at: [0.066, 0.531, 0.212], up: [0.88, 0.42, -0.24], front: [0.1, 0.35, 0.93], h: 0.12, half: (t) => 0.02 * (1 - t) ** 0.5 + 0.024 * Math.sin(Math.PI * t ** 0.8) ** 0.8, cup: 0.7, k: 0.016, inner: true },
    tail: TAIL_DRAGON,

    tailTip(cap) {
      const [[, y, z]] = TAIL_DRAGON[12];
      cap('cola3', [0, y, z], [0, y + 0.058, z - 0.006], 0.022, 0.008, 0.012, 0.8, true);
      both((s) => cap('cola3', [s * 0.006, y + 0.006, z], [s * 0.036, y + 0.024, z - 0.002], 0.018, 0.009, 0.014, 1, true));
    },
    extra(cap) {
      // Cresta: puntas blandas de la frente a la cola
      const spike = (bone: string, [x, y, z]: V, h: number, lean: number) => cap(bone, [x, y, z], [x, y + h, z - h * lean], h * 0.5, 0.0055, 0.006, 0.6, true);
      spike('cabeza', hd(0, 0.584, 0.236), 0.044, 0.7);
      spike('cabeza', hd(0, 0.58, 0.196), 0.052, 0.95);
      spike('cabeza', hd(0, 0.55, 0.163), 0.046, 1.5);
      spike('pecho', [0, 0.345, -0.012], 0.05, 0.7);
      spike('cadera', [0, 0.346, -0.075], 0.054, 0.7);
      spike('cadera', [0, 0.327, -0.135], 0.05, 0.9);
      for (const [i, bone, h] of [[2, 'cola1', 0.046], [4, 'cola1', 0.042], [6, 'cola2', 0.038], [8, 'cola3', 0.034]] as const) {
        const [[, y, z], r] = TAIL_DRAGON[i];
        spike(bone, [0, y + r * 0.93, z], h, 0.5);
      }
    },
    wing: {
      at: [0.05, 0.325, 0.012], up: [0.72, 0.66, -0.2], front: [0.38, -0.12, 0.9],
      outline: [[0.022, -0.012], [0.03, 0.07], [0.024, 0.15], [0.004, 0.196], [-0.02, 0.15], [-0.058, 0.15], [-0.062, 0.104], [-0.095, 0.078], [-0.078, 0.042], [-0.07, 0.004], [-0.03, -0.012]],
      ribs: [[0.004, 0.196], [-0.058, 0.15], [-0.095, 0.078]],
    },
    tailFur: [0.004, 0.004],
    haunch: 1.06, foot: -0.085, leg: 1.12, bulk: 1.03,
    eye: { at: [0.0365, 0.5245, 0.3], r: 0.021 },
    noseY: 0.506,
    sock: 0,
    mask: (ax) => 0.4875 - 0.3 * Math.max(0, ax - 0.03),
    paleTail: 1,
    patches: { ears: 2, spots: [{ zone: 'cara', at: [0.05, 0.55, 0.255], r: 0.03 }, { zone: 'cuerpo', at: [-0.07, 0.3, -0.03], r: 0.05 }, { zone: 'cuerpo', at: [0.06, 0.32, -0.11], r: 0.06 }] },
  },
};

/** Marcas que se pueden elegir en la app: manchas, rayas, antifaz y puntas (de 0 a 1 cada una). */
export function marksAt(art: SpeciesArt, zone: Zone | 'pata', p: V, l: V, t: number, side: number): [number, number, number, number] {
  const ax = Math.abs(l[0]);
  let spots = zone === 'oreja' && (art.patches.ears === 2 || art.patches.ears === side) ? near(0.02, 0.12, t) : 0;
  for (const s of art.patches.spots) {
    if (zone !== s.zone && !(zone === 'pata' && s.zone === 'cuerpo')) continue;
    const q = s.zone === 'cara' ? l : p;
    spots = Math.max(spots, near(s.r * 1.08, s.r * 0.92, Math.hypot(q[0] - s.at[0], q[1] - s.at[1], (q[2] - s.at[2]) * 0.75)));
  }
  let stripes = 0;
  if (zone === 'cola' && art.tail.length > 6) stripes = Math.max(band((t * 5.2) % 1, 0.5, 0.3) * near(0.12, 0.2, t), near(0.9, 0.93, t));
  if (zone === 'cuerpo' || zone === 'pata') stripes = band(((p[2] + 0.19 + 0.02 * Math.sin(p[1] * 20)) * (art.wide ? 11 : 14.5)) % 1, 0.5, art.wide ? 0.3 : 0.26) * near(0.235, 0.275, p[1]) * near(0.05, 0.01, p[2]);
  if (zone === 'cara') {
    const w = (0.0042 * near(0.545, 0.562, l[1]) + 0.0012) * (art.wide ?? 1);
    stripes = Math.max(near(w, w * 0.4, ax), near(w, w * 0.4, Math.abs(ax - 0.0165 * (art.wide ? 1.3 : 1) - 0.1 * (l[1] - 0.55)))) * near(0.538, 0.545, l[1]) * near(0.2, 0.225, l[2]);
  }
  const e = art.eye;
  const mask = zone === 'cara' ? near(1.06, 0.94, Math.hypot((ax - e.at[0]) / 0.036, (l[1] - e.at[1] - 0.12 * (ax - e.at[0])) / 0.0265)) * near(0.225, 0.24, l[2]) : 0;
  const tips = zone === 'oreja' ? near(0.7, 0.76, t) : zone === 'cola' && art.tail.length > 6 && !art.paleTip ? near(0.7, 0.75, t) : zone === 'pata' ? near(0.098, 0.088, p[1] + 0.006 * Math.sin(p[2] * 60)) : 0;
  return [spots, stripes, mask, tips];
}
