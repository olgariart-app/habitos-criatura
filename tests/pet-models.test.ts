// Las mascotas esculpidas: que cada archivo traiga lo que la escena espera y que ninguna especie
// anterior desaparezca al añadir nuevas.
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { describe, expect, it } from 'vitest';
import { defaultLook, MARK_COLORS, MARKS, PET_COLORS, SPECIES } from '../src/core/game/catalog/species';

const BONES = ['cadera', 'pecho', 'cabeza', 'cola1', 'cola2', 'cola3', ...['I', 'D'].flatMap((s) => ['oreja', 'brazo', 'antebrazo', 'mano', 'muslo', 'pierna', 'cana'].map((b) => b + s))];

describe('especies', () => {
  it('conserva las anteriores y añade las básicas', () => {
    expect(SPECIES.map((s) => s.id).sort()).toEqual(['boro', 'conejo', 'gato', 'perro', 'tiko', 'zuri']);
  });

  it('el aspecto inicial de cada especie se puede volver a elegir', () => {
    for (const s of SPECIES) {
      const look = defaultLook(s.id);
      expect(PET_COLORS).toContain(look.color);
      expect(MARK_COLORS).toContain(look.markColor);
      expect(MARKS.map((m) => m.id)).toContain(look.mark);
    }
  });

  for (const id of ['gato', 'perro', 'conejo', 'zorro', 'oso', 'dragon'])
    it(`${id}: esqueleto, ojos, marcas y tamaño`, async () => {
      await MeshoptDecoder.ready;
      const file = readFileSync(`src/game/models/pets/${id}.glb`);
      expect(file.length).toBeLessThan(400 * 1024);
      const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).readBinary(file);
      const nodes = doc.getRoot().listNodes();
      expect(nodes.map((n) => n.getName())).toEqual(expect.arrayContaining(id === 'dragon' ? [...BONES, 'alaI', 'alaD'] : BONES));
      expect(nodes.find((n) => n.getName() === 'cabeza')!.getExtras().eyes).toHaveLength(2);
      const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0];
      expect(prim.listSemantics()).toEqual(expect.arrayContaining(['POSITION', 'NORMAL', 'JOINTS_0', 'WEIGHTS_0', '_ZONE', '_MARK', '_SOFT']));
      expect(prim.getIndices()!.getCount() / 3).toBeLessThanOrEqual(26000);
      // Las marcas son distancias a su borde: lo positivo se pinta. Cada una pinta alguna parte, y los pesos del esqueleto suman 1
      const mark = prim.getAttribute('_MARK')!, weight = prim.getAttribute('WEIGHTS_0')!;
      const most = [0, 0, 0, 0];
      const v: number[] = [];
      for (let i = 0; i < mark.getCount(); i++) {
        mark.getElement(i, v).forEach((x, k) => (most[k] = Math.max(most[k], x)));
        expect(weight.getElement(i, []).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 1);
      }
      for (const m of most) expect(m).toBeGreaterThan(0.5);
    });
});
