// MUESTRA ARTÍSTICA (no forma parte de la app). Esculpe un fénec con volúmenes que se funden
// entre sí, saca una malla continua con esqueleto y la guarda como GLB.
// Uso: npx vite-node tools/arte/zorro.ts <salida.glb>
import { writeFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
import { surface, type V } from './malla';

const S = 1.16; // la cabeza, un poco mayor que la real
const H: V = [0, 0.49, 0.22];
const hd = (x: number, y: number, z: number): V => [H[0] + x * S, H[1] + (y - 0.49) * S, H[2] + (z - 0.22) * S];

// --- Huesos: posición de reposo -------------------------------------------------------
type Bone = { name: string; parent: string | null; at: V };
const BONES: Bone[] = [
  { name: 'cadera', parent: null, at: [0, 0.345, -0.16] },
  { name: 'pecho', parent: 'cadera', at: [0, 0.345, 0.02] },
  { name: 'cuello', parent: 'pecho', at: [0, 0.38, 0.15] },
  { name: 'cabeza', parent: 'cuello', at: hd(0, 0.49, 0.235) },
  { name: 'mandibula', parent: 'cabeza', at: hd(0, 0.49, 0.29) },
  { name: 'cola1', parent: 'cadera', at: [0, 0.365, -0.225] },
  { name: 'cola2', parent: 'cola1', at: [0, 0.32, -0.32] },
  { name: 'cola3', parent: 'cola2', at: [0, 0.22, -0.4] },
];
for (const [s, n] of [[-1, 'I'], [1, 'D']] as const) {
  BONES.push(
    { name: `oreja${n}`, parent: 'cabeza', at: hd(s * 0.04, 0.562, 0.25) },
    { name: `brazo${n}`, parent: 'pecho', at: [s * 0.05, 0.32, 0.125] },
    { name: `antebrazo${n}`, parent: `brazo${n}`, at: [s * 0.053, 0.232, 0.1] },
    { name: `mano${n}`, parent: `antebrazo${n}`, at: [s * 0.05, 0.075, 0.137] },
    { name: `muslo${n}`, parent: 'cadera', at: [s * 0.046, 0.325, -0.165] },
    { name: `pierna${n}`, parent: `muslo${n}`, at: [s * 0.062, 0.222, -0.118] },
    { name: `cana${n}`, parent: `pierna${n}`, at: [s * 0.054, 0.128, -0.232] },
    { name: `pie${n}`, parent: `cana${n}`, at: [s * 0.053, 0.032, -0.2] },
  );
}
const boneId = (n: string) => BONES.findIndex((b) => b.name === n);

// --- Volúmenes ------------------------------------------------------------------------
/** Cápsula de `a` a `b` con radios distintos; `flat` estrecha a lo ancho. `k`: cuánto se funde. */
type Vol = { a: V; b: V; ra: number; rb: number; k: number; bone: number; flat: number };
const vols: Vol[] = [];
const cap = (bone: string, a: V, b: V, ra: number, rb: number, k = 0.03, flat = 1) => vols.push({ a, b, ra, rb, k, bone: boneId(bone), flat });

cap('pecho', [0, 0.332, 0.115], [0, 0.337, 0.0], 0.09, 0.083, 0.03, 0.82);
cap('cadera', [0, 0.343, 0.0], [0, 0.35, -0.15], 0.08, 0.074, 0.06, 0.84);
cap('cadera', [0, 0.344, -0.16], [0, 0.342, -0.192], 0.076, 0.066, 0.05, 0.92);
cap('pecho', [0, 0.31, 0.15], [0, 0.35, 0.165], 0.06, 0.058, 0.04, 0.9);
cap('cuello', [0, 0.37, 0.14], [0, 0.455, 0.205], 0.066, 0.052, 0.045, 0.92);
// Cabeza: cráneo, cejas, pómulos, hocico y mandíbula
cap('cabeza', hd(0, 0.522, 0.25), hd(0, 0.52, 0.272), 0.063 * S, 0.056 * S, 0.03, 1.08);
cap('cabeza', hd(0, 0.505, 0.3), hd(0, 0.4935, 0.372), 0.034 * S, 0.0165 * S, 0.034, 0.92);
cap('mandibula', hd(0, 0.489, 0.285), hd(0, 0.4785, 0.352), 0.027 * S, 0.0115 * S, 0.012);
for (const s of [-1, 1]) {
  const n = s < 0 ? 'I' : 'D';
  cap('cabeza', hd(s * 0.036, 0.497, 0.262), hd(s * 0.026, 0.494, 0.3), 0.033 * S, 0.021 * S, 0.028);
  cap('cabeza', hd(s * 0.017, 0.543, 0.288), hd(s * 0.036, 0.535, 0.278), 0.0135 * S, 0.0125 * S, 0.02);
  cap('cabeza', hd(s * 0.0085, 0.4895, 0.355), hd(s * 0.009, 0.489, 0.368), 0.0125 * S, 0.0105 * S, 0.008);
  // Extremidades delanteras
  cap(`brazo${n}`, [s * 0.046, 0.33, 0.115], [s * 0.054, 0.235, 0.102], 0.053, 0.031, 0.035);
  cap(`antebrazo${n}`, [s * 0.053, 0.235, 0.102], [s * 0.05, 0.085, 0.135], 0.028, 0.0165, 0.02);
  cap(`mano${n}`, [s * 0.05, 0.085, 0.135], [s * 0.051, 0.03, 0.142], 0.0168, 0.0175, 0.012);
  // Traseras: muslo, pierna, corvejón y caña
  cap(`muslo${n}`, [s * 0.043, 0.325, -0.172], [s * 0.062, 0.23, -0.128], 0.07, 0.042, 0.04, 0.85);
  cap(`pierna${n}`, [s * 0.062, 0.225, -0.125], [s * 0.054, 0.13, -0.23], 0.04, 0.0175, 0.02);
  cap(`cana${n}`, [s * 0.054, 0.13, -0.232], [s * 0.053, 0.035, -0.205], 0.0175, 0.0165, 0.012);
  for (const [z, bone] of [[0.152, `mano${n}`], [-0.196, `pie${n}`]] as const) {
    const x = s * (z > 0 ? 0.051 : 0.053);
    cap(bone, [x, 0.022, z - 0.004], [x, 0.02, z + 0.012], 0.019, 0.017, 0.008);
    for (const [dx, dz] of [[-0.0155, 0.018], [-0.0055, 0.026], [0.0055, 0.026], [0.0155, 0.018]]) cap(bone, [x + dx, 0.0135, z + dz - 0.01], [x + dx * 1.05, 0.0118, z + dz], 0.0088, 0.0082, 0.0035);
  }
}
const TAIL: [V, number][] = [];
for (let i = 0; i <= 10; i++) {
  const t = i / 10;
  const at: V = [0, 0.358 - 0.02 * t - 0.27 * t * t * (1.6 - 0.6 * t), -0.21 - 0.36 * t + 0.09 * t * t];
  TAIL.push([at, 0.021 + 0.03 * Math.sin(Math.PI * Math.min(1, t * 1.06) ** 0.85) + 0.004 * (1 - t)]);
}
TAIL.slice(0, -1).forEach(([at, r], i) => cap(`cola${i < 3 ? 1 : i < 6 ? 2 : 3}`, at, TAIL[i + 1][0], r, TAIL[i + 1][1], 0.012));

function capsule(p: V, v: Vol): number {
  const ax = v.a[0], w = v.flat;
  const px = (p[0] - ax) / w, py = p[1] - v.a[1], pz = p[2] - v.a[2];
  const bx = (v.b[0] - ax) / w, by = v.b[1] - v.a[1], bz = v.b[2] - v.a[2];
  const h = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
  return (Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (v.ra + (v.rb - v.ra) * h)) * Math.min(1, w);
}
const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * k) / 4;
};

