// MUESTRA ARTÍSTICA (no forma parte de la app). Esculpe una mascota virtual: formas suaves y orgánicas
// que se funden entre sí, en una malla continua con esqueleto. Las especies están en `especies.ts`.
// Uso: npx vite-node tools/arte/mascota.ts <gato|perro|conejo|zorro|oso|dragon> <salida.glb>
import { writeFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { H, S, SPECIES_ART, hd, marksAt, near } from './especies';
import { surface, type V } from './malla';

const [name, file] = process.argv.slice(-2) as [keyof typeof SPECIES_ART, string];
const art = SPECIES_ART[name];
if (!art) throw new Error(`Especie desconocida: ${name}`);
const TAIL = art.tail;
const tailAt = (t: number) => TAIL[Math.round(t * (TAIL.length - 1))][0];

// --- Huesos: posición de reposo -------------------------------------------------------
type Bone = { name: string; parent: string | null; at: V };
const BONES: Bone[] = [
  { name: 'cadera', parent: null, at: [0, 0.262, -0.1] },
  { name: 'pecho', parent: 'cadera', at: [0, 0.262, 0.01] },
  { name: 'cuello', parent: 'pecho', at: [0, 0.3, 0.09] },
  { name: 'cabeza', parent: 'cuello', at: hd(0, 0.49, 0.215) },
  { name: 'cola1', parent: 'cadera', at: tailAt(0) },
  { name: 'cola2', parent: 'cola1', at: tailAt(0.33) },
  { name: 'cola3', parent: 'cola2', at: tailAt(0.66) },
];
for (const [s, n] of [[-1, 'I'], [1, 'D']] as const) {
  BONES.push(
    { name: `oreja${n}`, parent: 'cabeza', at: hd(s * art.ear.at[0], art.ear.at[1], art.ear.at[2]) },
    { name: `brazo${n}`, parent: 'pecho', at: [s * 0.05, 0.235, 0.075] },
    { name: `antebrazo${n}`, parent: `brazo${n}`, at: [s * 0.054, 0.15, 0.072] },
    { name: `mano${n}`, parent: `antebrazo${n}`, at: [s * 0.055, 0.05, 0.078] },
    { name: `muslo${n}`, parent: 'cadera', at: [s * 0.052, 0.235, -0.11] },
    { name: `pierna${n}`, parent: `muslo${n}`, at: [s * 0.064, 0.15, -0.082] },
    { name: `cana${n}`, parent: `pierna${n}`, at: [s * 0.06, 0.075, -0.128] },
    { name: `pie${n}`, parent: `cana${n}`, at: [s * 0.06, 0.032, -0.115] },
  );
}
if (art.wing) for (const [s, n] of [[-1, 'I'], [1, 'D']] as const) BONES.push({ name: `ala${n}`, parent: 'pecho', at: [s * art.wing.at[0], art.wing.at[1], art.wing.at[2]] });
const boneId = (n: string) => BONES.findIndex((b) => b.name === n);

// --- Volúmenes ------------------------------------------------------------------------
/** Cápsula de `a` a `b` con radios distintos; `flat` estrecha a lo ancho. `k`: cuánto se funde. */
type Vol = { a: V; b: V; ra: number; rb: number; k: number; bone: number; flat: number; gold: boolean };
const vols: Vol[] = [];
const cap = (bone: string, a: V, b: V, ra: number, rb: number, k = 0.03, flat = 1, gold = false) => vols.push({ a, b, ra, rb, k, bone: boneId(bone), flat, gold });
const B = art.bulk ?? 1, G = art.leg ?? 1;

cap('pecho', [0, 0.268, 0.066], [0, 0.262, -0.02], 0.092 * B, 0.088 * B, 0.03, 0.95);
cap('cadera', [0, 0.262, -0.02], [0, 0.262, -0.112], 0.088 * B, 0.093 * B, 0.07, 0.96);
cap('pecho', [0, 0.3, 0.115], [0, 0.238, 0.142], 0.056, 0.026, 0.05); // pechera
cap('cuello', [0, 0.31, 0.09], [0, 0.385, 0.135], 0.07 * B, 0.064 * B, 0.05);
art.head(cap);
for (const s of [-1, 1]) {
  const n = s < 0 ? 'I' : 'D';
  // Patas cortas y llenas, con manos de una sola forma y dedos insinuados
  cap(`brazo${n}`, [s * 0.05, 0.235, 0.072], [s * 0.054, 0.15, 0.072], 0.05 * G, 0.036 * G, 0.04);
  cap(`antebrazo${n}`, [s * 0.054, 0.15, 0.072], [s * 0.055, 0.05, 0.078], 0.036 * G, 0.0275 * G, 0.03);
  cap(`mano${n}`, [s * 0.055, 0.029, 0.076], [s * 0.056, 0.027, 0.098], 0.031 * G, 0.029 * G, 0.02);
  cap(`muslo${n}`, [s * 0.05, 0.235, -0.112], [s * 0.064, 0.155, -0.086], 0.072 * art.haunch, 0.05 * art.haunch, 0.05);
  cap(`pierna${n}`, [s * 0.064, 0.15, -0.086], [s * 0.06, 0.075, -0.126], 0.046 * G, 0.029 * G, 0.03);
  cap(`cana${n}`, [s * 0.06, 0.075, -0.126], [s * 0.06, 0.036, -0.115], 0.029 * G, 0.027 * G, 0.02);
  cap(`pie${n}`, [s * 0.06, 0.029, -0.116], [s * 0.061, 0.027, art.foot], 0.031 * G, 0.029 * G, 0.02);
  for (const [x, z, bone] of [[0.056, 0.116, `mano${n}`], [0.061, art.foot + 0.018, `pie${n}`]] as const) for (const dx of [-0.017 * G, 0, 0.017 * G]) cap(bone, [s * x + dx, 0.021, z + (G - 1) * 0.03 - (dx ? 0.004 : 0)], [s * x + dx, 0.019, z + (G - 1) * 0.03 + 0.004 - (dx ? 0.004 : 0)], 0.0145 * G, 0.0135 * G, 0.005);
}
TAIL.slice(0, -1).forEach(([at, r], i) => {
  const t = (i + 0.5) / (TAIL.length - 1);
  cap(`cola${t < 0.33 ? 1 : t < 0.66 ? 2 : 3}`, at, TAIL[i + 1][0], r, TAIL[i + 1][1], 0.02);
});
art.tailTip?.(cap);
art.extra?.(cap);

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

/** Oreja: hoja con su propio sistema de ejes (ancho, largo y fondo). */
const E = art.ear;
const unit = (v: V): V => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot3 = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const earUp = unit(E.up);
const earX = unit(cross(earUp, E.front));
const earZ = cross(earX, earUp);
const earO = hd(...E.at);
function earLocal(p: V, s: number): V {
  const q: V = [p[0] * s - earO[0], p[1] - earO[1], p[2] - earO[2]];
  return [dot3(q, earX), dot3(q, earUp), dot3(q, earZ)];
}
const earHalf = (t: number) => (t >= 1 ? 0 : E.half(Math.max(0, t)));
function ear(p: V, s: number): number {
  const [x, y, z] = earLocal(p, s);
  const t = Math.max(0, Math.min(1, y / E.h));
  const w = Math.max(0.002, earHalf(t));
  const cup = E.cup * w * (1 - t * 0.55); // hondura
  const u = x / w;
  const zc = cup * (Math.min(u * u, 2) - 1) + 0.012 - 0.02 * t * t;
  const thick = 0.0085 + 0.006 * (1 - t) ** 3;
  const out = E.round ? Math.max(0, Math.hypot(x, Math.max(0, y - E.h + E.round)) - E.round, -y) : Math.hypot(Math.max(0, Math.abs(x) - w), Math.max(0, y - E.h), Math.max(0, -y));
  return Math.hypot((z - zc) * 0.72, out) - thick;
}

/** Ala: lámina con el contorno dado, un poco curvada y con las varillas marcadas. */
const W = art.wing;
const WS = 1.4; // tamaño respecto al contorno
const OUT = (W?.outline ?? []).map(([x, y]) => [x * WS, y * WS]);
const RIBS = (W?.ribs ?? []).map(([x, y]) => [x * WS, y * WS]);
const wUp = unit(W?.up ?? [0, 1, 0]);
const wX = unit(cross(wUp, W?.front ?? [0, 0, 1]));
const wZ = cross(wX, wUp);
const segment = (x: number, y: number, [ax, ay]: number[], [bx, by]: number[]) => {
  const h = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
  return [Math.hypot(x - ax - (bx - ax) * h, y - ay - (by - ay) * h), h];
};
function wing(p: V, s: number): [number, number] {
  const q: V = [p[0] * s - W!.at[0], p[1] - W!.at[1], p[2] - W!.at[2]];
  const x = dot3(q, wX), y = dot3(q, wUp), z = dot3(q, wZ);
  let d = 1e9, inside = false;
  OUT.forEach((a, i) => {
    const b = OUT[(i + 1) % OUT.length];
    d = Math.min(d, segment(x, y, a, b)[0]);
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
  });
  const arm = segment(x, y, [0.02, -0.01], [0.012, 0.18].map((v) => v * WS))[0] - 0.017;
  const rib = Math.min(arm, ...RIBS.map((r) => { const [e, h] = segment(x, y, [0, 0], r); return e - 0.016 * (1 - 0.55 * h); }));
  const bend = z + 0.03 * (y / 0.2) ** 2;
  const plate = Math.hypot(bend * 0.8, inside ? 0 : d) - 0.0078;
  return [smin(plate, Math.hypot(bend, Math.max(0, rib + 0.0105)) - 0.0105, 0.008), arm];
}
const wingZone = (p: V) => !!W && p[1] > 0.28 && Math.abs(p[0]) > 0.02 && p[2] < 0.1 && p[2] > -0.36;
const earZone = (p: V) => p[1] > 0.34 && Math.abs(p[0]) > 0.01;

function solid(p: V): number {
  let d = 1e9;
  for (const v of vols) d = smin(d, capsule(p, v), v.k);
  if (earZone(p)) d = smin(d, ear(p, p[0] < 0 ? -1 : 1), E.k);
  if (wingZone(p)) d = smin(d, wing(p, p[0] < 0 ? -1 : 1)[0], 0.02);
  return d;
}

/** Cada ojo se dibuja sobre la superficie: aquí solo se busca el sitio, hacia dónde mira y un abombado leve. */
const EYES = [-1, 1].map((s) => {
  const r = art.eye.r * S;
  const p = hd(s * art.eye.at[0], art.eye.at[1], art.eye.at[2]);
  let n: V = [0, 0, 1];
  for (let i = 0; i < 12; i++) {
    const h = 0.004;
    n = unit([0, 1, 2].map((k) => { const a = [...p] as V, b = [...p] as V; a[k] += h; b[k] -= h; return solid(a) - solid(b); }) as V);
    p[2] -= solid(p) / Math.max(0.35, n[2]); // se proyecta de frente, para no perder la separación
  }
  const at = p.map((v, k) => v - n[k] * r * 1.02) as V;
  return { s, r, p, at, n: unit([n[0] * 0.55, n[1] * 0.4, n[2]]) };
});

function field(p: V): number {
  let d = solid(p);
  for (const e of EYES) d = smin(d, Math.hypot(p[0] - e.at[0], p[1] - e.at[1], p[2] - e.at[2]) - e.r * 1.1, 0.012);
  return d;
}

// --- Malla ----------------------------------------------------------------------------
const step = 0.0036;
let { positions, indices } = surface(field, [W ? -0.36 : -0.22, -0.004, -0.6], [W ? 0.36 : 0.22, 0.86, 0.42], step);
await MeshoptSimplifier.ready;
const [simple] = MeshoptSimplifier.simplify(new Uint32Array(indices), new Float32Array(positions), 3, 13500 * 3, 0.004, ['LockBorder']);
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
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

const normal = new Float32Array(count * 3);
const comb = new Float32Array(count * 3); // hacia dónde cae el pelo
const fur = new Uint8Array(count * 4); // largo (hasta 0,025) · claro (hasta 1; de ahí a 2, piel) · oclusión · cuernos y alas
const mark = new Uint8Array(count * 4); // manchas · rayas · antifaz · puntas
const joints = new Uint8Array(count * 4);
const weights = new Uint8Array(count * 4);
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
  const dEar = earZone(p) ? ear(p, s) : 1;
  const isEar = dEar < best - 0.002;
  best = Math.min(best, dEar);
  vols.forEach((v, k) => (w[v.bone] = Math.max(w[v.bone], Math.exp(-(ds[k] - best) / 0.011))));
  if (earZone(p)) w[boneId(s < 0 ? 'orejaI' : 'orejaD')] = Math.exp(-(dEar - best) / 0.011);
  const [dWing, arm] = wingZone(p) ? wing(p, s) : [1, 1];
  const isWing = dWing < best - 0.001;
  if (dWing < 1) w[boneId(s < 0 ? 'alaI' : 'alaD')] = Math.exp(-(dWing - Math.min(best, dWing)) / 0.011);
  if (isWing) w.forEach((v, k) => { if (!BONES[k].name.startsWith('ala')) w[k] = v * Math.exp((dWing - best) / 0.011); });
  const top = [...w.keys()].sort((a, b) => w[b] - w[a]).slice(0, 4);
  const sum = top.reduce((t, k) => t + w[k], 0);
  top.forEach((k, j) => { joints[i * 4 + j] = k; weights[i * 4 + j] = Math.round((w[k] / sum) * 255); });
  weights[i * 4] += 255 - top.reduce((t, _, j) => t + weights[i * 4 + j], 0);
  const lead = BONES[top[0]].name;

  // Pelo: dirección, largo y color
  let dir: V = [0, -0.35, -1];
  let len = 0.007; // terciopelo; solo crece en mechones escogidos
  let cream = 0;
  let marks = [0, 0, 0, 0];
  let skin = 0;
  const L: V = [x / S, (y - H[1]) / S + 0.49, (z - H[2]) / S + 0.22];
  if (isEar || lead.startsWith('oreja')) {
    const [ex, ey] = earLocal(p, s);
    const t = Math.max(0, Math.min(1, ey / E.h));
    const face = earZ[0] * n[0] * s + earZ[1] * n[1] + earZ[2] * n[2];
    const inner = E.inner ? near(0.05, 0.35, face) * near(0.92, 0.7, Math.abs(ex) / Math.max(0.004, earHalf(t))) * near(0.99, 0.9, t) * near(-0.002, 0.012, ey) : 0;
    dir = [earUp[0] * s, earUp[1], earUp[2]];
    len = mix(0.005, mix(0.01, 0.003, near(0.05, 0.3, t)), inner);
    cream = inner;
    skin = inner * near(0.05, 0.3, t) * 0.8;
    marks = marksAt(art, 'oreja', p, L, t, s).map((m) => m * (1 - inner));
  } else if (/pecho|cadera/.test(lead)) {
    cream = art.plain ? 0 : Math.max(near(0.196, 0.182, y), near(0.105, 0.13, z) * near(0.07, 0.045, ax));
    len = mix(0.007, 0.016, near(0.1, 0.14, z) * near(0.06, 0.03, ax));
    dir = [s * 0.12, -0.55, -0.8];
    marks = marksAt(art, 'cuerpo', p, L, 0, s).map((m) => m * (1 - cream));
  } else if (lead === 'cuello') {
    dir = [s * 0.25, -0.9, -0.4];
    cream = art.plain ? 0 : near(0.2, 0.6, n[2] - n[1] * 0.4 + (0.035 - ax) * 5);
    len = 0.009;
  } else if (/brazo|mano|muslo|pierna|cana|pie/.test(lead)) {
    dir = [0, -1, -0.2];
    len = mix(0.004, 0.007, near(0.03, 0.12, y));
    if (art.sock) {
      const top = art.sock + 0.006 * Math.sin(Math.atan2(n[0], n[2]) * 3);
      cream = near(top + 0.005, top - 0.005, y);
    }
    marks = marksAt(art, 'pata', p, L, 0, s).map((m, k) => (k === 3 ? m : m * (1 - cream)));
  } else if (lead.startsWith('cola')) {
    dir = [n[0] * 0.2, mix(-0.4, 1, near(0.2, 0.3, y)), mix(-1, -0.3, near(-0.3, -0.42, z))];
    let t = 0, q = 1e9;
    TAIL.forEach(([a], k) => { const e = Math.hypot(x, y - a[1], z - a[2]); if (e < q) { q = e; t = k; } });
    const [a, b] = [TAIL[Math.max(0, t - 1)][0], TAIL[Math.min(TAIL.length - 1, t + 1)][0]];
    const o = TAIL[t][0], v = Math.hypot(b[1] - a[1], b[2] - a[2]);
    t += Math.max(-0.5, Math.min(0.5, ((y - o[1]) * (b[1] - a[1]) + (z - o[2]) * (b[2] - a[2])) / v / (v / 2)));
    t = t / (TAIL.length - 1);
    len = mix(art.tailFur[0], art.tailFur[1], near(0.1, 0.7, t));
    t += 0.02 * Math.sin(Math.atan2(n[0], n[2]) * 5);
    if (art.paleTail < 1) cream = art.paleTail ? near(art.paleTail - 0.03, art.paleTail + 0.03, t) : 1;
    marks = marksAt(art, 'cola', p, L, t, s).map((m, k) => (k === 3 ? m : m * (1 - cream)));
  } else {
    dir = [s * 0.6, -0.1 - near(0.51, 0.48, L[1]) * 0.5, -0.9];
    const cheek = near(0.045, 0.07, Math.abs(L[0])) * near(0.52, 0.5, L[1]);
    len = mix(mix(0.0065, 0.003, near(0.3, 0.335, L[2])), 0.013, cheek);
    // Máscara clara de hocico y mejillas. Ojos y boca los dibuja el material, con más definición que la malla
    const edge = art.mask(Math.abs(L[0]), L[2]);
    cream = near(edge + 0.003, edge - 0.003, L[1]);
    marks = marksAt(art, 'cara', p, L, 0, s).map((m) => m * (1 - cream));
    len *= mix(1, 0.45, near(0.275, 0.295, L[2]) * near(0.028, 0.016, Math.abs(L[0]))); // corto junto a la boca
    for (const e of EYES) len *= mix(0.3, 1, near(e.r * 0.95, e.r * 1.7, Math.hypot(x - e.p[0], y - e.p[1], z - e.p[2])));
  }
  // Cuernos, cresta y membrana de las alas: color propio, en el cuarto canal
  let gold = Math.max(near(-0.002, 0.004, Math.min(...ds.filter((_, k) => !vols[k].gold)) - Math.min(1, ...ds.filter((_, k) => vols[k].gold))), isWing ? near(0.002, 0.007, arm) : 0);
  if (isWing) { cream = 0; len = 0.004; dir = [s * 0.7, 0.7, -0.3]; marks = [0, 0, 0, 0]; }
  if (art.wing && skin > 0) { gold = skin / 0.8; cream = skin = 0; }
  if (gold > 0) { cream *= 1 - gold; len = mix(len, 0.0035, gold); marks = marks.map((m) => m * (1 - gold)); }
  const byte = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 255);
  fur.set([byte(len / 0.025), byte((Math.max(0, Math.min(1, cream)) + (skin > 0.01 ? 1 + skin : 0)) / 2)], i * 4);
  fur[i * 4 + 3] = byte(gold);
  mark.set(marks.map(byte), i * 4);
  // Oclusión: cuánto sube el campo al separarse de la superficie
  let ao = 0;
  for (const [h, g] of [[0.012, 0.35], [0.03, 0.35], [0.06, 0.3]]) ao += g * Math.min(1, Math.max(0, field([x + n[0] * h, y + n[1] * h, z + n[2] * h]) / h));
  fur[i * 4 + 2] = byte(ao);
  const dot = dir[0] * n[0] + dir[1] * n[1] + dir[2] * n[2];
  const c: V = [dir[0] - n[0] * dot, dir[1] - n[1] * dot, dir[2] - n[2] * dot];
  const l = Math.hypot(...c) || 1;
  comb.set([c[0] / l, c[1] / l, c[2] / l], i * 3);
}

