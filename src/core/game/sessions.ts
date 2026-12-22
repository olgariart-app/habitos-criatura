// Actividades compartidas (concentración, descanso, respiración): un temporizador con hora de
// inicio, así sigue contando aunque el iPhone se bloquee. No dan créditos: la fuente de
// recompensas son los hábitos.
import type { SharedKind } from './petSim';

export type Session = { kind: SharedKind; petId: string; startedAt: string; minutes: number };
export type SessionRecord = Session & { endedAt: string; completed: boolean };

export const SESSIONS: { kind: SharedKind; name: string; about: string; minutes: number[] }[] = [
  { kind: 'concentracion', name: 'Concentración', about: 'Tu mascota se queda cerca mientras trabajas o estudias.', minutes: [15, 25, 45] },
  { kind: 'descanso', name: 'Descanso', about: 'Una pausa sin hacer nada. Tu mascota se echa la siesta contigo.', minutes: [5, 10, 20] },
  { kind: 'respiracion', name: 'Respiración', about: 'Respirad a la vez, siguiendo el ritmo del círculo.', minutes: [1, 3, 5] },
];
export const sessionInfo = (k: SharedKind) => SESSIONS.find((s) => s.kind === k)!;

export function remainingMs(s: Session, now: Date): number {
  return Math.max(0, Date.parse(s.startedAt) + s.minutes * 60_000 - now.getTime());
}

/** Respiración pausada: tomar aire, mantener y soltar (segundos). */
export const BREATH = [
  { phase: 'inhala', text: 'Toma aire', seconds: 4 },
  { phase: 'mantén', text: 'Mantén', seconds: 2 },
  { phase: 'exhala', text: 'Suelta el aire', seconds: 6 },
] as const;
const CYCLE = BREATH.reduce((s, b) => s + b.seconds, 0);

/** Momento de la respiración: texto y cuánto aire hay (0 = vacío, 1 = lleno). */
export function breathAt(seconds: number): { text: string; air: number } {
  let t = ((seconds % CYCLE) + CYCLE) % CYCLE;
  for (const b of BREATH) {
    if (t < b.seconds) {
      const k = t / b.seconds;
      const ease = k * k * (3 - 2 * k);
      return { text: b.text, air: b.phase === 'inhala' ? ease : b.phase === 'exhala' ? 1 - ease : 1 };
    }
    t -= b.seconds;
  }
  return { text: BREATH[0].text, air: 0 };
}

/** «24:05» */
export function clockText(ms: number): string {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