/** Oreja: hoja acopada, abierta hacia delante y un poco hacia fuera. */
const EAR_H = 0.172;
function earLocal(p: V, s: number): V {
  const o = hd(s * 0.045, 0.545, 0.25);
  let [x, y, z] = [(p[0] - o[0]) * s, p[1] - o[1], p[2] - o[2]];
  const rot = (a: number, b: number, t: number) => [a * Math.cos(t) - b * Math.sin(t), a * Math.sin(t) + b * Math.cos(t)];
  [x, y] = rot(x, y, 0.42); // abiertas hacia los lados
  [z, x] = rot(z, x, -0.42); // giradas hacia fuera
  [z, y] = rot(z, y, -0.1);
  return [x, y, z];
}
function earHalf(t: number): number { // media anchura a lo largo de la oreja
  if (t <= 0) return 0.025;
  if (t >= 1) return 0;
  return 0.025 * (1 - t) ** 0.5 + 0.039 * Math.sin(Math.PI * t ** 0.76) ** 0.85;
}
function ear(p: V, s: number): number {
  const [x, y, z] = earLocal(p, s);
  const t = Math.max(0, Math.min(1, y / EAR_H));
  const w = Math.max(0.002, earHalf(t));
  const cup = 0.95 * w * (1 - t * 0.55); // hondura
  const u = x / w;
  const zc = cup * (u * u - 1) * 0.9 + 0.012 - 0.02 * t * t;
  const thick = 0.0042 + 0.006 * (1 - t) ** 3;
  const out = Math.hypot(Math.max(0, Math.abs(x) - w), Math.max(0, y - EAR_H), Math.max(0, -y));
  return Math.hypot((z - zc) * 0.72, out) - thick;
}