// --- GLB ------------------------------------------------------------------------------
const doc = new Document();
const buf = doc.createBuffer();
const acc = (type: 'VEC3' | 'VEC4' | 'SCALAR' | 'MAT4', a: Float32Array<ArrayBuffer> | Uint16Array<ArrayBuffer> | Uint8Array<ArrayBuffer> | Int8Array<ArrayBuffer>, normalized = false) => doc.createAccessor().setType(type).setArray(a).setNormalized(normalized).setBuffer(buf);
const small = (v: Float32Array) => Int8Array.from({ length: count * 4 }, (_, i) => (i % 4 < 3 ? Math.round(v[(i >> 2) * 3 + (i % 4)] * 127) : 0));
const prim = doc
  .createPrimitive()
  .setAttribute('POSITION', acc('VEC3', new Float32Array(pos)))
  .setAttribute('NORMAL', acc('VEC3', small(normal).filter((_, i) => i % 4 < 3), true))
  .setAttribute('_COMB', acc('VEC4', small(comb), true))
  .setAttribute('_FUR', acc('VEC4', fur, true))
  .setAttribute('_MARK', acc('VEC4', mark, true))
  .setAttribute('JOINTS_0', acc('VEC4', joints))
  .setAttribute('WEIGHTS_0', acc('VEC4', weights, true))
  .setIndices(acc('SCALAR', new Uint16Array(idx)));
