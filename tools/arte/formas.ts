// Formas de las mascotas: animales a cuatro patas con pelo. Aquí van los volúmenes comunes y las herramientas para
// describir cada variedad; las variedades están en `variedades.ts` y `esculpir.ts` hace la malla y el esqueleto.
//
// Espacios: `p` es el punto del modelo; `w.h`, el mismo punto visto desde una cabeza de tamaño normal; `w.b`, desde
// un cuerpo de proporciones normales. Así una mancha descrita una vez sirve para un perro salchicha y para un oso.
import type { V } from './malla';

export type Line = { pts: [number, number][]; r: number };
type Ball = { at: V; r: V; k: number };
export type Ear = { at: V; lean: number; yaw: number; pitch: number; len: number; r0: number; r1: number; /** Ovalada en lugar de triangular. */ oval?: boolean; flat: number; rim: number };
/** Volumen añadido: pompones, melena, cuernos… `k`: cuánto se funde con lo demás. */
export type Extra = { bone: 'cabeza' | 'pecho' | 'cadera' | 'cola2' | 'cola3' | 'mano' | 'cana'; a: V; b: V; ra: number; rb: number; k: number; /** En los dos lados. */ pair?: boolean };
export type Build = {
  /** Altura de la cadera: patas más cortas o más largas. */ hipY?: number;
  /** Cuánto se alarga el cuerpo por cada lado. */ long?: number;
  bulk?: number;
  /** Grosor de las patas. */ leg?: number;
  paw?: number;
  hoof?: boolean;
  headS?: number;
  /** Desplaza la cabeza: [arriba, adelante]. */ headMove?: [number, number];
  head: V;
  low: V;
  lowAt: V;
  /** Hocico, mofletes, frente… */ face: Ball[];
  ear: Ear;
  tail: [V, number][];
  extras?: Extra[];
};
/** Distancias a cada pieza en un punto (negativas dentro). */
export type Parts = { h: V; b: V; body: number; chest: number; hips: number; legs: { front: boolean; upper: number; lower: number; foot: number }[]; leg: number; head: number; ear: number; earT: number; inner: number; tail: number; tailT: number; extras: number[]; all: number };
export type Field = (p: V, w: Parts) => number;
/** Capa de color sobre la base: positiva dentro. `soft`: ancho del borde (pequeño, nítido; grande, difuminado). */
export type Layer = { color: string; soft: number; at: Field };
export type Variety = {
  build: Build;
  base: string;
  layers: Layer[];
  inner: string;
  /** Largo del pelo respecto a lo normal en cada punto. */ fur?: number | ((p: V, w: Parts) => number);
  /** 0 liso, 1 rizado. */ curl?: number;
  /** Tamaño en la habitación. */ size?: number;
  eye: { x: number; y: number; r: number; /** Reborde claro, para que el ojo se vea sobre pelo oscuro. */ rim?: string };
  nose: { y: number; r: V; color: string } | null;
  dots?: { x: number; y: number; r: number }[];
  /** Color de boca y pestañas. */ ink?: string;
  cheek?: { x: number; y: number; r: number };
  lines: Line[];
};