function solid(p: V): number {
  let d = 1e9;
  for (const v of vols) d = smin(d, capsule(p, v), v.k);
  if (p[1] > 0.5) for (const s of [-1, 1]) d = smin(d, ear(p, s), 0.018);
  return d;
}

/** Cada ojo se asienta sobre la superficie y mira hacia donde mira ella, un poco más al frente. */
const EYES = [-1, 1].map((s) => {
  const r = 0.0158 * S;
  const p = hd(s * 0.036, 0.522, 0.306);
  let n: V = [0, 0, 1];
  for (let i = 0; i < 8; i++) {
    const h = 0.004;
    n = [0, 1, 2].map((k) => { const a = [...p] as V, b = [...p] as V; a[k] += h; b[k] -= h; return solid(a) - solid(b); }) as V;
    const l = Math.hypot(...n);
    n = n.map((v) => v / l) as V;
    const d = solid(p);
    for (let k = 0; k < 3; k++) p[k] -= n[k] * d;
  }
  const at = p.map((v, k) => v - n[k] * r * 0.52) as V;
  const f: V = [n[0] * 0.72, n[1] * 0.45, n[2] + 0.12];
  const l = Math.hypot(...f);
  return { s, r, n: f.map((v) => v / l) as V, at };
});

function field(p: V): number {
  let d = solid(p);
  for (const e of EYES) d = Math.max(d, e.r * 0.98 - Math.hypot(p[0] - e.at[0], p[1] - e.at[1], p[2] - e.at[2]));
  return d;
}

