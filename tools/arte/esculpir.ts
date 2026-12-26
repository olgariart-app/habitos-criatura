// Esculpe una mascota: malla continua con esqueleto, zonas de color y marcas. Las formas están en `formas.ts`.
// Uso: npx vite-node tools/arte/esculpir.ts <gato|perro|conejo|zorro|oso|dragon> [salida.glb]
import { writeFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { FORMAS, LEGS, marks, parts, trimBone, zones, type Id } from './formas';
import { surface, type V } from './malla';

const args = process.argv.slice(2).filter((a) => !a.endsWith('.ts'));
const id = args[0] as Id, S = FORMAS[id];
if (!S) throw new Error(`Especie desconocida: ${id}`);
const file = args[1] ?? `src/game/models/pets/${id}.glb`;
const f = (p: V) => parts(S, p).all;

// --- Huesos: posición de reposo -------------------------------------------------------
const B = S.build.bulk ?? 1;
const TAIL = S.build.tail;
const tailAt = (t: number): V => { const u = t * (TAIL.length - 1), i = Math.min(TAIL.length - 2, Math.floor(u)), [a, b] = [TAIL[i][0], TAIL[i + 1][0]]; return a.map((v, k) => v + (b[k] - v) * (u - i)) as V; };
type Bone = { name: string; parent: string | null; at: V };
const BONES: Bone[] = [
  { name: 'cadera', parent: null, at: [0, 0.235, -0.08] },
  { name: 'pecho', parent: 'cadera', at: [0, 0.235, 0.02] },
  { name: 'cabeza', parent: 'pecho', at: [0, 0.46, 0.09] },
  { name: 'cola1', parent: 'cadera', at: tailAt(0) },
  { name: 'cola2', parent: 'cola1', at: tailAt(0.35) },
  { name: 'cola3', parent: 'cola2', at: tailAt(0.68) },
];
for (const [s, n] of [[-1, 'I'], [1, 'D']] as const) {
  const e = S.build.ear.at;
  BONES.push({ name: `oreja${n}`, parent: 'cabeza', at: [s * e[0], e[1], e[2]] });
  if (S.build.wing) BONES.push({ name: `ala${n}`, parent: 'pecho', at: [s * 0.09, 0.32, -0.04] });
  // La rodilla queda un poco hacia dentro del cuerpo, para que cada pata sepa hacia dónde doblarse
  for (const [i, names] of [['brazo', 'antebrazo', 'mano'], ['muslo', 'pierna', 'cana']].entries()) {
    const z = LEGS[i].at;
    BONES.push(
      { name: names[0] + n, parent: i ? 'cadera' : 'pecho', at: [s * 0.085 * B, 0.185, z * 0.96] },
      { name: names[1] + n, parent: names[0] + n, at: [s * 0.088 * B, 0.115, z + (i ? 0.012 : -0.01)] },
      { name: names[2] + n, parent: names[1] + n, at: [s * 0.091 * B, 0.05, z] },
    );
  }
}
const boneId = (n: string) => BONES.findIndex((b) => b.name === n);

/** Cuánto mueve cada hueso un punto: manda la pieza más cercana y las vecinas se mezclan. */
function pull(p: V): Float32Array {
  const w = parts(S, p), n = p[0] < 0 ? 'I' : 'D';
  const near: [string, number, number][] = [
    ['pecho', w.chest, 0.014], ['cadera', w.hips, 0.014], ['cabeza', w.head, 0.005], [`oreja${n}`, w.ear, 0.007],
    [w.tailT < 0.35 ? 'cola1' : w.tailT < 0.68 ? 'cola2' : 'cola3', w.tail, 0.01],
    ...w.legs.flatMap((l): [string, number, number][] => (l.z > 0 ? [[`brazo${n}`, l.upper, 0.012], [`antebrazo${n}`, l.lower, 0.012], [`mano${n}`, l.foot, 0.01]] : [[`muslo${n}`, l.upper, 0.012], [`pierna${n}`, l.lower, 0.012], [`cana${n}`, l.foot, 0.01]])),
  ];
  if (S.build.wing) near.push([`ala${n}`, w.wing, 0.008]);
  if (w.trim < 0.004) { const b = trimBone(S, p); near.push([b === 'cola' ? (w.tailT < 0.68 ? 'cola2' : 'cola3') : b, w.trim - 0.02, 0.004]); }
  const best = Math.min(...near.map((x) => x[1]));
  const out = new Float32Array(BONES.length);
  for (const [name, d, soft] of near) { const k = boneId(name); out[k] = Math.max(out[k], Math.exp(-(d - best) / soft)); }
  return out;
}

// --- Malla ----------------------------------------------------------------------------
const { positions, indices } = surface(f, [-0.34, -0.006, -0.47], [0.34, 0.9, 0.34], 0.0046);
await MeshoptSimplifier.ready;
const paint = (p: V) => { const w = parts(S, p), z = zones(S, p, w); return [z.pale, z.inner, z.trim, ...marks(S, p, w)]; };
// El color cuenta al simplificar: junto a los bordes de cada zona se conservan más triángulos
const full = new Float32Array((positions.length / 3) * 7);
for (let i = 0; i < full.length / 7; i++) full.set(paint([positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]]).map((v) => Math.max(-0.01, Math.min(0.01, v)) / 0.01), i * 7);
const [simple] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(indices), new Float32Array(positions), 3, full, 7, [0.025, 0.025, 0.025, 0.02, 0.02, 0.02, 0.02], null, 26000 * 3, 0.01, ['LockBorder']);
const map = new Map<number, number>();
const pos: number[] = [], idx: number[] = [];
for (const i of simple) {
  let j = map.get(i);
  if (j === undefined) { map.set(i, (j = map.size)); pos.push(positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]); }
  idx.push(j);
}
const n = pos.length / 3;
const grad = (p: V, e = 0.0018): V => {
  const g = [0, 1, 2].map((k) => { const a = [...p] as V, b = [...p] as V; a[k] += e; b[k] -= e; return f(a) - f(b); });
  const l = Math.hypot(...g) || 1;
  return g.map((v) => v / l) as V;
};
const signed = (v: number) => Math.round(Math.max(-1, Math.min(1, v / 0.03)) * 127);
const unsigned = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 255);
const normal = new Int8Array(n * 3), zone = new Int8Array(n * 4), mark = new Int8Array(n * 4), soft = new Uint8Array(n * 4); // rubor · sombra de contacto
const joints = new Uint8Array(n * 4), weights = new Uint8Array(n * 4);
for (let i = 0; i < n; i++) {
  const p: V = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  const g = grad(p);
  normal.set(g.map((v) => Math.round(v * 127)), i * 3);
  const c = paint(p).map(signed);
  zone.set(c.slice(0, 3), i * 4);
  mark.set(c.slice(3), i * 4);
  const k = S.cheek;
  const blush = p[2] > 0.1 ? 1 - Math.hypot(Math.abs(p[0]) - k.x, p[1] - k.y) / k.r : 0;
  let ao = 0;
  for (const [h, w] of [[0.015, 0.3], [0.04, 0.35], [0.09, 0.35]]) ao += w * Math.min(1, Math.max(0, Math.min(f([p[0] + g[0] * h, p[1] + g[1] * h, p[2] + g[2] * h]), p[1] + g[1] * h + h * 0.4) / h));
  soft.set([unsigned(blush), unsigned(ao)], i * 4);
  const w = pull(p);
  const top = [...w.keys()].sort((a, b) => w[b] - w[a]).slice(0, 4);
  const sum = top.reduce((t, b) => t + w[b], 0);
  top.forEach((b, j) => { joints[i * 4 + j] = w[b] ? b : 0; weights[i * 4 + j] = Math.round((w[b] / sum) * 255); });
  weights[i * 4] += 255 - top.reduce((t, _, j) => t + weights[i * 4 + j], 0);
}

