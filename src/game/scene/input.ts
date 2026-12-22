// GESTOS sobre la escena: tocar, acariciar, lanzar la pelota, mirar alrededor y mover muebles.
import type { GameViewProps } from '../../core/game/view';
import type { Pick, WorldScene } from './worldScene';

const TAP = 9; // píxeles que puede moverse un toque sin dejar de serlo

export function attachInput(el: HTMLElement, world: WorldScene, props: () => GameViewProps): () => void {
  let active: { id: number; pick: Pick; x0: number; y0: number; x: number; y: number; t0: number; moved: boolean; grab?: { dx: number; dz: number } } | null = null;

  const point = (e: PointerEvent): [number, number] => {
    const r = el.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1];
  };

  const down = (e: PointerEvent) => {
    if (active) return;
    const pick = world.pick(...point(e));
    active = { id: e.pointerId, pick, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t0: e.timeStamp, moved: false };
    el.setPointerCapture?.(e.pointerId);
    if (pick?.kind === 'objeto') {
      const at = world.floorAt(...point(e));
      const item = props().room.items.find((i) => i.uid === pick.id);
      if (at?.kind === 'suelo' && item) active.grab = { dx: item.x - at.at.x, dz: item.z - at.at.z };
      props().onPickItem?.(pick.id);
    }
  };

  const move = (e: PointerEvent) => {
    const a = active;
    if (!a || a.id !== e.pointerId) return;
    const dx = e.clientX - a.x;
    const dy = e.clientY - a.y;
    if (!a.moved && Math.hypot(e.clientX - a.x0, e.clientY - a.y0) > TAP) {
      a.moved = true;
      if (a.pick?.kind === 'mascota') props().onGesture?.('caricia');
      else if (a.pick?.kind !== 'objeto' && a.pick?.kind !== 'pelota') props().onGesture?.('mirar');
    }
    if (!a.moved) return;
    a.x = e.clientX;
    a.y = e.clientY;
    if (a.pick?.kind === 'mascota') props().sim.stroke(a.pick.id);
    else if (a.pick?.kind === 'objeto') {
      const at = world.floorAt(...point(e));
      if (at?.kind === 'suelo') props().onDragItem?.(a.pick.id, { x: at.at.x + (a.grab?.dx ?? 0), z: at.at.z + (a.grab?.dz ?? 0) });
    } else if (a.pick?.kind !== 'pelota' && world.mode !== 'decorar') {
      world.held = true;
      world.rig.lookAround(dx, dy);
    }
  };

  const up = (e: PointerEvent) => {
    const a = active;
    if (!a || a.id !== e.pointerId) return;
    active = null;
    world.held = false;
    const p = props();
    if (a.moved) {
      if (a.pick?.kind === 'pelota' && e.type === 'pointerup') {
        // Deslizar hacia arriba lanza hacia el fondo; hacia un lado, a ese lado.
        const s = Math.max(0.12, (e.timeStamp - a.t0) / 1000) * 420;
        const c = (v: number) => Math.max(-1.8, Math.min(1.8, v));
        p.onThrow?.({ x: c((e.clientX - a.x0) / s), z: c((e.clientY - a.y0) / s) });
      }
      p.onGesture?.(null);
      return;
    }
    if (e.type !== 'pointerup') return;
    if (a.pick?.kind === 'mascota') p.onTapPet?.(a.pick.id);
    else if (a.pick?.kind === 'pelota') p.onThrow?.();
    else if (world.mode === 'decorar') {
      if (a.pick?.kind !== 'objeto') p.onPickItem?.(null);
    } else if (a.pick?.kind === 'suelo') p.onTapFloor?.(a.pick.at);
  };

  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  return () => {
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', up);
    el.removeEventListener('pointercancel', up);
  };
}