// --- Malla ----------------------------------------------------------------------------
const step = 0.0036;
let { positions, indices } = surface(field, [-0.17, -0.004, -0.53], [0.17, 0.82, 0.45], step);
await MeshoptSimplifier.ready;
const [simple] = MeshoptSimplifier.simplify(new Uint32Array(indices), new Float32Array(positions), 3, 18000 * 3, 0.004, ['LockBorder']);
const remap = new Map<number, number>();
const pos: number[] = [];
const idx: number[] = [];
for (const i of simple) {
  let j = remap.get(i);
  if (j === undefined) {
    j = remap.size;
    remap.set(i, j);
    pos.push(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]);
  }
  idx.push(j);
}
const count = pos.length / 3;
const grad = (p: V, e = 0.0012): V => {
  const g: V = [field([p[0] + e, p[1], p[2]]) - field([p[0] - e, p[1], p[2]]), field([p[0], p[1] + e, p[2]]) - field([p[0], p[1] - e, p[2]]), field([p[0], p[1], p[2] + e]) - field([p[0], p[1], p[2] - e])];
  const l = Math.hypot(...g) || 1;
  return [g[0] / l, g[1] / l, g[2] / l];
};
const near = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const normal = new Float32Array(count * 3);
const comb = new Float32Array(count * 3); // hacia dónde cae el pelo
const fur = new Float32Array(count * 4); // largo · crema · oscuro · oclusión
const joints = new Uint8Array(count * 4);
const weights = new Float32Array(count * 4);
for (let i = 0; i < count; i++) {
  const p: V = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  const n = grad(p);
  normal.set(n, i * 3);
  const [x, y, z] = p;
  const ax = Math.abs(x);
  const s = x < 0 ? -1 : 1;
  // Pesos: el volumen más cercano manda y los vecinos se mezclan
  const w = new Float32Array(BONES.length);
  const ds = vols.map((v) => capsule(p, v));
  let best = Math.min(...ds);
  const dEar = y > 0.5 ? ear(p, s) : 1;
  const isEar = dEar < best - 0.002 || (y > hd(0, 0.6, 0)[1]);
  best = Math.min(best, dEar);
  vols.forEach((v, k) => (w[v.bone] = Math.max(w[v.bone], Math.exp(-(ds[k] - best) / 0.011))));
  if (y > 0.5) w[boneId(s < 0 ? 'orejaI' : 'orejaD')] = Math.exp(-(dEar - best) / 0.011);
  const top = [...w.keys()].sort((a, b) => w[b] - w[a]).slice(0, 4);
  const sum = top.reduce((t, k) => t + w[k], 0);
  top.forEach((k, j) => { joints[i * 4 + j] = k; weights[i * 4 + j] = w[k] / sum; });
  const lead = BONES[top[0]].name;

  // Pelo: dirección, largo y color
  let dir: V = [0, -0.35, -1];
  let len = 0.021;
  let cream = 0;
  let dark = 0;
  let skin = 0; // piel rosada a la vista en el interior de la oreja
  const under = near(0.1, -0.75, n[1]); // cara inferior
  if (/pecho|cadera/.test(lead)) {
    cream = Math.max(near(0.3, 0.262, y - 0.02 * ax) , under * near(0.36, 0.28, y));
    len = mix(0.02, 0.027, near(0.06, 0.17, z));
    dir = [s * 0.12, -0.45, -1];
    dark = near(0.55, 0.95, n[1]) * 0.35;
  } else if (lead === 'cuello') {
    len = mix(0.031, 0.012, near(0.03, 0.012, Math.abs((y - 0.418) * 0.81 + (z - 0.174) * 0.58)));
    dir = [s * 0.25, -0.9, -0.5];
    cream = near(-0.1, 0.5, n[2] - n[1] * 0.5 + (0.03 - ax) * 6);
  } else if (/brazo|mano/.test(lead) || /muslo|pierna|cana|pie/.test(lead)) {
    dir = [0, -1, lead.startsWith('muslo') ? -0.55 : -0.15];
    len = mix(0.0045, 0.015, near(0.06, 0.3, y));
    cream = Math.max(near(0.25, -0.5, n[0] * s) * 0.9, near(0.17, 0.04, y) * 0.75);
  } else if (lead.startsWith('cola')) {
    const k = near(0.35, 0.1, y);
    dir = [0, mix(-0.35, -0.8, k), mix(-1, -0.55, k)];
    len = mix(0.02, 0.046, near(-0.23, -0.33, z)) * mix(1, 0.75, near(0.13, 0.08, y));
    cream = under * 0.35;
    dark = Math.max(near(0.16, 0.1, y), near(0.6, 0.98, n[1]) * 0.35);
  } else if (isEar || lead.startsWith('oreja')) {
    const [ex, ey, ez] = earLocal(p, s);
    const t = Math.max(0, Math.min(1, ey / EAR_H));
    const front = near(-0.1, 0.35, n[2] + n[0] * s * 0.35);
    const rim = near(0.7, 0.95, Math.abs(ex) / Math.max(0.004, earHalf(t)));
    void ez;
    dir = [s * 0.2, 1, 0];
    len = front > 0.5 ? mix(mix(0.012, 0.003, near(0.0, 0.5, t)), 0.006, rim) : 0.006;
    cream = front * mix(1, 0.8, rim);
    skin = front * (1 - rim) * near(0.02, 0.3, t);
    dark = near(0.86, 1, t) * 0.3 * (1 - front);
    fur[i * 4 + 3] = 1;
  } else {
    // Cabeza: el pelo nace en la nariz y va hacia atrás
    const L: V = [x / S, (y - H[1]) / S + 0.49, (z - H[2]) / S + 0.22];
    const muzzle = near(0.3, 0.345, L[2]);
    dir = [s * 0.45, 0.12 - near(0.51, 0.48, L[1]) * 0.6, -1];
    const cheek = near(0.024, 0.05, Math.abs(L[0])) * near(0.525, 0.49, L[1]) * near(0.31, 0.27, L[2]);
    len = mix(mix(0.0085, 0.003, muzzle), 0.021, cheek);
    const low = near(0.512, 0.496, L[1] + (Math.abs(L[0]) < 0.012 ? -0.004 : 0));
    cream = Math.max(low, cheek * 0.9, near(0.35, 0.8, muzzle) * near(0.011, 0.018, Math.abs(L[0])) * near(0.514, 0.5, L[1]) * 0.9);
    // manchas claras sobre los ojos y lagrimal oscuro
    for (const e of EYES) {
      const dx = (x - e.at[0]) * e.s, dy = y - e.at[1], dz = z - e.at[2];
      const q = Math.hypot(dx, dy, dz);
      len *= mix(0, 1, near(e.r * 1.25, e.r * 2.6, q));
      dark = Math.max(dark, near(e.r * 1.5, e.r * 1.1, q) * 0.8, near(0.0055, 0.0015, Math.abs(dx + 0.012 + (-dy - 0.012) * 0.45)) * near(-0.008, -0.016, dy) * near(-0.05, -0.036, dy) * near(0.2, 0.7, n[2]) * 0.55);
      cream = Math.max(cream, near(0.012, 0.005, Math.hypot(dx * 0.6, dy - 0.027, dz * 0.6)) * 0.55);
    }
    // boca
    const lip = Math.abs(L[1] - (0.4835 + 0.06 * (0.36 - L[2]) - Math.abs(L[0]) * 0.12));
    dark = Math.max(dark, near(0.0022, 0.0008, lip) * near(0.318, 0.33, L[2]) * 0.8);
  }
  fur.set([len, Math.max(0, Math.min(1, cream)) + (skin > 0.01 ? 1 + skin : 0), Math.max(0, Math.min(1, dark))], i * 4);
  // Oclusión: cuánto sube el campo al separarse de la superficie
  let ao = 0;
  for (const [h, g] of [[0.012, 0.35], [0.03, 0.35], [0.06, 0.3]]) ao += g * Math.min(1, Math.max(0, field([x + n[0] * h, y + n[1] * h, z + n[2] * h]) / h));
  fur[i * 4 + 3] = ao;
  const dot = dir[0] * n[0] + dir[1] * n[1] + dir[2] * n[2];
  const c: V = [dir[0] - n[0] * dot, dir[1] - n[1] * dot, dir[2] - n[2] * dot];
  const l = Math.hypot(...c) || 1;
  comb.set([c[0] / l, c[1] / l, c[2] / l], i * 3);
}

