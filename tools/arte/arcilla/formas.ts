// PRUEBA DE ESTILO (no forma parte de la app). Animales a cuatro patas de formas llenas y lisas, acabado
// mate con grano fino. Aquí, las formas y las zonas de color de cada especie; `esculpir.ts` hace la malla.
import type { V } from '../malla';

export type Id = 'gato' | 'perro' | 'conejo' | 'zorro';
/** Cuánto se entra en cada zona de color; negativo, fuera. El borde queda nítido porque lo recorta el material. */
export type Zones = { pale: number; mark: number; inner: number; dark: number };
export type Line = { pts: [number, number][]; r: number };
export type Shape = {
  parts(p: V): { rest: number; ear: number; inner: number; tail: number; tailT: number };
  zones(p: V, w: { ear: number; inner: number; tail: number; tailT: number }): Zones;
  eye: { x: number; y: number; rx: number; ry: number };
  nose: { y: number; r: V };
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
type Ear = { at: V; lean: number; yaw: number; pitch: number; len: number; r0: number; r1: number; /** Oreja ovalada en lugar de triangular. */ oval?: boolean; flat: number; rim: number; k: number };
function ear(p: V, e: Ear): { d: number; inner: number } {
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
  if (!e.rim) return { d: outer, inner: -1 };
  const hole = leaf(e.rim, 0.75 * e.r0) * Math.sqrt(e.flat);
  return { d: smax(outer, -hole, 0.012), inner: Math.min(0.006 - hole, z + 0.004) };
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
type Build = { head: V; low: V; lowAt: V; muzzle?: { at: V; r: V; k: number }; earK: number };
const HEAD: V = [0, 0.485, 0.095];
function base(p: V, b: Build): number {
  const q: V = [Math.abs(p[0]), p[1], p[2]];
  let body = smin(ell(p, [0, 0.232, -0.07], [0.164, 0.127, 0.158]), ell(p, [0, 0.245, 0.03], [0.15, 0.128, 0.118]), 0.08);
  for (const [z, r] of [[0.06, 0.058], [-0.148, 0.063]]) {
    const leg = cap(q, [0.085, 0.19, z * 0.96], [0.091, 0.05, z], r, 0.054)[0];
    let foot = smin(leg, ell(q, [0.091, 0.034, z + 0.013], [0.061, 0.045, 0.068]), 0.03);
    // Dedos: dos surcos cortos
    for (const x of [-0.02, 0.02]) foot = smax(foot, -cap(q, [0.091 + x, 0.006, z + 0.086], [0.091 + x * 0.9, 0.032, z + 0.082], 0.0062, 0.0035)[0], 0.007);
    body = smin(body, foot, 0.035);
  }
  body = smax(body, -p[1], 0.016); // planta apoyada
  let head = smin(ell(p, HEAD, b.head), ell(p, b.lowAt, b.low), 0.09);
  if (b.muzzle) head = smin(head, ell(p, b.muzzle.at, b.muzzle.r), b.muzzle.k);
  return smin(body, head, 0.022);
}
function build(b: Build, e: Ear, tail: [V, number][]): Shape['parts'] {
  return (p) => {
    const w = ear(p, e);
    const [t, tt] = chain(p, tail, 0.05);
    return { rest: base(p, b), ear: w.d, inner: w.inner, tail: t, tailT: tt };
  };
}
const front = (p: V, d: number) => (Math.min(d, p[2] - 0.12));
/** Barriga y pecho claros, y calcetines. */
const belly = (p: V) => Math.min(spot(p[0], p[1], 0, 0.205, 0.092, 0.13), p[2] - 0.05, 0.325 - p[1]);
const sock = (p: V, y: number) => y - p[1];
const smile = (y: number, w: number, dip: number): Line => ({ r: 0.0036, pts: Array.from({ length: 25 }, (_, i) => { const x = (i / 12 - 1) * w, t = Math.abs(x) / w; return [x, y - dip * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.06)) + dip * 0.2] as [number, number]; }) });

