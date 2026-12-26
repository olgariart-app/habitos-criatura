// Uso: npx vite-node tools/arte/arcilla/esculpir.ts <gato|perro|conejo|zorro> <salida.glb>
import { writeFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { surface, type V } from '../malla';
import { field, FORMAS, type Id } from './formas';

const [id, file] = process.argv.slice(-2) as [Id, string];
const S = FORMAS[id];
const f = (p: V) => field(S, p);
const { positions, indices } = surface(f, [-0.34, -0.006, -0.46], [0.34, 0.9, 0.34], 0.0046);
await MeshoptSimplifier.ready;
// El color cuenta al simplificar: junto a los bordes de cada zona se conservan más triángulos
const zones = (p: V) => { const z = S.zones(p, S.parts(p)); return [z.pale, z.mark, z.inner, z.dark]; };
const full = new Float32Array((positions.length / 3) * 4);
for (let i = 0; i < full.length / 4; i++) full.set(zones([positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]]).map((v) => Math.max(-0.012, Math.min(0.012, v)) / 0.012), i * 4);
const [simple] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(indices), new Float32Array(positions), 3, full, 4, [0.03, 0.03, 0.03, 0.03], null, 28000 * 3, 0.01, ['LockBorder']);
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
const snap = (v: number) => Math.round(Math.max(-1, Math.min(1, v / 0.03)) * 127);
const normal = new Int8Array(n * 3), zone = new Int8Array(n * 4), soft = new Uint8Array(n * 4); // rubor · oclusión
for (let i = 0; i < n; i++) {
  const p: V = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  const g = grad(p);
  normal.set(g.map((v) => Math.round(v * 127)), i * 3);
  zone.set(zones(p).map(snap), i * 4);
  const c = S.cheek;
  const blush = p[2] > 0.1 ? Math.max(0, 1 - Math.hypot(Math.abs(p[0]) - c.x, p[1] - c.y) / c.r) : 0;
  let ao = 0;
  for (const [h, w] of [[0.015, 0.3], [0.04, 0.35], [0.09, 0.35]]) ao += w * Math.min(1, Math.max(0, Math.min(f([p[0] + g[0] * h, p[1] + g[1] * h, p[2] + g[2] * h]), p[1] + g[1] * h + h * 0.4) / h));
  soft.set([blush * 255, ao * 255, 0, 0].map(Math.round), i * 4);
}
/** Punto de la superficie visto de frente. */
const face = (x: number, y: number): V => { let z = 0.4; for (let i = 0; i < 400 && f([x, y, z]) > 0.0002; i++) z -= Math.max(0.0004, f([x, y, z]) * 0.5); return [x, y, z]; };
const doc = new Document(), buf = doc.createBuffer();
const acc = (t: 'VEC3' | 'VEC4' | 'SCALAR', a: Float32Array<ArrayBuffer> | Uint32Array<ArrayBuffer> | Uint8Array<ArrayBuffer> | Int8Array<ArrayBuffer>, norm = false) => doc.createAccessor().setType(t).setArray(a).setNormalized(norm).setBuffer(buf);
const prim = doc.createPrimitive().setAttribute('POSITION', acc('VEC3', new Float32Array(pos))).setAttribute('NORMAL', acc('VEC3', normal, true)).setAttribute('_ZONE', acc('VEC4', zone, true)).setAttribute('_SOFT', acc('VEC4', soft, true)).setIndices(acc('SCALAR', new Uint32Array(idx)));
const nose = face(0, S.nose.y);
doc.createScene().addChild(doc.createNode('cuerpo').setMesh(doc.createMesh('cuerpo').addPrimitive(prim)).setExtras({
  eyes: [-1, 1].map((s) => { const at = face(s * S.eye.x, S.eye.y); return { at, n: grad(at, 0.01), r: [S.eye.rx, S.eye.ry] }; }),
  nose: { at: nose, n: grad(nose, 0.01), r: S.nose.r },
  lines: S.lines.map((l) => ({ r: l.r, pts: l.pts.map(([x, y]) => face(x, y)) })),
}));
await MeshoptEncoder.ready;
doc.createExtension(KHRMeshQuantization).setRequired(true);
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
const out = await new NodeIO().registerExtensions([KHRMeshQuantization, EXTMeshoptCompression]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }).writeBinary(doc);
writeFileSync(file, out);
console.log(id, 'vértices', n, 'triángulos', idx.length / 3, 'KB', Math.round(out.length / 1024));
