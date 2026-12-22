// Pequeña celebración al completar un hábito: unas chispas que salen del botón pulsado.
import { useSyncExternalStore, type CSSProperties } from 'react';

type Burst = { id: number; x: number; y: number };
const COLORS = ['var(--mint)', 'var(--blue)', 'var(--violet)', 'var(--sun)', 'var(--coral)'];
const PIECES = 12;

let bursts: Burst[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const set = (b: Burst[]) => {
  bursts = b;
  listeners.forEach((l) => l());
};

export function burstFrom(el: Element): void {
  const r = el.getBoundingClientRect();
  const id = nextId++;
  set([...bursts, { id, x: r.left + r.width / 2, y: r.top + r.height / 2 }]);
  setTimeout(() => set(bursts.filter((b) => b.id !== id)), 900);
}

export function BurstLayer() {
  const list = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => bursts,
  );
  return (
    <>
      {list.map((b) => (
        <div key={b.id} className="burst" style={{ left: b.x, top: b.y }} aria-hidden="true">
          {Array.from({ length: PIECES }, (_, i) => (
            <i
              key={i}
              style={{ '--a': `${(360 / PIECES) * i + (i % 2) * 9}deg`, '--d': `${44 + (i % 3) * 16}px`, background: COLORS[i % COLORS.length] } as CSSProperties}
            />
          ))}
        </div>
      ))}
    </>
  );
}