export const FORMAS: Record<Id, Shape> = {
  gato: {
    parts: build(
      { head: [0.2, 0.168, 0.172], low: [0.198, 0.122, 0.166], lowAt: [0, 0.435, 0.105], earK: 0.02 },
      { at: [0.112, 0.592, 0.075], lean: 0.4, yaw: 0.22, pitch: 0.05, len: 0.1, r0: 0.082, r1: 0.026, flat: 0.46, rim: 0.021, k: 0.022 },
      [[[0, 0.25, -0.215], 0.036], [[0.012, 0.262, -0.275], 0.036], [[0.03, 0.312, -0.312], 0.036], [[0.045, 0.375, -0.31], 0.037], [[0.056, 0.425, -0.285], 0.037]],
    ),
    zones(p, w) {
      const ax = Math.abs(p[0]);
      // Rayas anchas y romas: frente, mejillas, lomo y cola
      const brow = Math.min(Math.max(spot(p[0], p[1], 0, 0.625, 0.0135, 0.062), spot(ax, p[1], 0.047, 0.625, 0.0125, 0.05, -0.18)), p[2] + 0.03);
      const cheek = Math.min(ax - 0.1, Math.max(spot(p[2], p[1], 0.1, 0.488, 0.055, 0.0115, -0.1), spot(p[2], p[1], 0.095, 0.443, 0.05, 0.0115, 0.08)));
      const back = Math.min(0.355 - p[1], w.tail - 0.004, Math.max(...[-0.015, -0.085, -0.155].map((z) => Math.min(0.0145 * Math.min(1, (p[1] - 0.2) / 0.06) - Math.abs(p[2] - z - (0.3 - p[1]) * 0.12), p[1] - 0.205))));
      const ring = Math.min(0.02 - w.tail, Math.max(...[0.42, 0.63].map((t) => 0.011 - Math.abs(w.tailT - t) * 0.21), (w.tailT - 0.84) * 0.21));
      return { pale: Math.max(front(p, spot(p[0], p[1], 0, 0.41, 0.084, 0.05)), belly(p), sock(p, 0.052)), mark: Math.max(brow, cheek, back, ring), inner: w.inner, dark: -1 };
    },
    eye: { x: 0.083, y: 0.468, rx: 0.0175, ry: 0.0235 },
    nose: { y: 0.441, r: [0.0155, 0.0105, 0.01] },
    cheek: { x: 0.128, y: 0.422, r: 0.03 },
    lines: [smile(0.424, 0.034, 0.012)],
  },
  perro: {
    parts: build(
      { head: [0.19, 0.172, 0.17], low: [0.2, 0.125, 0.168], lowAt: [0, 0.425, 0.105], muzzle: { at: [0, 0.412, 0.235], r: [0.088, 0.058, 0.062], k: 0.05 }, earK: 0.02 },
      { at: [0.128, 0.622, 0.085], lean: 2.55, yaw: 0, pitch: 0.12, len: 0.215, r0: 0.072, r1: 0, oval: true, flat: 0.42, rim: 0, k: 0.016 },
      [[[0, 0.27, -0.21], 0.036], [[0, 0.315, -0.255], 0.034], [[0, 0.365, -0.272], 0.028]],
    ),
    zones(p, w) {
      const patch = Math.min(spot(p[0], p[1], 0.088, 0.49, 0.052, 0.062, -0.15), p[2] - 0.1);
      const back = Math.min(0.375 - p[1], p[0] + 0.05, w.tail - 0.004, spot(p[2], p[1], -0.105, 0.335, 0.08, 0.075));
      return { pale: Math.max(front(p, spot(p[0], p[1], 0, 0.408, 0.092, 0.062)), belly(p), sock(p, 0.058)), mark: Math.max(patch, back, 0.006 - w.ear, Math.min(0.02 - w.tail, (p[1] - 0.342 - 0.3 * (p[2] + 0.265)) * 0.9)), inner: -1, dark: -1 };
    },
    eye: { x: 0.086, y: 0.482, rx: 0.017, ry: 0.0235 },
    nose: { y: 0.446, r: [0.029, 0.0205, 0.017] },
    cheek: { x: 0.138, y: 0.428, r: 0.03 },
    lines: [smile(0.41, 0.04, 0.014), { r: 0.0036, pts: [[0, 0.43], [0, 0.42], [0, 0.409]] }],
  },
  conejo: {
    parts: build(
      { head: [0.182, 0.165, 0.166], low: [0.192, 0.124, 0.164], lowAt: [0, 0.432, 0.102], earK: 0.02 },
      { at: [0.066, 0.595, 0.065], lean: 0.2, yaw: 0.2, pitch: -0.12, len: 0.265, r0: 0.05, r1: 0, oval: true, flat: 0.55, rim: 0.017, k: 0.024 },
      [[[0, 0.262, -0.235], 0.05], [[0, 0.272, -0.25], 0.052]],
    ),
    zones: (p, w) => ({ pale: Math.max(front(p, spot(p[0], p[1], 0, 0.405, 0.07, 0.05)), belly(p), sock(p, 0.05), 0.008 - w.tail), mark: -1, inner: w.inner, dark: -1 }),
    eye: { x: 0.09, y: 0.47, rx: 0.017, ry: 0.0235 },
    nose: { y: 0.44, r: [0.0145, 0.01, 0.0095] },
    cheek: { x: 0.13, y: 0.425, r: 0.031 },
    lines: [smile(0.423, 0.028, 0.01)],
  },
  zorro: {
    parts: build(
      { head: [0.196, 0.166, 0.17], low: [0.214, 0.108, 0.16], lowAt: [0, 0.428, 0.1], muzzle: { at: [0, 0.422, 0.23], r: [0.066, 0.045, 0.062], k: 0.06 }, earK: 0.02 },
      { at: [0.112, 0.59, 0.07], lean: 0.33, yaw: 0.22, pitch: 0.02, len: 0.15, r0: 0.09, r1: 0.023, flat: 0.44, rim: 0.022, k: 0.022 },
      [[[0, 0.235, -0.2], 0.034], [[0.01, 0.222, -0.27], 0.056], [[0.03, 0.26, -0.335], 0.072], [[0.05, 0.335, -0.365], 0.056], [[0.06, 0.41, -0.36], 0.016]],
    ),
    zones(p, w) {
      const ax = Math.abs(p[0]);
      const face = Math.min(0.432 + 0.5 * Math.max(0, ax - 0.06) ** 1.35 - p[1], p[1] - 0.318, spot(p[2], p[1], 0.15, 0.4, 0.185, 0.1));
      const tip = p[1] - 0.325 + 0.009 * Math.sin(Math.atan2(p[0] - 0.045, p[2] + 0.35) * 5);
      return { pale: Math.max(face, belly(p), Math.min(0.02 - w.tail, tip)), mark: -1, inner: w.inner, dark: Math.max(sock(p, 0.075), Math.min(0.015 - w.ear, p[1] - 0.715)) };
    },
    eye: { x: 0.088, y: 0.476, rx: 0.017, ry: 0.0235 },
    nose: { y: 0.446, r: [0.0205, 0.0145, 0.0135] },
    cheek: { x: 0.142, y: 0.432, r: 0.028 },
    lines: [smile(0.418, 0.03, 0.011)],
  },
};
/** Todo unido. Las orejas y la cola se funden poco para que se lean como piezas modeladas. */
export function field(s: Shape, p: V): number {
  const w = s.parts(p);
  return smin(smin(w.rest, w.ear, 0.02), w.tail, 0.02);
}
