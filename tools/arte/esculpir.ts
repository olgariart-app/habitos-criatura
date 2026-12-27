// Esculpe una variedad: malla continua con esqueleto, dirección y largo del pelo, y capas de color.
// Uso: npx vite-node tools/arte/esculpir.ts <gato-naranja|…> [salida.glb]
import { writeFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { frame, parts, type Parts } from './formas';
import { surface, type V } from './malla';
import { VARIEDADES } from './variedades';

const args = process.argv.slice(2).filter((a) => !a.endsWith('.ts'));
const id = args[0], S = VARIEDADES[id];
if (!S) throw new Error(`Variedad desconocida: ${id}`);
const file = args[1] ?? `src/game/models/pets/${id}.glb`;
const F = frame(S.build), y0 = F.hipY;
const f = (p: V) => parts(S.build, p).all;
const TRIANGLES = 15000;
/** Largo de pelo que cabe en el archivo. */
const LONG = 0.036;

// --- Huesos: posición de reposo -------------------------------------------------------
const B = S.build.bulk ?? 1;
const TAIL = S.build.tail.map(([v]) => F.tail(v));
const tailAt = (t: number): V => { const u = t * (TAIL.length - 1), i = Math.min(TAIL.length - 2, Math.floor(u)), [a, b] = [TAIL[i], TAIL[i + 1]]; return a.map((v, k) => v + (b[k] - v) * (u - i)) as V; };
type Bone = { name: string; parent: string | null; at: V };
const BONES: Bone[] = [
  { name: 'cadera', parent: null, at: [0, y0, -0.08 - F.long] },
  { name: 'pecho', parent: 'cadera', at: [0, y0, 0.02 + F.long] },
  { name: 'cabeza', parent: 'pecho', at: F.fromHead([0, 0.43, 0.07]) },
  { name: 'cola1', parent: 'cadera', at: tailAt(0) },
  { name: 'cola2', parent: 'cola1', at: tailAt(0.35) },
  { name: 'cola3', parent: 'cola2', at: tailAt(0.68) },
];
const top = y0 - 0.05, knee = (top + 0.05) / 2 - 0.003;
for (const [s, n] of [[-1, 'I'], [1, 'D']] as const) {
  const e = S.build.ear.at;
  BONES.push({ name: `oreja${n}`, parent: 'cabeza', at: F.fromHead([s * e[0], e[1], e[2]]) });
  // La rodilla queda un poco hacia dentro del cuerpo, para que cada pata sepa hacia dónde doblarse
  for (const [i, names] of [['brazo', 'antebrazo', 'mano'], ['muslo', 'pierna', 'cana']].entries()) {
    const z = F.legZ(i);
    BONES.push(
      { name: names[0] + n, parent: i ? 'cadera' : 'pecho', at: [s * 0.085 * B, top, z * 0.98] },
      { name: names[1] + n, parent: names[0] + n, at: [s * 0.088 * B, knee, z + (i ? 0.012 : -0.01)] },
      { name: names[2] + n, parent: names[1] + n, at: [s * 0.091 * B, 0.05, z] },
    );
  }
}
const boneId = (n: string) => BONES.findIndex((b) => b.name === n);

/** Cuánto mueve cada hueso un punto: manda la pieza más cercana y las vecinas se mezclan. */
function pull(p: V): Float32Array {
  const w = parts(S.build, p), n = p[0] < 0 ? 'I' : 'D';
  const near: [string, number, number][] = [
    ['pecho', w.chest, 0.016], ['cadera', w.hips, 0.016], ['cabeza', w.head, 0.007], [`oreja${n}`, w.ear, 0.007],
    [w.tailT < 0.35 ? 'cola1' : w.tailT < 0.68 ? 'cola2' : 'cola3', w.tail, 0.012],
    ...w.legs.flatMap((l): [string, number, number][] => (l.front ? [[`brazo${n}`, l.upper, 0.014], [`antebrazo${n}`, l.lower, 0.012], [`mano${n}`, l.foot, 0.01]] : [[`muslo${n}`, l.upper, 0.014], [`pierna${n}`, l.lower, 0.012], [`cana${n}`, l.foot, 0.01]])),
  ];
  (S.build.extras ?? []).forEach((e, i) => { if (w.extras[i] < 0.006) near.push([e.bone === 'mano' || e.bone === 'cana' ? e.bone + n : e.bone, w.extras[i] - 0.03, 0.006]); });
  const best = Math.min(...near.map((x) => x[1]));
  const out = new Float32Array(BONES.length);
  for (const [name, d, soft] of near) { const k = boneId(name); out[k] = Math.max(out[k], Math.exp(-(d - best) / soft)); }
  return out;
}

// --- Pelo: hacia dónde cae y cuánto mide ------------------------------------------------
const nose: V = [0, 0.44, 0.27];
const unit = (v: V): V => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l) as V; };
/** Dirección del pelo sobre la superficie: de la nariz hacia atrás, del lomo hacia abajo y a lo largo de patas, orejas y cola. */
function comb(p: V, w: Parts, n: V): V {
  const t = w.tailT, a = tailAt(Math.max(0, t - 0.06)), b = tailAt(Math.min(1, t + 0.06));
  const flows: [V, number][] = [
    [unit([w.h[0] - nose[0], (w.h[1] - nose[1]) * 0.8, (w.h[2] - nose[2]) * 0.9]), w.head],
    [unit([p[0] * 1.2, -0.55, -0.8]), Math.min(w.chest, w.hips)],
    [[0, -1, 0.05], w.leg],
    [unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), w.tail],
    [S.build.ear.lean > 2 ? [Math.sign(p[0]) * 0.1, -1, 0] : [Math.sign(p[0]) * S.build.ear.lean, 1, 0], w.ear - 0.004],
  ];
  const best = Math.min(...flows.map((x) => x[1]));
  const v: V = [0, 0, 0];
  for (const [d, k] of flows) { const e = Math.exp(-(k - best) / 0.012); d.forEach((x, i) => (v[i] += x * e)); }
  const into = v[0] * n[0] + v[1] * n[1] + v[2] * n[2];
  return unit([v[0] - n[0] * into, v[1] - n[1] * into, v[2] - n[2] * into]);
}
/** Corto en la cara, las orejas y los pies; más largo en el cuerpo y la cola. */
function furLength(p: V, w: Parts): number {
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  let l = 0.0125;
  const face = clamp((w.h[2] - 0.13) / 0.09) * clamp(0.5 + (w.body - w.head) / 0.03);
  l += (0.0045 - l) * face;
  l += (0.007 - l) * clamp((0.13 - p[1]) / 0.08) * clamp(1 - w.leg / 0.03);
  if (w.ear < 0.004) l = Math.min(l, w.inner > 0 ? 0.0035 : 0.0055);
  l *= typeof S.fur === 'function' ? S.fur(p, w) : (S.fur ?? 1);
  // Sin pelo alrededor de los ojos, la nariz y la boca, ni en la planta
  const e = Math.hypot(Math.abs(w.h[0]) - S.eye.x, w.h[1] - S.eye.y) - S.eye.r;
  if (w.h[2] > 0.1) l *= clamp(0.12 + e / 0.022);
  const m = w.h[2] > 0.18 ? Math.hypot(w.h[0], (w.h[1] - (S.nose?.y ?? 0.41)) * 0.9) : 1;
  l *= clamp(0.25 + (m - 0.02) / 0.05);
  return l * clamp(p[1] / 0.02);
}

