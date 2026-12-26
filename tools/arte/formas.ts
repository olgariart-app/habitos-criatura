// Formas de las mascotas: animales a cuatro patas, llenos y lisos. Aquí van los volúmenes, las zonas de color y las
// cinco marcas de cada especie; `esculpir.ts` hace la malla y el esqueleto.
import type { V } from './malla';

export type Id = 'gato' | 'perro' | 'conejo' | 'zorro' | 'oso' | 'dragon';
/** Cuánto se entra en cada zona de color; negativo, fuera. El borde queda nítido porque lo recorta el material. */
export type Zones = { pale: number; inner: number; trim: number };
/** Manchas, rayas, antifaz y puntas. */
export type Marks = [number, number, number, number];
export type Line = { pts: [number, number][]; r: number };
/** Distancias a cada pieza en un punto. */
export type Parts = { chest: number; hips: number; legs: { z: 1 | -1; upper: number; lower: number; foot: number }[]; head: number; ear: number; earT: number; inner: number; tail: number; tailT: number; wing: number; trim: number; all: number };
type Tail = [V, number][];
type Build = { head: V; low: V; lowAt: V; bulk?: number; muzzle?: { at: V; r: V; k: number }; ear: Ear; tail: Tail; /** Cuernos, cresta y remates: color propio. */ trims?: { bone: 'cabeza' | 'pecho' | 'cadera' | 'cola'; a: V; b: V; ra: number; rb: number; flat?: number }[]; wing?: true };
export type Shape = {
  build: Build;
  pale(p: V, w: Parts): number;
  spots(p: V, w: Parts): number;
  /** La punta de la cola es siempre clara, también con la marca «puntas». */
  paleTip?: boolean;
  eye: { x: number; y: number; rx: number; ry: number };
  nose?: { y: number; r: V; color: string };
  /** Puntos oscuros pequeños (ollares). */
  dots?: { x: number; y: number; r: number }[];
  cheek: { x: number; y: number; r: number };
  lines: Line[];
};

export const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - (h * h * k) / 4; };
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
const ell = (p: V, c: V, r: V) => {
  const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2];
  const a = Math.hypot(x / r[0], y / r[1], z / r[2]), b = Math.hypot(x / r[0] ** 2, y / r[1] ** 2, z / r[2] ** 2);
  return b < 1e-6 ? -Math.min(...r) : (a * (a - 1)) / b;
};
const cap = (p: V, a: V, b: V, ra: number, rb: number): [number, number] => {
  const q = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, along = (q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) / l2;
  // El apoyo se corre según la inclinación del cono, para que la punta quede tangente
  const side = Math.hypot(q[0] - d[0] * along, q[1] - d[1] * along, q[2] - d[2] * along);
  const h = Math.max(0, Math.min(1, along - (side * (ra - rb)) / Math.sqrt(Math.max(1e-6, l2 - (ra - rb) ** 2) * l2)));
  return [Math.hypot(q[0] - d[0] * h, q[1] - d[1] * h, q[2] - d[2] * h) - ra - (rb - ra) * h, h];
};
/** Distancia (positiva dentro) a una elipse plana girada. */
const spot = (x: number, y: number, cx: number, cy: number, rx: number, ry: number, turn = 0) => {
  const c = Math.cos(turn), s = Math.sin(turn), u = (x - cx) * c + (y - cy) * s, v = -(x - cx) * s + (y - cy) * c;
  const a = Math.hypot(u / rx, v / ry), b = Math.hypot(u / rx ** 2, v / ry ** 2);
  return b < 1e-6 ? Math.min(rx, ry) : -(a * (a - 1)) / b;
};

