// Registrar un hábito desde la interfaz: guarda y, si con ello queda completado, lo confirma
// con un aviso que permite deshacerlo.
import type { Habit, ISODate } from '../core/types';
import { restoreLog, setLog } from '../data/habitsRepo';
import { hideSnack, showSnack } from './snackbar';

export async function logAmount(habit: Habit, day: ISODate, amount: number): Promise<void> {
  const about = `${habit.id}:${day}`;
  hideSnack(about); // un «Deshacer» anterior de este mismo día ya no valdría
  const before = await setLog(habit.id, day, amount);
  const goal = habit.target.amount;
  if ((before?.amount ?? 0) >= goal || amount < goal) return;
  showSnack({
    text: 'Hábito completado',
    about,
    undo: () => {
      hideSnack(about);
      void restoreLog(habit.id, day, before).then(() => showSnack({ text: 'Cambio deshecho', about }));
    },
  });
}