// --- Malla ----------------------------------------------------------------------------
const reach = S.build.ear.oval && S.build.ear.lean > 1 && S.build.ear.lean < 2 ? 0.36 : 0.32;
const { positions, indices } = surface(f, [-reach, -0.006, -0.54 - F.long], [reach, 0.98, 0.36 + F.long], 0.0052);
await MeshoptSimplifier.ready;
const paint = (p: V) => { const w = parts(S.build, p); return [0, 1, 2, 3].map((i) => S.layers[i]?.at(p, w) ?? -1); };
// El color cuenta al simplificar: junto a los bordes de cada capa se conservan más triángulos
const full = new Float32Array((positions.length / 3) * 4);
for (let i = 0; i < full.length / 4; i++) full.set(paint([positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]]).map((v) => Math.max(-0.01, Math.min(0.01, v)) / 0.01), i * 4);
const [simple] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(indices), new Float32Array(positions), 3, full, 4, [0.02, 0.02, 0.02, 0.02], null, TRIANGLES * 3, 0.02, ['LockBorder']);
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
  return unit(g as V);
};
const signed = (v: number) => Math.round(Math.max(-1, Math.min(1, v / 0.06)) * 127);
const unsigned = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 255);
const normal = new Int8Array(n * 3), layer = new Int8Array(n * 4), fur = new Int8Array(n * 4), soft = new Uint8Array(n * 4); // interior de la oreja · sombra de contacto · rubor
const joints = new Uint8Array(n * 4), weights = new Uint8Array(n * 4);
for (let i = 0; i < n; i++) {
  const p: V = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  const w = parts(S.build, p), g = grad(p);
  normal.set(g.map((v) => Math.round(v * 127)), i * 3);
  layer.set(paint(p).map(signed), i * 4);
  fur.set([...comb(p, w, g).map((v) => Math.round(v * 127)), Math.round(Math.min(1, furLength(p, w) / LONG) * 127)], i * 4);
  const k = S.cheek;
  const blush = k && w.h[2] > 0.1 ? 1 - Math.hypot(Math.abs(w.h[0]) - k.x, w.h[1] - k.y) / k.r : 0;
  let ao = 0;
  for (const [h, a] of [[0.015, 0.3], [0.04, 0.35], [0.09, 0.35]]) ao += a * Math.min(1, Math.max(0, Math.min(f([p[0] + g[0] * h, p[1] + g[1] * h, p[2] + g[2] * h]), p[1] + g[1] * h + h * 0.4) / h));
  soft.set([unsigned(0.5 + w.inner / 0.02), unsigned(ao), unsigned(blush)], i * 4);
  const q = pull(p);
  const best = [...q.keys()].sort((a, b) => q[b] - q[a]).slice(0, 4);
  const sum = best.reduce((t, b) => t + q[b], 0);
  best.forEach((b, j) => { joints[i * 4 + j] = q[b] ? b : 0; weights[i * 4 + j] = Math.round((q[b] / sum) * 255); });
  weights[i * 4] += 255 - best.reduce((t, _, j) => t + weights[i * 4 + j], 0);
}

