// Aviso breve de la parte de abajo: un solo hueco para «hecho», «deshecho» y los créditos.
import { useSyncExternalStore } from 'react';

export type Snack = {
  id: number;
  text: string;
  detail?: string;
  credits?: number;
  /** Solo al completar: vuelve al estado anterior. */
  undo?: () => void;
  /** A qué se refiere, para retirarlo si eso cambia después por otro camino. */
  about?: string;
};

const TIME = 4000;
const TIME_UNDO = 6000;
/** Margen para que los créditos, que se calculan justo después, se sumen al mismo aviso. */
const SAME_ACTION = 1500;

let current: Snack | null = null;
let shownAt = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
let nextId = 1;
const listeners = new Set<() => void>();
const set = (s: Snack | null) => {
  current = s;
  listeners.forEach((l) => l());
};

export function showSnack(s: Omit<Snack, 'id'>): void {
  clearTimeout(timer);
  shownAt = Date.now();
  set({ ...s, id: nextId++ });
  timer = setTimeout(() => set(null), s.undo ? TIME_UNDO : TIME);
}

export function hideSnack(about?: string): void {
  if (!current || (about !== undefined && current.about !== about)) return;
  clearTimeout(timer);
  set(null);
}

/** Créditos ganados o corregidos: se añaden al aviso de esa misma acción o salen solos. */
export function snackCredits(credits: number, fallback: string, detail?: string): void {
  if (current && Date.now() - shownAt < SAME_ACTION && current.credits === undefined) set({ ...current, credits, detail });
  else if (current?.undo) return; // no tapa un «Deshacer» en curso
  else showSnack({ text: fallback, credits, detail });
}

export function useSnack(): Snack | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}