// --- Cara: puntos sobre la superficie, respecto al hueso de la cabeza ---------------------
const face = (x: number, y: number): V => { let z = 0.4; for (let i = 0; i < 400 && f([x, y, z]) > 0.0002; i++) z -= Math.max(0.0004, f([x, y, z]) * 0.5); return [x, y, z]; };
const H = BONES[boneId('cabeza')].at;
const local = (p: V): V => [p[0] - H[0], p[1] - H[1], p[2] - H[2]].map((v) => Math.round(v * 1e5) / 1e5) as V;
const spotAt = (x: number, y: number) => { const p = face(x, y); return { at: local(p), n: grad(p, 0.01).map((v) => Math.round(v * 1e4) / 1e4) }; };
const extras = {
  eyes: [-1, 1].map((s) => ({ ...spotAt(s * S.eye.x, S.eye.y), r: [S.eye.rx, S.eye.ry] })),
  nose: S.nose ? { ...spotAt(0, S.nose.y), r: S.nose.r, color: S.nose.color } : null,
  dots: (S.dots ?? []).flatMap((d) => [-1, 1].map((s) => ({ ...spotAt(s * d.x, d.y), r: d.r }))),
  lines: S.lines.map((l) => ({ r: l.r, pts: l.pts.map(([x, y]) => local(face(x, y))) })),
};

