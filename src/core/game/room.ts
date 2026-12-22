// La habitación: medidas, estilo, objetos colocados y reglas de colocación. Lógica pura.
import { itemOf, placeableOf, type PlaceItem, type SurfaceKind } from './catalog/items';
import type { Obstacle } from './catalog/scenes';
import { buildNavGrid, isWalkable, nearestWalkable, walkCosts, type NavGrid } from './navigation';
import { quantity, type Owned } from './shop';
import type { Vec2 } from './types';

export const ROOM = {
  size: 6, // de -3 a 3 a lo ancho (x) y en profundidad (z); la ventana está al fondo, en z = -3
  height: 3.2,
  walkLimit: 2.62,
  cell: 0.2,
  /** Los objetos no pasan de aquí: delante queda libre para que las mascotas se acerquen. */
  frontLimit: 2,
  snap: 0.1,
  maxItems: 18,
  petRadius: 0.34,
  /** Parte del suelo que tiene que quedar libre y conectada. */
  minFree: 0.32,
} as const;

/** Sitio desde el que se mira por la ventana y sitio al que se acercan a la cámara. */
export const WINDOW_SPOT: Vec2 = { x: 0, z: -2.35 };
export const FRONT_SPOT: Vec2 = { x: 0, z: 2.2 };

export type Placed = { uid: string; itemId: string; x: number; z: number; rot: 0 | 1 | 2 | 3 };
export type RoomStyle = Record<SurfaceKind, string>;
export type Room = { style: RoomStyle; items: Placed[] };

export const DEFAULT_STYLE: RoomStyle = {
  pared: 'pared-arena',
  suelo: 'suelo-claro',
  ventana: 'ventana-cuadrada',
  luz: 'luz-natural',
  exterior: 'exterior-colinas',
};
export const DEFAULT_ROOM: Room = {
  style: DEFAULT_STYLE,
  items: [
    { uid: 'i-alfombra', itemId: 'alfombra', x: 0.1, z: 0.1, rot: 0 },
    { uid: 'i-cama', itemId: 'cama', x: -2.1, z: -1.8, rot: 0 },
    { uid: 'i-cuenco', itemId: 'cuenco', x: 2.1, z: -0.4, rot: 0 },
    { uid: 'i-pelota', itemId: 'pelota', x: 1.2, z: 1.1, rot: 0 },
  ],
};

/** Medidas en el suelo según el giro (cuartos de vuelta). */
export const footprint = (item: PlaceItem, rot: number) => (rot % 2 ? { w: item.d, d: item.w } : { w: item.w, d: item.d });
const isBall = (item: PlaceItem) => item.use?.how === 'pelota';

/** Obstáculos para caminar: todo lo que no es plano ni una pelota. */
export function obstaclesOf(items: Placed[]): Obstacle[] {
  return items.flatMap((p) => {
    const item = placeableOf(p.itemId);
    if (!item || item.flat || isBall(item)) return [];
    return [{ id: p.uid, kind: 'rect' as const, center: { x: p.x, z: p.z }, ...footprint(item, p.rot) }];
  });
}

export function roomGrid(items: Placed[]): NavGrid {
  return buildNavGrid({ size: ROOM.size, walkLimit: ROOM.walkLimit, cell: ROOM.cell, obstacles: obstaclesOf(items) }, ROOM.petRadius);
}

export const snap = (n: number) => Math.round(n / ROOM.snap) * ROOM.snap;

/** Mueve un punto lo justo para que el objeto quepa entre las paredes. */
export function clampToRoom(item: PlaceItem, x: number, z: number, rot: number): Vec2 {
  const f = footprint(item, rot);
  const half = ROOM.size / 2 - 0.04;
  const c = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  return { x: c(snap(x), -half + f.w / 2, half - f.w / 2), z: c(snap(z), -half + f.d / 2, ROOM.frontLimit - f.d / 2) };
}

export type PlacementError = 'fuera' | 'ocupado' | 'sin-paso' | 'lleno';
export const PLACEMENT_TEXT: Record<PlacementError, string> = {
  fuera: 'No cabe ahí',
  ocupado: 'Choca con otro objeto',
  'sin-paso': 'Las mascotas se quedarían sin sitio para andar',
  lleno: 'La habitación está llena',
};

