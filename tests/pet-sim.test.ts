// Comportamiento de las mascotas: vida propia, sin atravesar muebles ni hacer todas lo mismo.
import { describe, expect, it } from 'vitest';
import { placeableOf } from '../src/core/game/catalog/items';
import { isWalkable } from '../src/core/game/navigation';
import { between, PetSim, type PetInput } from '../src/core/game/petSim';
import { DEFAULT_ROOM, findFreeSpot, roomGrid, type Placed } from '../src/core/game/room';

function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
const pet = (id: string, species: PetInput['species'], extra: Partial<PetInput> = {}): PetInput => ({ id, species, mood: 'activo', treated: false, ...extra });
const THREE = [pet('a', 'oso'), pet('b', 'zorro'), pet('c', 'perro')];

function furnished(): Placed[] {
  let items = [...DEFAULT_ROOM.items];
  for (const id of ['puf', 'mesa', 'estanteria', 'monstera', 'coche', 'cama-nido']) {
    const spot = findFreeSpot(items, id, `x-${id}`);
    if (!spot) throw new Error(id);
    items = [...items, spot];
  }
  return items;
}
function sim(items = furnished(), pets = THREE, seed = 11) {
  const s = new PetSim(seeded(seed));
  s.setRoom(items);
  s.setPets(pets);
  return s;
}
const run = (s: PetSim, seconds: number, each?: (t: number) => void) => {
  for (let t = 0; t < seconds; t += 1 / 30) {
    s.step(1 / 30);
    each?.(t);
  }
};

describe('comportamiento autónomo', () => {
  it('en diez minutos hacen de todo, sin atravesar muebles ni salir de la habitación', () => {
    const items = furnished();
    const s = sim(items);
    const grid = roomGrid(items);
    const seen = new Set<string>();
    const mounted = new Set<string>();
    let inside = 0;
    let frames = 0;
    run(s, 600, () => {
      for (const p of s.pets) {
        const { position } = p.walker.character;
        seen.add(p.activity);
        frames++;
        if (p.y > 0.05 && p.target) mounted.add(items.find((i) => i.uid === p.target)!.itemId);
        if (p.y === 0 && !p.mount && !isWalkable(grid, position)) inside++;
        expect(Math.abs(position.x)).toBeLessThan(3);
        expect(Math.abs(position.z)).toBeLessThan(3);
      }
    });
    for (const k of ['pasear', 'dormir', 'ventana', 'camara', 'pelota', 'juguete', 'mueble', 'amigo']) expect(seen).toContain(k);
    expect(mounted.size).toBeGreaterThan(1);
    expect(inside / frames).toBeLessThan(0.02); // como mucho, un roce al tomar una curva
  });

  it('no hacen todas lo mismo a la vez (salvo jugar juntas)', () => {
    const s = sim();
    let same = 0;
    let n = 0;
    run(s, 400, () => {
      n++;
      const kinds = new Set(s.pets.map((p) => p.activity));
      if (kinds.size === 1) same++;
    });
    expect(same / n).toBeLessThan(0.1);
  });

  it('cada especie tiene su carácter', () => {
    const time = (species: PetInput['species'], kinds: string[]) => {
      let total = 0;
      for (const seed of [3, 5, 8]) {
        const s = sim(furnished(), [pet('a', species)], seed);
        run(s, 500, () => kinds.includes(s.pets[0].activity) && total++);
      }
      return total;
    };
    const rest = ['dormir', 'sentarse', 'mueble'];
    expect(time('oso', rest)).toBeGreaterThan(time('perro', rest));
    expect(time('perro', ['pelota', 'juguete'])).toBeGreaterThan(time('oso', ['pelota', 'juguete']));
  });

  it('con hambre busca comida y juega menos; apática descansa más y no juega', () => {
    const share = (mood: PetInput['mood'], kinds: string[]) => {
      let k = 0;
      let n = 0;
      for (const seed of [3, 5, 8]) {
        const s = sim(furnished(), [pet('a', 'perro', { mood })], seed);
        run(s, 400, () => {
          n++;
          if (kinds.includes(s.pets[0].activity)) k++;
        });
      }
      return k / n;
    };
    expect(share('hambriento', ['buscar-comida'])).toBeGreaterThan(0.1);
    expect(share('hambriento', ['pelota', 'juguete'])).toBeLessThan(share('activo', ['pelota', 'juguete']));
    expect(share('apatico', ['pelota', 'juguete'])).toBe(0);
    expect(share('apatico', ['dormir', 'mueble', 'sentarse'])).toBeGreaterThan(share('activo', ['dormir', 'mueble', 'sentarse']));
  });
});