// --- Herramientas ---------------------------------------------------------------------------------------
export const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - (h * h * k) / 4; };
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
export const ell = (p: V, c: V, r: V) => {
  const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2];
  const a = Math.hypot(x / r[0], y / r[1], z / r[2]), b = Math.hypot(x / r[0] ** 2, y / r[1] ** 2, z / r[2] ** 2);
  return b < 1e-6 ? -Math.min(...r) : (a * (a - 1)) / b;
};
export const cap = (p: V, a: V, b: V, ra: number, rb: number): [number, number] => {
  const q = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, along = (q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / l2;
  const side = Math.hypot(q[0] - d[0] * along, q[1] - d[1] * along, q[2] - d[2] * along);
  const h = Math.max(0, Math.min(1, along - (side * (ra - rb)) / Math.sqrt(Math.max(1e-6, l2 - (ra - rb) ** 2) * l2)));
  return [Math.hypot(q[0] - d[0] * h, q[1] - d[1] * h, q[2] - d[2] * h) - ra - (rb - ra) * h, h];
};
/** Distancia (positiva dentro) a una elipse plana girada. */
export const spot = (x: number, y: number, cx: number, cy: number, rx: number, ry: number, turn = 0) => {
  const c = Math.cos(turn), s = Math.sin(turn), u = (x - cx) * c + (y - cy) * s, v = -(x - cx) * s + (y - cy) * c;
  const a = Math.hypot(u / rx, v / ry), b = Math.hypot(u / rx ** 2, v / ry ** 2);
  return b < 1e-6 ? Math.min(rx, ry) : -(a * (a - 1)) / b;
};
const hash = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
/** Ruido suave de 0 a 1. */
export const noise = (x: number, y: number, z: number) => {
  const i = [Math.floor(x), Math.floor(y), Math.floor(z)], f = [x - i[0], y - i[1], z - i[2]].map((t) => t * t * (3 - 2 * t));
  let o = 0;
  for (let c = 0; c < 8; c++) { const a = c & 1, b = (c >> 1) & 1, d = c >> 2; o += hash(i[0] + a, i[1] + b, i[2] + d) * (a ? f[0] : 1 - f[0]) * (b ? f[1] : 1 - f[1]) * (d ? f[2] : 1 - f[2]); }
  return o;
};
/** Manchas irregulares: `size` es su tamaño y `more` (0 a 1), cuánto ocupan. */
export const patches = (p: V, size: number, more: number, seed: number) => {
  const q = p.map((v) => v / size + seed);
  const n = noise(q[0], q[1], q[2]) * 0.75 + noise(q[0] * 2.1, q[1] * 2.1, q[2] * 2.1) * 0.25;
  return (n - (1 - more)) * size * 2.6; // borde nítido: el ruido sube despacio
};
/** Lunares sueltos, uno por celda. */
export const dots = (p: V, cell: number, r: number, seed: number) => {
  let best = -1;
  const c = p.map((v) => Math.floor(v / cell + seed));
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) {
    const g = [c[0] + i, c[1] + j, c[2] + k], o = [hash(g[0], g[1], g[2]), hash(g[1] + 9, g[2], g[0]), hash(g[2], g[0] + 5, g[1])];
    const at = g.map((v, n) => (v + 0.2 + o[n] * 0.6 - seed) * cell);
    if (hash(g[0] + 3, g[1], g[2] + 7) > 0.24) best = Math.max(best, r * (0.55 + 0.75 * o[0]) - Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2]));
  }
  return best;
};

function ear(p: V, e: Ear): { d: number; inner: number; t: number } {
  let [x, y, z] = [Math.abs(p[0]) - e.at[0], p[1] - e.at[1], p[2] - e.at[2]];
  const turn = (a: number, b: number, t: number): [number, number] => [a * Math.cos(t) - b * Math.sin(t), a * Math.sin(t) + b * Math.cos(t)];
  [x, y] = turn(x, y, e.lean);
  [y, z] = turn(y, z, -e.pitch);
  [x, z] = turn(x, z, e.yaw);
  const q: V = [x, y, z / e.flat];
  const leaf = (m: number, zz: number): number => {
    const o: V = [q[0], q[1], q[2] - zz];
    if (e.oval) return ell(o, [0, e.len / 2, 0], [e.r0 - m, e.len / 2 - m, e.r0 - m]);
    return cap(o, [0, 0, 0], [0, e.len, 0], e.r0 - m, Math.max(0.003, e.r1 - m * 0.75))[0];
  };
  const outer = leaf(0, 0) * Math.sqrt(e.flat);
  if (!e.rim) return { d: outer, inner: -1, t: y / e.len };
  const hole = leaf(e.rim, 0.75 * e.r0) * Math.sqrt(e.flat);
  return { d: smax(outer, -hole, 0.012), inner: Math.min(0.006 - hole, z + 0.004), t: y / e.len };
}
const chain = (p: V, pts: [V, number][], k: number): [number, number] => {
  let d = 1, t = 0, best = 1;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [e, h] = cap(p, pts[i][0], pts[i + 1][0], pts[i][1], pts[i + 1][1]);
    if (e < best) { best = e; t = (i + h) / (pts.length - 1); }
    d = i ? smin(d, e, k) : e;
  }
  return [d, t];
};

