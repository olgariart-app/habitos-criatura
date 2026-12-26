// MUESTRA ARTÍSTICA (no forma parte de la app). Esculpe una mascota virtual inspirada en un fénec:
// formas suaves y orgánicas que se funden entre sí, en una malla continua con esqueleto.
// Uso: npx vite-node tools/arte/mascota.ts <salida.glb>
import { writeFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
import { surface, type V } from './malla';

const S = 1.5; // cabeza estilizada, sin llegar a dominar el cuerpo
const H: V = [0, 0.415, 0.165];
const hd = (x: number, y: number, z: number): V => [H[0] + x * S, H[1] + (y - 0.49) * S, H[2] + (z - 0.22) * S];

// --- Huesos: posición de reposo -------------------------------------------------------
type Bone = { name: string; parent: string | null; at: V };
const BONES: Bone[] = [
  { name: 'cadera', parent: null, at: [0, 0.262, -0.1] },
  { name: 'pecho', parent: 'cadera', at: [0, 0.262, 0.01] },
  { name: 'cuello', parent: 'pecho', at: [0, 0.3, 0.09] },
  { name: 'cabeza', parent: 'cuello', at: hd(0, 0.49, 0.215) },
  { name: 'cola1', parent: 'cadera', at: [0, 0.275, -0.18] },
  { name: 'cola2', parent: 'cola1', at: [0, 0.262, -0.29] },
  { name: 'cola3', parent: 'cola2', at: [0, 0.33, -0.4] },
];
for (const [s, n] of [[-1, 'I'], [1, 'D']] as const) {
  BONES.push(
    { name: `oreja${n}`, parent: 'cabeza', at: hd(s * 0.04, 0.562, 0.25) },
    { name: `brazo${n}`, parent: 'pecho', at: [s * 0.05, 0.235, 0.075] },
    { name: `antebrazo${n}`, parent: `brazo${n}`, at: [s * 0.054, 0.15, 0.072] },
    { name: `mano${n}`, parent: `antebrazo${n}`, at: [s * 0.055, 0.05, 0.078] },
    { name: `muslo${n}`, parent: 'cadera', at: [s * 0.052, 0.235, -0.11] },
    { name: `pierna${n}`, parent: `muslo${n}`, at: [s * 0.064, 0.15, -0.082] },
    { name: `cana${n}`, parent: `pierna${n}`, at: [s * 0.06, 0.075, -0.128] },
    { name: `pie${n}`, parent: `cana${n}`, at: [s * 0.06, 0.032, -0.115] },
  );
}
const boneId = (n: string) => BONES.findIndex((b) => b.name === n);

// --- Volúmenes ------------------------------------------------------------------------
/** Cápsula de `a` a `b` con radios distintos; `flat` estrecha a lo ancho. `k`: cuánto se funde. */
type Vol = { a: V; b: V; ra: number; rb: number; k: number; bone: number; flat: number };
const vols: Vol[] = [];
const cap = (bone: string, a: V, b: V, ra: number, rb: number, k = 0.03, flat = 1) => vols.push({ a, b, ra, rb, k, bone: boneId(bone), flat });

cap('pecho', [0, 0.268, 0.066], [0, 0.262, -0.02], 0.092, 0.088, 0.03, 0.95);
cap('cadera', [0, 0.262, -0.02], [0, 0.262, -0.112], 0.088, 0.093, 0.07, 0.96);
cap('pecho', [0, 0.3, 0.115], [0, 0.238, 0.142], 0.056, 0.026, 0.05); // pechera
cap('cuello', [0, 0.31, 0.09], [0, 0.385, 0.135], 0.07, 0.064, 0.05);
// Cabeza: un volumen ancho y blando, hocico corto y mejillas que acaban en punta
cap('cabeza', hd(0, 0.522, 0.228), hd(0, 0.514, 0.252), 0.066 * S, 0.062 * S, 0.03, 1.14);
cap('cabeza', hd(0, 0.5, 0.28), hd(0, 0.4925, 0.335), 0.036 * S, 0.0185 * S, 0.05, 1.05);
for (const s of [-1, 1]) {
  const n = s < 0 ? 'I' : 'D';
  cap('cabeza', hd(s * 0.044, 0.5, 0.252), hd(s * 0.088, 0.478, 0.226), 0.032 * S, 0.0045 * S, 0.03);
  cap('cabeza', hd(s * 0.044, 0.49, 0.25), hd(s * 0.074, 0.459, 0.232), 0.024 * S, 0.004 * S, 0.02);
  cap('cabeza', hd(s * 0.01, 0.4865, 0.322), hd(s * 0.011, 0.4865, 0.332), 0.0155 * S, 0.0145 * S, 0.014);
  // Patas cortas y llenas, con manos de una sola forma y dedos insinuados
  cap(`brazo${n}`, [s * 0.05, 0.235, 0.072], [s * 0.054, 0.15, 0.072], 0.05, 0.036, 0.04);
  cap(`antebrazo${n}`, [s * 0.054, 0.15, 0.072], [s * 0.055, 0.05, 0.078], 0.036, 0.0275, 0.03);
  cap(`mano${n}`, [s * 0.055, 0.029, 0.076], [s * 0.056, 0.027, 0.098], 0.031, 0.029, 0.02);
  cap(`muslo${n}`, [s * 0.05, 0.235, -0.112], [s * 0.064, 0.155, -0.086], 0.072, 0.05, 0.05);
  cap(`pierna${n}`, [s * 0.064, 0.15, -0.086], [s * 0.06, 0.075, -0.126], 0.046, 0.029, 0.03);
  cap(`cana${n}`, [s * 0.06, 0.075, -0.126], [s * 0.06, 0.036, -0.115], 0.029, 0.027, 0.02);
  cap(`pie${n}`, [s * 0.06, 0.029, -0.116], [s * 0.061, 0.027, -0.09], 0.031, 0.029, 0.02);
  for (const [x, z, bone] of [[0.056, 0.116, `mano${n}`], [0.061, -0.072, `pie${n}`]] as const) for (const dx of [-0.017, 0, 0.017]) cap(bone, [s * x + dx, 0.021, z - (dx ? 0.004 : 0)], [s * x + dx, 0.019, z + 0.004 - (dx ? 0.004 : 0)], 0.0145, 0.0135, 0.005);
}
// Cola: una pluma grande que sube, con mechones esculpidos en la punta
const TAIL: [V, number][] = [];
for (let i = 0; i <= 12; i++) {
  const t = i / 12;
  const at: V = [0, 0.27 - 0.075 * Math.sin(Math.PI * Math.min(1, t * 1.25)) + 0.27 * t ** 2.1, -0.175 - 0.33 * t + 0.1 * t ** 3];
  TAIL.push([at, 0.024 + 0.058 * Math.sin(Math.PI * Math.min(1, t * 1.02) ** 1.25) ** 0.9]);
}
TAIL.slice(0, -1).forEach(([at, r], i) => cap(`cola${i < 3 ? 1 : i < 7 ? 2 : 3}`, at, TAIL[i + 1][0], r, TAIL[i + 1][1], 0.02));
const [tx, ty, tz] = TAIL[10][0];
for (const [dx, dy, dz] of [[0, 0.115, -0.005], [0.03, 0.088, -0.022], [-0.03, 0.088, -0.022], [0, 0.085, 0.03]]) cap('cola3', [tx + dx * 0.4, ty + 0.01, tz + dz * 0.5], [tx + dx, ty + dy, tz + dz], 0.04, 0.004, 0.018);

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
  const o = hd(s * 0.043, 0.552, 0.232);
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
  return 0.03 * (1 - t) ** 0.5 + 0.045 * Math.sin(Math.PI * t ** 0.72) ** 0.8;
}
function ear(p: V, s: number): number {
  const [x, y, z] = earLocal(p, s);
  const t = Math.max(0, Math.min(1, y / EAR_H));
  const w = Math.max(0.002, earHalf(t));
  const cup = 0.95 * w * (1 - t * 0.55); // hondura
  const u = x / w;
  const zc = cup * (u * u - 1) * 0.9 + 0.012 - 0.02 * t * t;
  const thick = 0.0085 + 0.006 * (1 - t) ** 3;
  const out = Math.hypot(Math.max(0, Math.abs(x) - w), Math.max(0, y - EAR_H), Math.max(0, -y));
  return Math.hypot((z - zc) * 0.72, out) - thick;
}