// --- GLB ------------------------------------------------------------------------------
const doc = new Document(), buf = doc.createBuffer();
type Data = Float32Array<ArrayBuffer> | Uint16Array<ArrayBuffer> | Uint8Array<ArrayBuffer> | Int8Array<ArrayBuffer>;
const acc = (t: 'VEC3' | 'VEC4' | 'SCALAR' | 'MAT4', a: Data, norm = false) => doc.createAccessor().setType(t).setArray(a).setNormalized(norm).setBuffer(buf);
const prim = doc
  .createPrimitive()
  .setAttribute('POSITION', acc('VEC3', new Float32Array(pos)))
  .setAttribute('NORMAL', acc('VEC3', normal, true))
  .setAttribute('_ZONE', acc('VEC4', zone, true))
  .setAttribute('_MARK', acc('VEC4', mark, true))
  .setAttribute('_SOFT', acc('VEC4', soft, true))
  .setAttribute('JOINTS_0', acc('VEC4', joints))
  .setAttribute('WEIGHTS_0', acc('VEC4', weights, true))
  .setIndices(acc('SCALAR', new Uint16Array(idx)));
const scene = doc.createScene();
const nodes = BONES.map((b) => {
  const parent = BONES.find((q) => q.name === b.parent)?.at ?? [0, 0, 0];
  return doc.createNode(b.name).setTranslation([b.at[0] - parent[0], b.at[1] - parent[1], b.at[2] - parent[2]]);
});
BONES.forEach((b, i) => (b.parent ? nodes[boneId(b.parent)] : scene).addChild(nodes[i]));
nodes[boneId('cabeza')].setExtras(extras);
const inv = new Float32Array(BONES.length * 16);
BONES.forEach((b, i) => inv.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -b.at[0], -b.at[1], -b.at[2], 1], i * 16));
const skin = doc.createSkin().setInverseBindMatrices(acc('MAT4', inv));
nodes.forEach((b) => skin.addJoint(b));
scene.addChild(doc.createNode('cuerpo').setMesh(doc.createMesh('cuerpo').addPrimitive(prim)).setSkin(skin));
await MeshoptEncoder.ready;
doc.createExtension(KHRMeshQuantization).setRequired(true);
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
const out = await new NodeIO().registerExtensions([KHRMeshQuantization, EXTMeshoptCompression]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }).writeBinary(doc);
writeFileSync(file, out);
console.log(id, 'vértices', n, 'triángulos', idx.length / 3, 'KB', Math.round(out.length / 1024));
