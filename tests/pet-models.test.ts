// Los animales esculpidos: que el catálogo, los archivos y las imágenes coincidan, y que cada archivo traiga lo que
// la escena espera.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { describe, expect, it } from 'vitest';
import { SPECIES, varietiesOf, VARIETIES } from '../src/core/game/catalog/species';

const BONES = ['cadera', 'pecho', 'cabeza', 'cola1', 'cola2', 'cola3', ...['I', 'D'].flatMap((s) => ['oreja', 'brazo', 'antebrazo', 'mano', 'muslo', 'pierna', 'cana'].map((b) => b + s))];

describe('catálogo de animales', () => {
  it('seis especies, cada una con varias variedades', () => {
    expect(SPECIES.map((s) => s.id).sort()).toEqual(['conejo', 'gato', 'oso', 'perro', 'vaca', 'zorro']);
    for (const s of SPECIES) expect(varietiesOf(s.id).length).toBeGreaterThanOrEqual(3);
    expect(varietiesOf('gato').map((v) => v.id)).toEqual(expect.arrayContaining(['gato-naranja', 'gato-blanco', 'gato-negro', 'gato-atigrado', 'gato-tricolor', 'gato-siames']));
    expect(varietiesOf('oso').map((v) => v.id)).toEqual(expect.arrayContaining(['oso-polar', 'oso-marron', 'oso-panda', 'oso-panda-rojo']));
  });
  it('hay un modelo y dos imágenes por variedad, y ninguno de más', () => {
    const models = readdirSync('src/game/models/pets').filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4));
    expect(models.sort()).toEqual(VARIETIES.map((v) => v.id).sort());
    for (const v of VARIETIES) for (const f of [`${v.id}.webp`, `${v.id}-cara.webp`]) expect(existsSync(`public/pets/${f}`), f).toBe(true);
  });
  it('dentro de una especie las proporciones cambian: no es el mismo cuerpo con otro color', async () => {
    const heights = new Set<string>();
    for (const v of varietiesOf('perro')) {
      const nodes = (await read(v.id)).getRoot().listNodes();
      heights.add(['cadera', 'cola3'].flatMap((b) => nodes.find((n) => n.getName() === b)!.getTranslation().map((x) => x.toFixed(2))).join());
    }
    expect(heights.size).toBe(varietiesOf('perro').length);
  });

  for (const { id } of VARIETIES)
    it(`${id}: esqueleto, cara, capas de color y tamaño`, async () => {
      expect(readFileSync(`src/game/models/pets/${id}.glb`).length).toBeLessThan(260 * 1024);
      const doc = await read(id);
      const nodes = doc.getRoot().listNodes();
      expect(nodes.map((n) => n.getName())).toEqual(expect.arrayContaining(BONES));
      const extras = nodes.find((n) => n.getName() === 'cabeza')!.getExtras() as { eyes: unknown[]; coat: { layers: unknown[] }; fit: object };
      expect(extras.eyes).toHaveLength(2);
      expect(Object.keys(extras.fit).sort()).toEqual(['neck', 'neckAt', 'temple', 'top']);
      const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0];
      expect(prim.listSemantics()).toEqual(expect.arrayContaining(['POSITION', 'NORMAL', 'JOINTS_0', 'WEIGHTS_0', '_LAYER', '_FUR', '_SOFT']));
      expect(prim.getIndices()!.getCount() / 3).toBeLessThanOrEqual(15000);
      // Cada capa de color es la distancia a su borde: lo positivo se pinta, y cada una pinta alguna parte
      const layer = prim.getAttribute('_LAYER')!, weight = prim.getAttribute('WEIGHTS_0')!;
      const most = [-1, -1, -1, -1], v: number[] = [];
      for (let i = 0; i < layer.getCount(); i++) {
        layer.getElement(i, v).forEach((x, k) => (most[k] = Math.max(most[k], x)));
        expect(weight.getElement(i, []).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 1);
      }
      extras.coat.layers.forEach((_, k) => expect(most[k]).toBeGreaterThan(0.05));
    });
});

async function read(id: string) {
  await MeshoptDecoder.ready;
  return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).readBinary(readFileSync(`src/game/models/pets/${id}.glb`));
}
