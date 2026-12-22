// Lógica reutilizable del juego: rutas y movimiento continuo.
import { describe, expect, it } from 'vitest';
import { clampView } from '../src/core/game/camera';
import type { SceneDef } from '../src/core/game/catalog/scenes';
import { step, WALK_SPEED, type Walker } from '../src/core/game/movement';
import { buildNavGrid, findPath, isWalkable, navGridFor } from '../src/core/game/navigation';

const scene: SceneDef = {
  id: 'prueba',
  name: 'Prueba',
  size: 10,
  walkLimit: 4.6,
  cell: 0.25,
  spawn: { x: -3, z: 0 },
  obstacles: [{ kind: 'rect', id: 'muro', center: { x: 0, z: 0 }, w: 1, d: 6 }],
};
const grid = buildNavGrid(scene);

describe('rutas (cuadrícula interna)', () => {
  it('línea recta cuando no hay nada en medio', () => {
    expect(findPath(grid, { x: -3, z: -4 }, { x: -3, z: 4 })).toEqual([{ x: -3, z: 4 }]);
  });
  it('rodea un obstáculo sin atravesarlo', () => {
    const path = findPath(grid, { x: -3, z: 0 }, { x: 3, z: 0 });
    expect(path.length).toBeGreaterThan(1);
    expect(path.at(-1)).toEqual({ x: 3, z: 0 });
    // Ningún tramo cruza el muro: se comprueba punto a punto.
    let prev = { x: -3, z: 0 };
    for (const p of path) {
      for (let t = 0; t <= 1; t += 0.02) expect(isWalkable(grid, { x: prev.x + (p.x - prev.x) * t, z: prev.z + (p.z - prev.z) * t })).toBe(true);
      prev = p;
    }
  });
  it('la ruta está suavizada: pocos tramos rectos, no casilla a casilla', () => {
    expect(findPath(grid, { x: -3, z: 0 }, { x: 3, z: 0 }).length).toBeLessThanOrEqual(4);
  });
  it('tocar dentro de un obstáculo lleva al punto libre más cercano', () => {
    const path = findPath(grid, { x: -3, z: 0 }, { x: 0, z: 0 });
    expect(isWalkable(grid, path.at(-1)!)).toBe(true);
  });
  it('la cuadrícula de cada escenario se calcula una sola vez', () => {
    expect(navGridFor(scene)).toBe(navGridFor(scene));
  });
});

describe('movimiento continuo', () => {
  const walker = (path = [{ x: 1, z: 0 }]): Walker => ({ character: { position: { x: 0, z: 0 }, facing: 0 }, path });
  it('avanza poco a poco según el tiempo, sin saltos', () => {
    const r = step(walker(), 0.1);
    expect(r.walker.character.position.x).toBeCloseTo(WALK_SPEED * 0.1);
    expect(r.moving).toBe(true);
    expect(r.arrived).toBe(false);
  });
  it('llega al final y avisa una sola vez', () => {
    let w = walker();
    let arrivals = 0;
    for (let i = 0; i < 20; i++) {
      const r = step(w, 1 / 30);
      if (r.arrived) arrivals++;
      w = r.walker;
    }
    expect(w.character.position).toEqual({ x: 1, z: 0 });
    expect(arrivals).toBe(1);
  });
  it('un fotograma muy largo no hace saltar al personaje', () => {
    expect(step(walker([{ x: 10, z: 0 }]), 5).walker.character.position.x).toBeCloseTo(WALK_SPEED * 0.1);
  });
  it('gira poco a poco hacia donde camina', () => {
    const r = step(walker([{ x: 0, z: -5 }]), 1 / 60);
    expect(r.walker.character.facing).not.toBe(0);
    expect(Math.abs(r.walker.character.facing)).toBeLessThan(Math.PI);
  });
});

describe('curvas suaves en las esquinas', () => {
  // Recorre una ruta real alrededor del muro fotograma a fotograma (60 por segundo).
  const walk = (from = { x: -3, z: 0 }, to = { x: 3, z: 0 }) => {
    let w: Walker = { character: { position: from, facing: 0 }, path: findPath(grid, from, to) };
    const pos = [from];
    let arrivals = 0;
    for (let i = 0; i < 2000 && w.path.length; i++) {
      const r = step(w, 1 / 60);
      if (r.arrived) arrivals++;
      w = r.walker;
      pos.push(w.character.position);
    }
    return { pos, arrivals, end: w.character.position };
  };
  const { pos, arrivals, end } = walk();
  it('llega exactamente al destino y avisa una vez', () => {
    expect(end).toEqual({ x: 3, z: 0 });
    expect(arrivals).toBe(1);
  });
  it('nunca se acerca a menos de 15 cm del obstáculo (no lo atraviesa)', () => {
    const tight = buildNavGrid(scene, 0.15);
    expect(pos.every((p) => isWalkable(tight, p))).toBe(true);
  });
  it('velocidad constante: sin saltos ni frenazos', () => {
    const d = pos.slice(1, -1).map((p, i) => Math.hypot(p.x - pos[i].x, p.z - pos[i].z));
    const v = WALK_SPEED / 60;
    expect(Math.max(...d)).toBeLessThanOrEqual(v + 1e-9);
    expect(Math.min(...d.slice(1))).toBeGreaterThan(v * 0.5);
  });
  it('sin cambios bruscos de dirección: en cada fotograma gira poco', () => {
    const dir = pos.slice(1).map((p, i) => Math.atan2(p.x - pos[i].x, p.z - pos[i].z));
    const turns = dir.slice(1).map((a, i) => Math.abs(Math.atan2(Math.sin(a - dir[i]), Math.cos(a - dir[i]))));
    // Antes, en cada esquina giraba de golpe ~45-90°; ahora reparte el giro en varios fotogramas.
    expect(Math.max(...turns)).toBeLessThan(0.35);
  });
});

describe('cámara', () => {
  it('una vista guardada se corrige si no es válida', () => {
    expect(clampView(undefined)).toEqual({ x: 0, z: 0.6, zoom: 1 });
    expect(clampView({ x: 50, z: -50, zoom: 9 })).toEqual({ x: 6, z: -6, zoom: 3.5 });
    expect(clampView({ x: NaN, z: 0, zoom: 1 })).toEqual({ x: 0, z: 0.6, zoom: 1 });
  });
});