describe('interacciones', () => {
  it('acariciar funciona con cualquier bienestar', () => {
    for (const mood of ['activo', 'hambriento', 'apatico'] as const) {
      const s = sim(undefined, [pet('a', 'oso', { mood })]);
      run(s, 1);
      s.stroke('a');
      expect(s.pets[0].activity).toBe('caricia');
      run(s, 4);
      expect(s.pets[0].activity).not.toBe('caricia');
    }
  });

  it('va al cuenco, come y termina contenta; sin cuenco come en el suelo', () => {
    for (const items of [furnished(), DEFAULT_ROOM.items.filter((i) => i.itemId !== 'cuenco')]) {
      const s = sim(items);
      run(s, 5);
      s.serve('b', 'racion');
      let ate = false;
      let happy = false;
      run(s, 25, () => {
        ate ||= s.pet('b')!.pose === 'comer';
        happy ||= ate && s.pet('b')!.pose === 'feliz';
      });
      expect([ate, happy, s.food]).toEqual([true, true, null]);
    }
  });

  it('lanzar la pelota: la persigue y la mueve, y la pelota no acaba dentro de un mueble', () => {
    const items = furnished();
    const s = sim(items);
    expect(s.throwBall('c')).toBe(true);
    expect(s.pet('c')!.activity).toBe('pelota');
    run(s, 30);
    const b = s.balls[0];
    for (const i of items) {
      const d = placeableOf(i.itemId)!;
      if (d.flat || d.use?.how === 'pelota') continue;
      expect(Math.abs(b.x - i.x) < d.w / 2 && Math.abs(b.z - i.z) < d.d / 2).toBe(false);
    }
    expect(sim(items.filter((i) => i.itemId !== 'pelota')).throwBall('c')).toBe(false);
  });

  it('actividad compartida: la mascota acompaña delante hasta que termina', () => {
    const s = sim();
    run(s, 20);
    s.startShared('descanso', 'a');
    run(s, 60);
    expect(s.pet('a')).toMatchObject({ activity: 'acompanar', pose: 'dormido' });
    expect(s.pet('a')!.walker.character.position.z).toBeGreaterThan(1);
    s.stopShared();
    run(s, 6);
    expect(s.pet('a')!.activity).not.toBe('acompanar');
  });

  it('si quitas o mueves el mueble que usa, vuelve al suelo libre', () => {
    const items = furnished();
    const s = sim(items, [pet('a', 'oso')], 4);
    let guard = 0;
    while (!(s.pets[0].y > 0.1 && s.pets[0].phase === 'hacer') && guard++ < 60000) s.step(1 / 30);
    const uid = s.pets[0].target;
    s.setRoom(items.filter((i) => i.uid !== uid));
    expect(s.pets[0].y).toBe(0);
    expect(s.pets[0].target).toBeNull();
  });
});

describe('mascota en primer plano', () => {
  it('quien se para entre la cámara y ella se aparta', () => {
    let seed = 5;
    const sim = new PetSim(() => (seed = (seed * 16807) % 2147483647) / 2147483647);
    sim.setPets([
      { id: 'a', species: 'oso', mood: 'activo', treated: false },
      { id: 'b', species: 'perro', mood: 'activo', treated: false },
    ]);
    const [a, b] = sim.pets;
    a.walker = { character: { position: { x: 0, z: 0 }, facing: 0 }, path: [] };
    b.walker = { character: { position: { x: 0.1, z: 1.2 }, facing: 0 }, path: [] };
    a.left = 60;
    const camera = { x: 0, z: 3 };
    sim.makeWay('a', camera);
    for (let i = 0; i < 90; i++) sim.step(1 / 30);
    expect(between(b.walker.character.position, a.walker.character.position, camera, 0.6)).toBe(false);
  });
});