function solid(p: V): number {
  let d = 1e9;
  for (const v of vols) d = smin(d, capsule(p, v), v.k);
  if (p[1] > 0.45) for (const s of [-1, 1]) d = smin(d, ear(p, s), 0.018);
  return d;
}

/** Cada ojo se asienta sobre la superficie y mira hacia donde mira ella, un poco más al frente. */
const EYES = [-1, 1].map((s) => {
  const r = 0.0215 * S;
  const p = hd(s * 0.0375, 0.516, 0.3);
  let n: V = [0, 0, 1];
  for (let i = 0; i < 8; i++) {
    const h = 0.004;
    n = [0, 1, 2].map((k) => { const a = [...p] as V, b = [...p] as V; a[k] += h; b[k] -= h; return solid(a) - solid(b); }) as V;
    const l = Math.hypot(...n);
    n = n.map((v) => v / l) as V;
    const d = solid(p);
    for (let k = 0; k < 3; k++) p[k] -= n[k] * d;
  }
  const at = p.map((v, k) => v - n[k] * r * 0.56) as V;
  const f: V = [n[0] * 0.95, n[1] * 0.7, n[2] + 0.05];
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
let { positions, indices } = surface(field, [-0.2, -0.004, -0.6], [0.2, 0.86, 0.42], step);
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
  const dEar = y > 0.45 ? ear(p, s) : 1;
  const isEar = dEar < best - 0.002 || (y > hd(0, 0.6, 0)[1]);
  best = Math.min(best, dEar);
  vols.forEach((v, k) => (w[v.bone] = Math.max(w[v.bone], Math.exp(-(ds[k] - best) / 0.011))));
  if (y > 0.45) w[boneId(s < 0 ? 'orejaI' : 'orejaD')] = Math.exp(-(dEar - best) / 0.011);
  const top = [...w.keys()].sort((a, b) => w[b] - w[a]).slice(0, 4);
  const sum = top.reduce((t, k) => t + w[k], 0);
  top.forEach((k, j) => { joints[i * 4 + j] = k; weights[i * 4 + j] = w[k] / sum; });
  const lead = BONES[top[0]].name;

  // Pelo: dirección, largo y color
  let dir: V = [0, -0.35, -1];
  let len = 0.007; // terciopelo; solo crece en mechones escogidos
  let cream = 0;
  let dark = 0;
  let skin = 0;
  if (/pecho|cadera/.test(lead)) {
    cream = Math.max(near(0.196, 0.182, y), near(0.105, 0.13, z) * near(0.07, 0.045, ax));
    len = mix(0.007, 0.016, near(0.1, 0.14, z) * near(0.06, 0.03, ax));
    dir = [s * 0.12, -0.55, -0.8];
  } else if (lead === 'cuello') {
    dir = [s * 0.25, -0.9, -0.4];
    cream = near(0.2, 0.6, n[2] - n[1] * 0.4 + (0.035 - ax) * 5);
    len = 0.009;
  } else if (/brazo|mano|muslo|pierna|cana|pie/.test(lead)) {
    dir = [0, -1, -0.2];
    len = mix(0.004, 0.007, near(0.03, 0.12, y));
    const sock = 0.098 + 0.007 * Math.sin(Math.atan2(n[0], n[2]) * 4);
    dark = near(sock + 0.006, sock - 0.006, y);
  } else if (lead.startsWith('cola')) {
    dir = [n[0] * 0.2, mix(-0.4, 1, near(0.2, 0.3, y)), mix(-1, -0.3, near(-0.3, -0.42, z))];
    len = mix(0.008, 0.017, near(-0.24, -0.36, z));
    const wave = 0.012 * Math.sin(Math.atan2(n[0], n[2]) * 5);
    cream = near(0.36 + wave, 0.378 + wave, y);
  } else if (isEar || lead.startsWith('oreja')) {
    const [ex, ey] = earLocal(p, s);
    const t = Math.max(0, Math.min(1, ey / EAR_H));
    const front = near(0, 0.3, n[2] + n[0] * s * 0.35);
    const inner = front * near(0.86, 0.66, Math.abs(ex) / Math.max(0.004, earHalf(t))) * near(1, 0.9, t);
    dir = [s * 0.2, 1, 0];
    len = mix(0.005, mix(0.013, 0.004, near(0.05, 0.4, t)), inner);
    cream = inner;
    skin = inner * near(0.05, 0.4, t) * 0.75;
    dark = near(0.8, 0.86, t) * (1 - inner);
  } else {
    const L: V = [x / S, (y - H[1]) / S + 0.49, (z - H[2]) / S + 0.22];
    dir = [s * 0.6, -0.1 - near(0.51, 0.48, L[1]) * 0.5, -0.9];
    const cheek = near(0.045, 0.07, Math.abs(L[0])) * near(0.52, 0.5, L[1]);
    len = mix(mix(0.0065, 0.003, near(0.3, 0.335, L[2])), 0.013, cheek);
    // Máscara limpia: hocico y mejillas claros, con una curva que sube hacia fuera
    const edge = 0.499 + 0.22 * Math.max(0, Math.abs(L[0]) - 0.03) - 0.5 * Math.max(0, 0.02 - Math.abs(L[0])) * 0;
    cream = near(edge + 0.003, edge - 0.003, L[1]);
    for (const e of EYES) {
      const q = Math.hypot(x - e.at[0], y - e.at[1], z - e.at[2]);
      len *= near(e.r * 1.12, e.r * 1.9, q);
      cream = Math.max(cream, near(0.0125, 0.0095, Math.hypot((x - e.at[0] + e.s * 0.004) * 0.62, y - e.at[1] - e.r * 1.72, 0)) * near(0.2, 0.5, n[2]));
    }
    const lip = Math.min(Math.hypot(Math.abs(L[0]) - 0.0105, L[1] - 0.4835) < 0.0105 && L[1] < 0.4835 ? Math.abs(Math.hypot(Math.abs(L[0]) - 0.0105, L[1] - 0.4835) - 0.0095) : 1, 1);
    dark = near(0.0016, 0.0006, lip) * near(0.32, 0.33, L[2]) * 0.8;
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
{
  const h = BONES[boneId('cabeza')].at;
  const at: V = hd(0, 0.5005, 0.4);
  while (solid(at) > 0) at[2] -= 0.0005;
  nodes[boneId('cabeza')].addChild(doc.createNode('nariz').setTranslation([0, at[1] - h[1], at[2] - h[2]]));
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