// --- Medidas de cada cuerpo ---------------------------------------------------------------------------------
export const HIP = 0.235;
const NECK: V = [0, 0.33, 0.06];
export const LEGS = [{ front: true, at: 0.06, r: 0.056 }, { front: false, at: -0.15, r: 0.06 }] as const;
export const frame = (b: Build) => {
  const hipY = b.hipY ?? HIP, long = b.long ?? 0, s = b.headS ?? 1, [up, fwd] = b.headMove ?? [0, 0];
  const shift: V = [0, hipY - HIP + up, long + fwd];
  return {
    hipY, long, s,
    toHead: (p: V): V => p.map((v, i) => (v - NECK[i] - shift[i]) / s + NECK[i]) as V,
    fromHead: (h: V): V => h.map((v, i) => (v - NECK[i]) * s + NECK[i] + shift[i]) as V,
    toBody: (p: V): V => {
      const z = p[2] + 0.045, c = 0.1 + long;
      return [p[0], p[1] - hipY + HIP, (Math.abs(z) < c ? (z * 0.1) / c : z - Math.sign(z) * long) - 0.045];
    },
    tail: (v: V): V => [v[0], v[1] + hipY - HIP, v[2] - long],
    legZ: (i: number) => LEGS[i].at + (i ? -long : long),
  };
};
/** Punto de un volumen añadido, en el modelo. Los de la cabeza y el cuerpo se describen con proporciones normales. */
export const place = (b: Build, e: Extra, v: V): V => {
  const f = frame(b);
  if (e.bone === 'cabeza') return f.fromHead(v);
  if (e.bone === 'mano') return [v[0], v[1], v[2] + f.long];
  if (e.bone === 'cana') return [v[0], v[1], v[2] - f.long];
  return e.bone === 'pecho' ? [v[0], v[1] + f.hipY - HIP, v[2] + f.long] : f.tail(v);
};

export function parts(b: Build, p: V): Parts {
  const f = frame(b), B = b.bulk ?? 1, L = b.leg ?? 1, P = b.paw ?? 1, y = f.hipY, z = f.long;
  const q: V = [Math.abs(p[0]), p[1], p[2]];
  const hips = ell(p, [0, y - 0.003, -0.075 - z], [0.152 * B, 0.126 * B, 0.145 * B]);
  const chest = ell(p, [0, y + 0.012, 0.028 + z], [0.143 * B, 0.13 * B, 0.115 * B]);
  let body = smin(hips, chest, 0.08);
  if (z > 0.02) body = smin(body, cap(p, [0, y + 0.004, -0.075 - z], [0, y + 0.008, 0.028 + z], 0.116 * B, 0.118 * B)[0], 0.05);
  // Cuello: une pecho y cabeza por detrás, y deja libre la garganta
  const nape = f.fromHead([0, 0.42, 0.03]);
  body = smin(body, cap(p, [0, y + 0.06, 0.01 + z], nape, 0.1 * B, 0.1 * f.s)[0], 0.05);
  // Hombros y muslos
  const top = y - 0.05;
  body = smin(body, ell(q, [0.092 * B, top + 0.035, 0.045 + z], [0.062 * B, 0.075, 0.066]), 0.04);
  body = smin(body, ell(q, [0.092 * B, top + 0.018, -0.125 - z], [0.075 * B, 0.082, 0.086]), 0.035);
  let leg = 1;
  const legs = LEGS.map(({ front, r }, i) => {
    const at = f.legZ(i);
    const [d, h] = cap(q, [0.085 * B, top, at * 0.98], [0.091 * B, 0.05, at], r * L, 0.05 * L);
    let whole: number, foot: number;
    if (b.hoof) {
      foot = cap(q, [0.091 * B, 0.05, at + 0.004], [0.091 * B, 0.012, at + 0.01], 0.052 * P, 0.058 * P)[0];
      whole = smax(smin(d, foot, 0.012), -cap(q, [0.091 * B, 0, at + 0.075 * P], [0.091 * B, 0.035, at + 0.068 * P], 0.007, 0.004)[0], 0.006);
    } else {
      foot = ell(q, [0.091 * B, 0.034, at + 0.015], [0.059 * P, 0.044 * Math.sqrt(P), 0.068 * P]);
      whole = smin(d, foot, 0.03);
      for (const x of [-0.02, 0.02]) whole = smax(whole, -cap(q, [0.091 * B + x * P, 0.004, at + 0.018 + 0.07 * P], [0.091 * B + x * 0.9 * P, 0.034, at + 0.014 + 0.068 * P], 0.0075, 0.004)[0], 0.008);
    }
    leg = Math.min(leg, whole);
    body = smin(body, whole, 0.03);
    foot = Math.min(foot, h > 0.93 ? d : 1);
    return { front, upper: d + Math.max(0, h - 0.45) * 0.12, lower: d + Math.max(0, 0.5 - h) * 0.12, foot };
  });
  body = smax(body, -p[1], 0.014);
  const h = f.toHead(p);
  let head = smin(ell(h, [0, 0.485, 0.095], b.head), ell(h, b.lowAt, b.low), 0.09);
  const hq: V = [Math.abs(h[0]), h[1], h[2]];
  for (const m of b.face) head = smin(head, ell(m.at[0] ? hq : h, m.at, m.r), m.k);
  head *= f.s;
  const e = ear(h, b.ear);
  const [tail, tailT] = chain([p[0], p[1] - y + HIP, p[2] + z], b.tail, 0.05);
  let all = smin(smin(smin(body, head, 0.02), e.d * f.s, 0.02), tail, 0.025);
  const extras = (b.extras ?? []).map((x) => {
    const d = cap(x.pair ? q : p, place(b, x, x.a), place(b, x, x.b), x.ra, x.rb)[0];
    all = smin(all, d, x.k);
    return d;
  });
  return { h, b: f.toBody(p), body, chest, hips, legs, leg, head, ear: e.d * f.s, earT: e.t, inner: e.inner * f.s, tail, tailT, extras, all };
}