/** ¿Se puede dejar `p` ahí? `null` = sí. Los objetos planos solo chocan entre sí. */
export function placementError(items: Placed[], p: Placed): PlacementError | null {
  const item = placeableOf(p.itemId);
  if (!item) return 'fuera';
  const others = items.filter((o) => o.uid !== p.uid);
  if (others.length >= ROOM.maxItems) return 'lleno';
  const f = footprint(item, p.rot);
  const half = ROOM.size / 2;
  if (Math.abs(p.x) + f.w / 2 > half || p.z - f.d / 2 < -half || p.z + f.d / 2 > ROOM.frontLimit + 1e-6) return 'fuera';
  for (const o of others) {
    const oi = placeableOf(o.itemId);
    if (!oi || !!oi.flat !== !!item.flat) continue;
    const g = footprint(oi, o.rot);
    if (Math.abs(p.x - o.x) < (f.w + g.w) / 2 - 1e-6 && Math.abs(p.z - o.z) < (f.d + g.d) / 2 - 1e-6) return 'ocupado';
  }
  if (!item.flat && !isBall(item)) {
    const grid = roomGrid([...others, p]);
    if (!isWalkable(grid, FRONT_SPOT) && !nearestWalkable(grid, FRONT_SPOT)) return 'sin-paso';
    const reach = walkCosts(grid, FRONT_SPOT);
    let free = 0;
    for (const c of reach) if (Number.isFinite(c)) free++;
    if (free / reach.length < ROOM.minFree) return 'sin-paso';
  }
  return null;
}

/**
 * Busca sitio para un objeto recién sacado del inventario: alfombras y juguetes, en el centro; los
 * muebles, contra la pared del fondo y sin tapar la ventana.
 */
export function findFreeSpot(items: Placed[], itemId: string, uid: string): Placed | null {
  const item = placeableOf(itemId);
  if (!item) return null;
  const spots: Vec2[] = [];
  for (let x = -2.8; x <= 2.8; x += 0.4) for (let z = -2.8; z <= ROOM.frontLimit; z += 0.4) spots.push({ x, z });
  const central = item.flat || item.group === 'juguetes' || item.group === 'cuencos';
  const cost = (s: Vec2) => (central ? Math.hypot(s.x, s.z) : (s.z + 3) * 1.4 + (Math.abs(s.x) < 1.2 ? 2.5 : 0) + Math.abs(s.x) * 0.1);
  spots.sort((a, b) => cost(a) - cost(b));
  for (const rot of [0, 1] as const) {
    for (const s of spots) {
      const p: Placed = { uid, itemId, ...clampToRoom(item, s.x, s.z, rot), rot };
      if (!placementError(items, p)) return p;
    }
  }
  return null;
}

/** Unidades de un mueble que quedan en el inventario sin colocar. */
export function unplaced(owned: Owned, items: Placed[], itemId: string): number {
  return Math.max(0, quantity(owned, itemId) - items.filter((p) => p.itemId === itemId).length);
}

/**
 * Habitación válida a partir de lo guardado: quita lo que no exista o no se tenga, y completa
 * el estilo. Nunca borra nada del inventario.
 */
export function sanitizeRoom(room: Partial<Room> | undefined, owned: Owned): Room {
  if (!room) return DEFAULT_ROOM;
  const style = { ...DEFAULT_STYLE };
  for (const k of Object.keys(style) as SurfaceKind[]) {
    const id = room.style?.[k];
    const item = id ? itemOf(id) : undefined;
    if (id && item?.kind === 'superficie' && item.surface === k && quantity(owned, id) > 0) style[k] = id;
  }
  const used = new Map<string, number>();
  const items = (room.items ?? []).filter((p) => {
    if (!placeableOf(p.itemId)) return false;
    const n = (used.get(p.itemId) ?? 0) + 1;
    used.set(p.itemId, n);
    return n <= quantity(owned, p.itemId);
  });
  return { style, items };
}