// --- Oreja: gota aplanada con el interior hundido, en su propio plano ---------------------------------
export type Ear = { at: V; lean: number; yaw: number; pitch: number; len: number; r0: number; r1: number; /** Oreja ovalada en lugar de triangular. */ oval?: boolean; flat: number; rim: number; k: number };
function ear(p: V, e: Ear): { d: number; inner: number; t: number } {
  let [x, y, z] = [Math.abs(p[0]) - e.at[0], p[1] - e.at[1], p[2] - e.at[2]];
  const turn = (a: number, b: number, t: number): [number, number] => [a * Math.cos(t) - b * Math.sin(t), a * Math.sin(t) + b * Math.cos(t)];
  [x, y] = turn(x, y, e.lean); // hacia fuera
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

// --- Cuerpo común -------------------------------------------------------------------------------------
const HEAD: V = [0, 0.485, 0.095];
export const LEGS = [{ z: 1, at: 0.06, r: 0.058 }, { z: -1, at: -0.148, r: 0.063 }] as const;
/** Ala corta y gruesa: tres lóbulos que salen del mismo hombro. */
const WING: { a: V; b: V; ra: number; rb: number }[] = [
  { a: [0.09, 0.325, -0.03], b: [0.275, 0.5, -0.1], ra: 0.034, rb: 0.022 },
  { a: [0.095, 0.32, -0.045], b: [0.275, 0.408, -0.13], ra: 0.042, rb: 0.032 },
  { a: [0.09, 0.31, -0.055], b: [0.225, 0.33, -0.145], ra: 0.04, rb: 0.03 },
];
export function parts(s: Shape, p: V): Parts {
  const b = s.build, B = b.bulk ?? 1;
  const q: V = [Math.abs(p[0]), p[1], p[2]];
  const hips = ell(p, [0, 0.232, -0.07], [0.164 * B, 0.127 * B, 0.158 * B]);
  const chest = ell(p, [0, 0.245, 0.03], [0.15 * B, 0.128 * B, 0.118 * B]);
  let body = smin(hips, chest, 0.08);
  const legs = LEGS.map(({ z, at, r }) => {
    const [leg, h] = cap(q, [0.085 * B, 0.19, at * 0.96], [0.091 * B, 0.05, at], r, 0.054);
    let foot = ell(q, [0.091 * B, 0.034, at + 0.013], [0.061, 0.045, 0.068]);
    let whole = smin(leg, foot, 0.03);
    // Dedos: dos surcos cortos
    for (const x of [-0.02, 0.02]) whole = smax(whole, -cap(q, [0.091 * B + x, 0.006, at + 0.086], [0.091 * B + x * 0.9, 0.032, at + 0.082], 0.0062, 0.0035)[0], 0.007);
    body = smin(body, whole, 0.035);
    foot = Math.min(foot, h > 0.93 ? leg : 1);
    return { z, upper: leg + Math.max(0, h - 0.45) * 0.12, lower: leg + Math.max(0, 0.5 - h) * 0.12, foot };
  });
  body = smax(body, -p[1], 0.016); // planta apoyada
  let head = smin(ell(p, HEAD, b.head), ell(p, b.lowAt, b.low), 0.09);
  if (b.muzzle) head = smin(head, ell(p, b.muzzle.at, b.muzzle.r), b.muzzle.k);
  const e = ear(p, b.ear);
  const [tail, tailT] = chain(p, b.tail, 0.05);
  let wing = 1;
  if (b.wing) for (const w of WING) wing = smin(wing, cap(q, w.a, w.b, w.ra, w.rb)[0], 0.035);
  let trim = 1;
  for (const t of b.trims ?? []) {
    const f = t.flat ?? 1, side = t.a[0] ? q : p;
    trim = Math.min(trim, cap([side[0] / f, side[1], side[2]], [t.a[0] / f, t.a[1], t.a[2]], [t.b[0] / f, t.b[1], t.b[2]], t.ra, t.rb)[0] * f);
  }
  let all = smin(smin(smin(body, head, 0.022), e.d, 0.02), tail, 0.02);
  if (b.wing) all = smin(all, wing, 0.014);
  if (b.trims) all = smin(all, trim, 0.008);
  return { chest, hips, legs, head, ear: e.d, earT: e.t, inner: e.inner, tail, tailT, wing, trim, all };
}
/** A qué hueso toca cada pieza de color propio, para que se mueva con lo suyo. */
export function trimBone(s: Shape, p: V): string {
  let best = 1, bone = 'cabeza';
  const q: V = [Math.abs(p[0]), p[1], p[2]];
  for (const t of s.build.trims ?? []) { const d = cap(t.a[0] ? q : p, t.a, t.b, t.ra, t.rb)[0]; if (d < best) { best = d; bone = t.bone; } }
  return bone;
}

const front = (p: V, d: number) => Math.min(d, p[2] - 0.12);
/** Barriga y pecho claros, y calcetines. */
const belly = (p: V) => Math.min(spot(p[0], p[1], 0, 0.205, 0.092, 0.13), p[2] - 0.05, 0.325 - p[1]);
const sock = (p: V, y: number) => y - p[1];
const onBack = (p: V, w: Parts, d: number) => Math.min(0.375 - p[1], w.tail - 0.004, w.wing - 0.004, d);
const onEar = (w: Parts) => 0.006 - w.ear;
const smile = (y: number, w: number, dip: number): Line => ({ r: 0.0036, pts: Array.from({ length: 25 }, (_, i) => { const x = (i / 12 - 1) * w, t = Math.abs(x) / w; return [x, y - dip * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.06)) + dip * 0.2] as [number, number]; }) });

