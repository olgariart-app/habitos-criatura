// Paseo por el barrio: que todo sea accesible, que las mascotas vayan juntas y que nada bloquee.
import { describe, expect, it } from 'vitest';
import { createDB } from '../src/data/db';
import { discover, readStroll } from '../src/data/game/worldRepo';
import { readWallet } from '../src/data/game/walletRepo';
import { HIDING, HOME_DOOR, KEEPSAKES, SPOTS } from '../src/core/game/catalog/neighbourhood';
import { costAt, isWalkable, nearestWalkable, walkCosts } from '../src/core/game/navigation';
import type { PetInput } from '../src/core/game/petSim';
import { StrollSim, zoneGrid, type StrollEvent } from '../src/core/game/strollSim';

const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const pet = (id: string, species: PetInput['species']): PetInput => ({ id, species, mood: 'activo', treated: false });
const trio = () => [pet('a', 'gato'), pet('b', 'oso'), pet('c', 'conejo')];
const at = (s: StrollSim, i = 0) => s.pets[i].walker.character.position;
const far = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const run = (s: StrollSim, seconds: number, each?: () => void) => {
  for (let t = 0; t < seconds; t += 1 / 30) {
    s.step(1 / 30);
    each?.();
  }
};

/** Al doblar una esquina en curva puede rozar el margen (menos de una casilla), nunca el objeto. */
const grazes = (p: { x: number; z: number }) => (isWalkable(zoneGrid(), p) ? 0 : far(p, nearestWalkable(zoneGrid(), p)!));

describe('el barrio', () => {
  it('se llega andando a todos los rincones y escondites desde casa', () => {
    const g = zoneGrid();
    const costs = walkCosts(g, HOME_DOOR);
    for (const p of [...SPOTS.map((s) => s.at), ...HIDING]) {
      expect(isWalkable(g, p), JSON.stringify(p)).toBe(true);
      expect(costAt(g, costs, p), JSON.stringify(p)).toBeLessThan(60);
    }
  });
  it('no repite ids', () => {
    for (const l of [SPOTS, KEEPSAKES]) expect(new Set(l.map((x) => x.id)).size).toBe(l.length);
  });
});

describe('pasear', () => {
  it('va a cada rincón, hace algo y lo cuenta', () => {
    const s = new StrollSim(trio(), seeded(3));
    const events: StrollEvent[] = [];
    s.onEvent = (e) => events.push(e);
    run(s, 2);
    for (const spot of SPOTS) {
      s.visit(spot);
      run(s, 45);
      expect(far(at(s), spot.at), spot.id).toBeLessThan(0.6);
    }
    expect(events.filter((e) => e.kind === 'rincon').map((e) => e.kind === 'rincon' && e.spot.id)).toEqual(SPOTS.map((x) => x.id));
  });
  it('las que acompañan no se pierden, no se pisan y nadie atraviesa nada', () => {
    const s = new StrollSim(trio(), seeded(8));
    const rnd = seeded(21);
    run(s, 2);
    let worst = 0;
    for (let k = 0; k < 40; k++) {
      const a = rnd() * Math.PI * 2;
      s.steer({ x: Math.sin(a), z: Math.cos(a) });
      run(s, 3, () => {
        for (let i = 0; i < 3; i++) expect(grazes(at(s, i))).toBeLessThan(0.3);
        worst = Math.max(worst, far(at(s), at(s, 1)), far(at(s), at(s, 2)));
      });
    }
    s.steer({ x: 0, z: 0 });
    run(s, 8);
    expect(worst).toBeLessThan(14);
    for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) {
      expect(far(at(s, i), at(s, j))).toBeGreaterThan(0.5);
      expect(far(at(s, i), at(s, j))).toBeLessThan(4.5);
    }
  });
  it('encuentra un recuerdo al pasar por encima, una sola vez', () => {
    const s = new StrollSim([pet('a', 'perro')], seeded(5));
    const events: StrollEvent[] = [];
    s.onEvent = (e) => events.push(e);
    expect(s.finds).toHaveLength(3);
    s.goTo(s.finds[0].at);
    run(s, 40);
    expect(s.finds.length).toBeLessThan(3);
    const got = events.flatMap((e) => (e.kind === 'hallazgo' ? [e.item.id] : []));
    expect(new Set(got).size).toBe(got.length);
  });
  it('una caricia la para y la alegra, sin moverla', () => {
    const s = new StrollSim(trio(), seeded(2));
    run(s, 4);
    const before = { ...at(s) };
    s.stroke('a');
    run(s, 1);
    expect([s.leader.pose, far(before, at(s))]).toEqual(['feliz', 0]);
  });
});

describe('lo descubierto en el barrio', () => {
  it('se guarda una sola vez, sin créditos ni experiencia', async () => {
    const db = createDB('paseo');
    expect(await discover('spots', 'fuente', db)).toBe(true);
    expect(await discover('spots', 'fuente', db)).toBe(false);
    await discover('keepsakes', 'pluma', db);
    expect(await readStroll(db)).toEqual({ spots: ['fuente'], keepsakes: ['pluma'] });
    expect(await readWallet(db)).toMatchObject({ credits: 0, xp: 0 });
  });
});