// --- GLB ------------------------------------------------------------------------------
const doc = new Document();
const buf = doc.createBuffer();
const acc = (type: 'VEC3' | 'VEC4' | 'SCALAR' | 'MAT4', a: Float32Array<ArrayBuffer> | Uint16Array<ArrayBuffer> | Uint8Array<ArrayBuffer>) => doc.createAccessor().setType(type).setArray(a).setBuffer(buf);
const prim = doc
  .createPrimitive()
  .setAttribute('POSITION', acc('VEC3', new Float32Array(pos)))
  .setAttribute('NORMAL', acc('VEC3', normal))
  .setAttribute('_COMB', acc('VEC3', comb))
  .setAttribute('_FUR', acc('VEC4', fur))
  .setAttribute('JOINTS_0', acc('VEC4', joints))
  .setAttribute('WEIGHTS_0', acc('VEC4', weights))
  .setIndices(acc('SCALAR', new Uint16Array(idx)));
const scene = doc.createScene();
const nodes = BONES.map((b) => {
  const parent = BONES.find((q) => q.name === b.parent)?.at ?? [0, 0, 0];
  return doc.createNode(b.name).setTranslation([b.at[0] - parent[0], b.at[1] - parent[1], b.at[2] - parent[2]]);
});
BONES.forEach((b, i) => (b.parent ? nodes[boneId(b.parent)] : scene).addChild(nodes[i]));
for (const e of EYES) {
  const h = BONES.find((b) => b.name === 'cabeza')!.at;
  const q = [-e.n[1], e.n[0], 0, 1 + e.n[2]]; // giro de +Z a la normal
  const l = Math.hypot(...q);
  nodes[boneId('cabeza')].addChild(doc.createNode(e.s < 0 ? 'ojoI' : 'ojoD').setTranslation([e.at[0] - h[0], e.at[1] - h[1], e.at[2] - h[2]]).setRotation(q.map((v) => v / l) as [number, number, number, number]).setExtras({ r: e.r }));
}
console.log('ojos', EYES.map((e) => e.n.map((v) => v.toFixed(2)).join(' ')));
const inv = new Float32Array(BONES.length * 16);
BONES.forEach((b, i) => inv.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -b.at[0], -b.at[1], -b.at[2], 1], i * 16));
const skin = doc.createSkin().setInverseBindMatrices(acc('MAT4', inv));
nodes.forEach((n) => skin.addJoint(n));
scene.addChild(doc.createNode('cuerpo').setMesh(doc.createMesh('cuerpo').addPrimitive(prim)).setSkin(skin));
const out = await new NodeIO().writeBinary(doc);
writeFileSync(process.argv[2] ?? process.argv.at(-1)!, out);
console.log('vértices', count, 'triángulos', idx.length / 3, 'KB', Math.round(out.length / 1024));