const scene = doc.createScene();
const nodes = BONES.map((b) => {
  const parent = BONES.find((q) => q.name === b.parent)?.at ?? [0, 0, 0];
  return doc.createNode(b.name).setTranslation([b.at[0] - parent[0], b.at[1] - parent[1], b.at[2] - parent[2]]);
});
BONES.forEach((b, i) => (b.parent ? nodes[boneId(b.parent)] : scene).addChild(nodes[i]));
nodes[boneId('cabeza')].setExtras({ eyes: EYES.map((e) => ({ at: e.p, n: e.n, r: e.r })) });
{
  const h = BONES[boneId('cabeza')].at;
  const at: V = hd(0, art.noseY, 0.4);
  while (solid(at) > 0) at[2] -= 0.0005;
  nodes[boneId('cabeza')].addChild(doc.createNode('nariz').setTranslation([0, at[1] - h[1], at[2] - h[2]]));
}
const inv = new Float32Array(BONES.length * 16);
BONES.forEach((b, i) => inv.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -b.at[0], -b.at[1], -b.at[2], 1], i * 16));
const skin = doc.createSkin().setInverseBindMatrices(acc('MAT4', inv));
nodes.forEach((n) => skin.addJoint(n));
scene.addChild(doc.createNode('cuerpo').setMesh(doc.createMesh('cuerpo').addPrimitive(prim)).setSkin(skin));
await MeshoptEncoder.ready;
doc.createExtension(KHRMeshQuantization).setRequired(true);
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
const out = await new NodeIO().registerExtensions([KHRMeshQuantization, EXTMeshoptCompression]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }).writeBinary(doc);
writeFileSync(file, out);
console.log(name, 'vértices', count, 'triángulos', idx.length / 3, 'KB', Math.round(out.length / 1024));