export function zones(s: Shape, p: V, w: Parts): Zones {
  return { pale: Math.min(s.pale(p, w), w.wing - 0.002, w.trim - 0.002), inner: s.build.wing ? -1 : w.inner, trim: Math.max(s.build.wing ? Math.max(0.004 - w.wing, w.inner) : -1, 0.003 - w.trim) };
}
export function marks(s: Shape, p: V, w: Parts): Marks {
  const ax = Math.abs(p[0]), off = Math.min(w.wing, w.trim) - 0.002;
  const long = s.build.tail.length > 2;
  // Rayas anchas y romas: frente, mejillas, lomo y cola
  const brow = Math.min(Math.max(spot(p[0], p[1], 0, 0.625, 0.0135, 0.062), spot(ax, p[1], 0.047, 0.625, 0.0125, 0.05, -0.18)), p[2] + 0.03, w.ear - 0.004);
  const cheek = s.build.ear.lean > 2 ? -1 : Math.min(ax - 0.1, w.ear - 0.004, Math.max(spot(p[2], p[1], 0.1, 0.488, 0.055, 0.0115, -0.1), spot(p[2], p[1], 0.095, 0.443, 0.05, 0.0115, 0.08)));
  const back = Math.min(0.355 - p[1], w.tail - 0.004, Math.max(...[-0.015, -0.085, -0.155].map((z) => Math.min(0.0145 * Math.min(1, (p[1] - 0.2) / 0.06) - Math.abs(p[2] - z - (0.3 - p[1]) * 0.12), p[1] - 0.205))));
  const ring = long ? Math.min(0.02 - w.tail, Math.max(...[0.42, 0.63].map((t) => 0.011 - Math.abs(w.tailT - t) * 0.21), s.paleTip ? -1 : (w.tailT - 0.84) * 0.21)) : -1;
  const mask = Math.min(p[2] - 0.1, Math.max(spot(ax, p[1], s.eye.x + 0.004, s.eye.y + 0.006, 0.066, 0.05, 0.16), spot(p[0], p[1], 0, s.eye.y + 0.008, 0.07, 0.03)));
  const [tip] = s.build.tail.at(-1)!, [near] = s.build.tail.at(-2)!;
  const l = Math.hypot(tip[1] - near[1], tip[2] - near[2]);
  const along = ((p[1] - tip[1]) * (tip[1] - near[1]) + (p[2] - tip[2]) * (tip[2] - near[2])) / l;
  const tips = Math.max(sock(p, 0.075), Math.min(0.015 - w.ear, (w.earT - 0.76) * s.build.ear.len), long && !s.paleTip ? Math.min(0.02 - w.tail, along + 0.022) : -1);
  return [Math.min(off, s.spots(p, w)), Math.min(off, Math.max(brow, cheek, back, ring)), Math.min(off, mask), Math.min(off, tips)];
}

