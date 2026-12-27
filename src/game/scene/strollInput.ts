// GESTOS DEL PASEO. Arrastrar en cualquier sitio camina hacia ese lado; tocar el suelo va hasta ahí;
// tocar a una mascota la acaricia y tocar una señal hace lo que ofrece. En el ordenador, también flechas y WASD.
import type { StrollSim } from '../../core/game/strollSim';
import type { StrollPick, StrollScene } from './strollScene';

const TAP = 9;
const REACH = 58; // píxeles de arrastre para ir a toda prisa
const KEYS: Record<string, [number, number]> = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };

export type StrollInput = { /** Se llama en cada fotograma: la dirección depende de la cámara. */ tick(): void; dispose(): void };

export function strollInput(el: HTMLElement, scene: StrollScene, sim: StrollSim, onWalk: () => void): StrollInput {
  let drag: { id: number; pick: StrollPick; x0: number; y0: number; x: number; y: number; moved: boolean } | null = null;
  const keys = new Set<string>();
  // Mando que aparece bajo el dedo solo mientras se arrastra.
  const stick = document.createElement('div');
  stick.className = 'w-stick';
  stick.append(document.createElement('i'));
  el.parentElement!.append(stick);

  const point = (e: PointerEvent): [number, number] => {
    const r = el.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1];
  };
  const down = (e: PointerEvent) => {
    if (drag) return;
    drag = { id: e.pointerId, pick: scene.pick(...point(e)), x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, moved: false };
    el.setPointerCapture?.(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const d = drag;
    if (!d || d.id !== e.pointerId) return;
    d.x = e.clientX;
    d.y = e.clientY;
    const [dx, dy] = [d.x - d.x0, d.y - d.y0], l = Math.hypot(dx, dy);
    if (!d.moved && l > TAP) {
      d.moved = true;
      onWalk();
      const r = el.getBoundingClientRect();
      stick.style.left = `${d.x0 - r.left}px`;
      stick.style.top = `${d.y0 - r.top}px`;
      stick.classList.add('on');
    }
    const k = Math.min(1, REACH / (l || 1));
    (stick.firstChild as HTMLElement).style.transform = `translate(${dx * k * 0.6}px, ${dy * k * 0.6}px)`;
  };
  const up = (e: PointerEvent) => {
    const d = drag;
    if (!d || d.id !== e.pointerId) return;
    drag = null;
    stick.classList.remove('on');
    if (d.moved) return sim.steer({ x: 0, z: 0 });
    if (e.type !== 'pointerup' || !d.pick) return;
    if (d.pick.kind === 'mascota') sim.stroke(d.pick.id);
    else if (d.pick.kind === 'rincon') sim.visit(d.pick.spot);
    else {
      onWalk();
      sim.goTo(d.pick.at);
    }
  };
  const press = (e: KeyboardEvent) => {
    if (!KEYS[e.code] || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    if (e.type === 'keydown') {
      keys.add(e.code);
      onWalk();
    } else {
      keys.delete(e.code);
      if (!keys.size) sim.steer({ x: 0, z: 0 });
    }
  };
  const blur = () => {
    keys.clear();
    sim.steer({ x: 0, z: 0 });
  };
  const pointers = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]] as const;
  pointers.forEach(([n, f]) => el.addEventListener(n, f));
  window.addEventListener('keydown', press);
  window.addEventListener('keyup', press);
  window.addEventListener('blur', blur);
  return {
    tick() {
      if (drag?.moved) {
        const [x, y] = [(drag.x - drag.x0) / REACH, (drag.y - drag.y0) / REACH];
        if (Math.hypot(x, y) > 0.12) sim.steer(scene.direction(x, y));
        else sim.steer({ x: 0, z: 0 });
      } else if (keys.size) {
        let [x, y] = [0, 0];
        for (const k of keys) {
          x += KEYS[k][0];
          y += KEYS[k][1];
        }
        const l = Math.hypot(x, y) || 1;
        sim.steer(scene.direction((x / l) * 0.75, (y / l) * 0.75));
      }
    },
    dispose() {
      pointers.forEach(([n, f]) => el.removeEventListener(n, f));
      window.removeEventListener('keydown', press);
      window.removeEventListener('keyup', press);
      window.removeEventListener('blur', blur);
      stick.remove();
    },
  };
}