// --- Cara: puntos sobre la superficie, respecto al hueso de la cabeza ---------------------
const s = F.s;
const face = (x: number, y: number): V => { const h = F.fromHead([x, y, 0.42]); let z = h[2]; for (let i = 0; i < 500 && f([h[0], h[1], z]) > 0.0002; i++) z -= Math.max(0.0004, f([h[0], h[1], z]) * 0.5); return [h[0], h[1], z]; };
const H = BONES[boneId('cabeza')].at;
const round = (v: number) => Math.round(v * 1e5) / 1e5;
const local = (p: V): V => [p[0] - H[0], p[1] - H[1], p[2] - H[2]].map(round) as V;
const spotAt = (x: number, y: number) => { const p = face(x, y); return { at: local(p), n: grad(p, 0.01).map(round) }; };
// Medidas para los accesorios
const crown = (() => { const h = F.fromHead([0, 0.8, 0.07]); let y = h[1]; const g = (v: number) => { const w = parts(S.build, [0, v, h[2]]); return Math.min(w.head, ...w.extras); }; while (g(y) > 0.0005 && y > 0) y -= 0.001; return y; })();
const eyeW = F.fromHead([S.eye.x, S.eye.y, 0.09]);
let temple = 0.05;
while (parts(S.build, [temple, eyeW[1], eyeW[2]]).head < 0 && temple < 0.4) temple += 0.001;
/** Suaviza la profundidad de una línea dibujada sobre la cara y la saca un poco del pelo. */
const smoothed = (pts: ReturnType<typeof local>[]) => {
  for (let k = 0; k < 6; k++) pts = pts.map((p, i) => (i && i < pts.length - 1 ? [p[0], p[1], (pts[i - 1][2] + 2 * p[2] + pts[i + 1][2]) / 4] : p) as typeof p);
  return pts.map((p) => [p[0], p[1], round(p[2] + 0.0025)]);
};
const extras = {
  coat: { base: S.base, layers: S.layers.map((l) => [l.color, l.soft]), inner: S.inner, curl: S.curl ?? 0, long: LONG, ink: S.ink ?? '#4b2f29' },
  size: S.size ?? 1,
  eyes: [-1, 1].map((k) => ({ ...spotAt(k * S.eye.x, S.eye.y), r: round(S.eye.r * s) })),
  iris: S.eye.iris,
  pupil: S.eye.pupil ?? '#24150f',
  nose: S.nose ? { ...spotAt(0, S.nose.y), r: S.nose.r.map((v) => round(v * s)), color: S.nose.color } : null,
  dots: (S.dots ?? []).flatMap((d) => [-1, 1].map((k) => ({ ...spotAt(k * d.x, d.y), r: d.r }))),
  lines: S.lines.map((l) => ({ r: l.r, pts: smoothed(l.pts.map(([x, y]) => local(face(x, y)))) })),
  whiskers: S.whiskers ? { color: S.whiskers.color, at: [-1, 1].flatMap((k) => [0, 1, 2].map((i) => { const x = k * (0.05 + (i % 2) * 0.008), y = S.whiskers!.y + (1 - i) * 0.0115; return { from: local(face(x, y)), side: k, up: 1 - i }; })) } : null,
  fit: { top: round(crown - H[1]), temple: round(temple), neck: round(0.128 * B + 0.004), neckAt: [0, round(F.fromHead([0, 0.33, 0.05])[1] - y0 - 0.012), round(F.fromHead([0, 0.33, 0.04])[2])] },
};

// --- GLB ------------------------------------------------------------------------------
const doc = new Document(), buf = doc.createBuffer();
type Data = Float32Array<ArrayBuffer> | Uint16Array<ArrayBuffer> | Uint8Array<ArrayBuffer> | Int8Array<ArrayBuffer>;
const acc = (t: 'VEC3' | 'VEC4' | 'SCALAR' | 'MAT4', a: Data, norm = false) => doc.createAccessor().setType(t).setArray(a).setNormalized(norm).setBuffer(buf);
const prim = doc
  .createPrimitive()
  .setAttribute('POSITION', acc('VEC3', new Float32Array(pos)))
  .setAttribute('NORMAL', acc('VEC3', normal, true))
  .setAttribute('_LAYER', acc('VEC4', layer, true))
  .setAttribute('_FUR', acc('VEC4', fur, true))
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