export const FORMAS: Record<Id, Shape> = {
  gato: {
    build: {
      head: [0.2, 0.168, 0.172], low: [0.198, 0.122, 0.166], lowAt: [0, 0.435, 0.105],
      ear: { at: [0.112, 0.592, 0.075], lean: 0.4, yaw: 0.22, pitch: 0.05, len: 0.1, r0: 0.082, r1: 0.026, flat: 0.46, rim: 0.021, k: 0.022 },
      tail: [[[0, 0.25, -0.215], 0.036], [[0.012, 0.262, -0.275], 0.036], [[0.03, 0.312, -0.312], 0.036], [[0.045, 0.375, -0.31], 0.037], [[0.056, 0.425, -0.285], 0.037]],
    },
    pale: (p) => Math.max(front(p, spot(p[0], p[1], 0, 0.41, 0.084, 0.05)), belly(p), sock(p, 0.052)),
    spots: (p, w) => Math.max(p[0] > 0 ? onEar(w) : -1, Math.min(spot(p[0], p[1], 0.105, 0.545, 0.075, 0.085, 0.3), p[2] - 0.02), onBack(p, w, spot(p[2], p[1], -0.1, 0.33, 0.085, 0.08))),
    eye: { x: 0.083, y: 0.468, rx: 0.0175, ry: 0.0235 },
    nose: { y: 0.441, r: [0.0155, 0.0105, 0.01], color: '#c98279' },
    cheek: { x: 0.128, y: 0.422, r: 0.03 },
    lines: [smile(0.424, 0.034, 0.012)],
  },
  perro: {
    build: {
      head: [0.19, 0.172, 0.17], low: [0.2, 0.125, 0.168], lowAt: [0, 0.425, 0.105], muzzle: { at: [0, 0.412, 0.235], r: [0.088, 0.058, 0.062], k: 0.05 },
      ear: { at: [0.128, 0.622, 0.085], lean: 2.55, yaw: 0, pitch: 0.12, len: 0.215, r0: 0.072, r1: 0, oval: true, flat: 0.42, rim: 0, k: 0.016 },
      tail: [[[0, 0.27, -0.21], 0.036], [[0, 0.315, -0.255], 0.034], [[0, 0.365, -0.272], 0.028]],
    },
    pale: (p) => Math.max(front(p, spot(p[0], p[1], 0, 0.408, 0.092, 0.062)), belly(p), sock(p, 0.058)),
    spots: (p, w) => Math.max(Math.min(spot(p[0], p[1], 0.088, 0.49, 0.052, 0.062, -0.15), p[2] - 0.1), onBack(p, w, Math.min(p[0] + 0.05, spot(p[2], p[1], -0.105, 0.335, 0.08, 0.075))), onEar(w), Math.min(0.02 - w.tail, (p[1] - 0.342 - 0.3 * (p[2] + 0.265)) * 0.9)),
    eye: { x: 0.086, y: 0.482, rx: 0.017, ry: 0.0235 },
    nose: { y: 0.446, r: [0.029, 0.0205, 0.017], color: '#5b3d32' },
    cheek: { x: 0.138, y: 0.428, r: 0.03 },
    lines: [smile(0.41, 0.04, 0.014), { r: 0.0036, pts: [[0, 0.43], [0, 0.42], [0, 0.409]] }],
  },
  conejo: {
    build: {
      head: [0.182, 0.165, 0.166], low: [0.192, 0.124, 0.164], lowAt: [0, 0.432, 0.102],
      ear: { at: [0.066, 0.595, 0.065], lean: 0.2, yaw: 0.2, pitch: -0.12, len: 0.265, r0: 0.05, r1: 0, oval: true, flat: 0.55, rim: 0.017, k: 0.024 },
      tail: [[[0, 0.262, -0.235], 0.05], [[0, 0.272, -0.25], 0.052]],
    },
    pale: (p, w) => Math.max(front(p, spot(p[0], p[1], 0, 0.405, 0.07, 0.05)), belly(p), sock(p, 0.05), 0.008 - w.tail),
    spots: (p, w) => Math.max(onEar(w), Math.min(spot(Math.abs(p[0]), p[1], 0.098, 0.482, 0.05, 0.06, -0.15), p[2] - 0.1), onBack(p, w, spot(p[2], p[1], -0.12, 0.33, 0.1, 0.1))),
    eye: { x: 0.09, y: 0.47, rx: 0.017, ry: 0.0235 },
    nose: { y: 0.44, r: [0.0145, 0.01, 0.0095], color: '#cf8b80' },
    cheek: { x: 0.13, y: 0.425, r: 0.031 },
    lines: [smile(0.423, 0.028, 0.01)],
  },
  zorro: {
    build: {
      head: [0.196, 0.166, 0.17], low: [0.214, 0.108, 0.16], lowAt: [0, 0.428, 0.1], muzzle: { at: [0, 0.422, 0.23], r: [0.066, 0.045, 0.062], k: 0.06 },
      ear: { at: [0.112, 0.59, 0.07], lean: 0.33, yaw: 0.22, pitch: 0.02, len: 0.15, r0: 0.09, r1: 0.023, flat: 0.44, rim: 0.022, k: 0.022 },
      tail: [[[0, 0.235, -0.2], 0.034], [[0.01, 0.222, -0.27], 0.056], [[0.03, 0.26, -0.335], 0.072], [[0.05, 0.335, -0.365], 0.056], [[0.06, 0.41, -0.36], 0.016]],
    },
    pale: (p, w) => {
      const face = Math.min(0.432 + 0.5 * Math.max(0, Math.abs(p[0]) - 0.06) ** 1.35 - p[1], p[1] - 0.318, spot(p[2], p[1], 0.15, 0.4, 0.185, 0.1));
      return Math.max(face, belly(p), Math.min(0.02 - w.tail, p[1] - 0.325 + 0.009 * Math.sin(Math.atan2(p[0] - 0.045, p[2] + 0.35) * 5)));
    },
    spots: (p, w) => Math.max(p[0] > 0 ? onEar(w) : -1, Math.min(spot(p[0], p[1], 0.1, 0.56, 0.07, 0.07, 0.3), p[2] - 0.02), onBack(p, w, spot(p[2], p[1], -0.08, 0.33, 0.09, 0.08))),
    paleTip: true,
    eye: { x: 0.088, y: 0.476, rx: 0.017, ry: 0.0235 },
    nose: { y: 0.446, r: [0.0205, 0.0145, 0.0135], color: '#4b332c' },
    cheek: { x: 0.142, y: 0.432, r: 0.028 },
    lines: [smile(0.418, 0.03, 0.011)],
  },
  oso: {
    build: {
      head: [0.204, 0.17, 0.174], low: [0.208, 0.13, 0.17], lowAt: [0, 0.432, 0.1], bulk: 1.09,
      muzzle: { at: [0, 0.417, 0.232], r: [0.08, 0.056, 0.06], k: 0.035 },
      ear: { at: [0.128, 0.572, 0.065], lean: 0.72, yaw: 0.2, pitch: 0, len: 0.128, r0: 0.062, r1: 0, oval: true, flat: 0.5, rim: 0.019, k: 0.02 },
      tail: [[[0, 0.262, -0.235], 0.04], [[0, 0.272, -0.25], 0.041]],
    },
    pale: (p) => front(p, spot(p[0], p[1], 0, 0.412, 0.079, 0.056)),
    // Oreja, antifaz y patas, como un panda
    spots: (p, w) => Math.max(onEar(w), Math.min(spot(Math.abs(p[0]), p[1], 0.092, 0.474, 0.036, 0.05, -0.5), p[2] - 0.1), 0.17 - p[1], Math.min(0.36 - p[1], w.head, 0.05 - Math.abs(p[2] - 0.045))),
    eye: { x: 0.084, y: 0.48, rx: 0.0165, ry: 0.0225 },
    nose: { y: 0.449, r: [0.027, 0.019, 0.016], color: '#4a332d' },
    cheek: { x: 0.142, y: 0.43, r: 0.03 },
    lines: [smile(0.411, 0.034, 0.012), { r: 0.0036, pts: [[0, 0.434], [0, 0.424], [0, 0.41]] }],
  },
  dragon: {
    build: {
      head: [0.196, 0.166, 0.172], low: [0.204, 0.118, 0.166], lowAt: [0, 0.43, 0.105],
      muzzle: { at: [0, 0.425, 0.225], r: [0.098, 0.056, 0.066], k: 0.05 },
      ear: { at: [0.168, 0.535, 0.06], lean: 1.12, yaw: 0.35, pitch: 0, len: 0.12, r0: 0.042, r1: 0, oval: true, flat: 0.5, rim: 0.014, k: 0.02 },
      tail: [[[0, 0.225, -0.19], 0.075], [[0, 0.185, -0.27], 0.058], [[0, 0.2, -0.35], 0.042], [[0, 0.268, -0.4], 0.03], [[0, 0.335, -0.405], 0.021]],
      wing: true,
      trims: [
        { bone: 'cabeza', a: [0.082, 0.62, 0.062], b: [0.102, 0.705, 0.03], ra: 0.026, rb: 0.012 },
        { bone: 'cabeza', a: [0, 0.645, 0.11], b: [0, 0.688, 0.092], ra: 0.024, rb: 0.012, flat: 0.75 },
        { bone: 'cabeza', a: [0, 0.632, 0.03], b: [0, 0.68, 0.0], ra: 0.028, rb: 0.013, flat: 0.75 },
        { bone: 'cabeza', a: [0, 0.57, -0.045], b: [0, 0.605, -0.088], ra: 0.026, rb: 0.012, flat: 0.75 },
        { bone: 'cadera', a: [0, 0.35, -0.105], b: [0, 0.395, -0.125], ra: 0.026, rb: 0.012, flat: 0.75 },
        { bone: 'cadera', a: [0, 0.325, -0.18], b: [0, 0.362, -0.205], ra: 0.024, rb: 0.011, flat: 0.75 },
        { bone: 'cola', a: [0, 0.236, -0.29], b: [0, 0.268, -0.302], ra: 0.021, rb: 0.01, flat: 0.75 },
        { bone: 'cola', a: [0, 0.345, -0.405], b: [0, 0.405, -0.4], ra: 0.031, rb: 0.01, flat: 0.8 },
      ],
    },
    pale: (p) => Math.max(belly(p), Math.min(0.424 + 0.3 * Math.max(0, Math.abs(p[0]) - 0.05) - p[1], p[1] - 0.318, spot(p[2], p[1], 0.17, 0.4, 0.165, 0.1))),
    spots: (p, w) => Math.max(Math.min(p[2] - 0.02, w.ear - 0.002, Math.max(spot(p[0], p[1], 0.085, 0.578, 0.032, 0.026), spot(p[0], p[1], -0.1, 0.56, 0.022, 0.019), spot(p[0], p[1], -0.045, 0.606, 0.018, 0.015))), onBack(p, w, Math.max(spot(p[2], p[1], -0.09, 0.262, 0.03, 0.028), spot(p[2], p[1], -0.155, 0.285, 0.022, 0.021), spot(p[2], p[1], -0.15, 0.215, 0.018, 0.017)))),
    eye: { x: 0.09, y: 0.485, rx: 0.0175, ry: 0.024 },
    dots: [{ x: 0.026, y: 0.452, r: 0.0055 }],
    cheek: { x: 0.144, y: 0.436, r: 0.029 },
    lines: [smile(0.418, 0.032, 0.012)],
  },
};