// --- Zonas de color habituales ------------------------------------------------------------------------------
/** Pecho y barriga claros. Terminan por debajo de la barbilla: entre los dos queda una franja del color del cuerpo. */
export const bib: Field = (_p, w) => Math.min(spot(w.b[0], w.b[1], 0, 0.165, 0.088, 0.108), 0.268 - w.b[1] - 0.25 * Math.abs(w.b[0]), Math.max(w.b[2] - 0.055, 0.15 - w.b[1]), w.head - 0.02);
export const socks = (y: number): Field => (p, w) => Math.min(y - p[1], 0.03 - w.leg);
export const onEars: Field = (_p, w) => 0.018 - w.ear;
export const muzzlePatch = (y: number, rx: number, ry: number): Field => (_p, w) => Math.min(spot(w.h[0], w.h[1], 0, y, rx, ry), w.h[2] - 0.12, 0.05 - w.head);
/** Desde qué parte de la cola (0 a 1). */
export const tailFrom = (t: number, length = 0.21): Field => (_p, w) => Math.min(0.022 - w.tail, (w.tailT - t) * length, w.body - 0.002);
/** Rayas de gato atigrado: frente, mejillas, lomo, patas y anillos de la cola. */
export const tabby: Field = (p, w) => {
  const [x, y, z] = w.h, ax = Math.abs(x), wob = 0.006 * Math.sin(y * 60 + z * 40);
  const brow = Math.min(Math.max(spot(x, y, 0, 0.625, 0.011, 0.06), spot(ax, y, 0.04, 0.63, 0.0105, 0.05, -0.16), spot(ax, y, 0.082, 0.615, 0.009, 0.038, -0.3)), z + 0.05, w.ear - 0.004);
  const cheek = Math.min(ax - 0.095, w.ear - 0.004, 0.04 - w.head, Math.max(spot(z, y, 0.1, 0.5, 0.06, 0.0095, -0.12), spot(z, y, 0.095, 0.463, 0.06, 0.0095, 0.02), spot(z, y, 0.085, 0.428, 0.05, 0.009, 0.14)));
  const b = w.b, side = Math.max(...[0.045, 0.0, -0.047, -0.095, -0.145, -0.19].map((c) => 0.0105 * Math.min(1.15, Math.max(0, (b[1] - 0.15) / 0.09)) - Math.abs(b[2] + wob - c - (0.3 - b[1]) * 0.16)));
  const spine = 0.012 - Math.abs(b[0]);
  const back = Math.min(w.head - 0.02, w.tail - 0.002, b[1] - 0.15, Math.max(side, Math.min(spine, b[1] - 0.28)));
  const legs = Math.min(0.03 - w.leg, 0.16 - p[1], Math.max(...[0.092, 0.125].map((c) => 0.007 - Math.abs(p[1] - c + 0.004 * Math.sin(p[0] * 90)))));
  const rings = Math.min(0.022 - w.tail, w.body - 0.002, Math.max(...[0.22, 0.42, 0.62].map((t) => 0.012 - Math.abs(w.tailT - t) * 0.21), (w.tailT - 0.8) * 0.21));
  return Math.max(brow, cheek, back, legs, rings);
};
export const any = (...f: Field[]): Field => (p, w) => Math.max(...f.map((g) => g(p, w)));
export const both = (...f: Field[]): Field => (p, w) => Math.min(...f.map((g) => g(p, w)));

/** Boca en «w» suave. */
export const smile = (y: number, w: number, dip: number, from?: number): Line[] => [
  { r: 0.0036, pts: Array.from({ length: 25 }, (_, i) => { const x = (i / 12 - 1) * w, t = Math.abs(x) / w; return [x, y - dip * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.06)) + dip * 0.2] as [number, number]; }) },
  ...(from ? [{ r: 0.0036, pts: [[0, from], [0, (from + y) / 2], [0, y - 0.002]] as [number, number][] }] : []),
];
