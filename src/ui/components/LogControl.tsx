// Controles para registrar un día. LogControl: casilla (hábitos de «1 vez») o − cantidad + (el resto).
// LogTile: lo mismo en grande, para las tarjetas de Hábitos.
import { useState } from 'react';
import type { Habit, ISODate } from '../../core/types';
import { logAmount } from '../habitLog';
import { Ring } from './Ring';
import { IconCheck, IconMinus, IconPlus } from './Icons';

const stepOf = (h: Habit) => (h.target.unit === 'minutos' ? 5 : 1);

/** Escribir la cantidad a mano. */
function AmountForm({ habit, day, amount, onClose }: { habit: Habit; day: ISODate; amount: number; onClose: () => void }) {
  const [draft, setDraft] = useState(String(amount || ''));
  return (
    <form
      className="qty-edit"
      onSubmit={(e) => {
        e.preventDefault();
        const v = Number(draft.replace(',', '.'));
        if (Number.isFinite(v) && v >= 0) void logAmount(habit, day, v);
        onClose();
      }}
    >
      <input autoFocus inputMode="decimal" value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Cantidad" />
      <button className="btn primary small-btn">OK</button>
    </form>
  );
}

export function LogControl({ habit, day, amount }: { habit: Habit; day: ISODate; amount: number }) {
  const simple = habit.target.unit === 'veces' && habit.target.amount === 1;
  const done = amount >= habit.target.amount;
  const step = stepOf(habit);
  const [editing, setEditing] = useState(false);

  if (simple) {
    return (
      <button
        className={`check ${done ? 'on' : ''}`}
        aria-label={done ? `Desmarcar ${habit.name}` : `Marcar ${habit.name}`}
        aria-pressed={done}
        onClick={() => void logAmount(habit, day, done ? 0 : 1)}
      >
        <i>
          <IconCheck size={18} />
        </i>
      </button>
    );
  }

  if (editing) return <AmountForm habit={habit} day={day} amount={amount} onClose={() => setEditing(false)} />;

  return (
    <div className={`stepper ${done ? 'on' : ''}`}>
      <button aria-label="Restar" disabled={amount <= 0} onClick={() => void logAmount(habit, day, Math.max(0, amount - step))}>
        <IconMinus size={18} />
      </button>
      <button
        className="qty"
        onClick={() => setEditing(true)}
        aria-label="Escribir cantidad"
      >
        {amount.toLocaleString('es-ES', { maximumFractionDigits: 2 })}
        {habit.target.unit !== 'veces' && <small>{habit.target.unit.slice(0, 3)}</small>}
      </button>
      <button aria-label="Sumar" onClick={() => void logAmount(habit, day, amount + step)}>
        <IconPlus size={18} />
      </button>
    </div>
  );
}

/**
 * Parte de abajo de una tarjeta: la cantidad en grande (se toca para escribirla) y un anillo con el
 * progreso y el botón de sumar. `value` y `goal` son lo que se enseña; `amount`, lo registrado ese día.
 */
export function LogTile({ habit, day, amount, value, goal, format }: { habit: Habit; day: ISODate; amount: number; value: number; goal: number; format: (n: number) => string }) {
  const simple = habit.target.unit === 'veces' && habit.target.amount === 1;
  const step = stepOf(habit);
  const [editing, setEditing] = useState(false);
  if (editing) return <AmountForm habit={habit} day={day} amount={amount} onClose={() => setEditing(false)} />;

  const text = format(value);
  const number = (
    <>
      <strong className={text.length > 4 ? 'long' : text.length > 2 ? 'mid' : ''}>{text}</strong>
      <span>
        / {format(goal)}
        {!simple && habit.target.unit !== 'veces' ? ` ${habit.target.unit === 'minutos' ? 'min' : habit.target.unit}` : ''}
      </span>
    </>
  );
  // Un hábito semanal de «una vez» ya marcado hoy: su botón lo desmarca.
  const marked = simple && amount >= 1;
  return (
    <div className="tile-log">
      {simple ? (
        <span className="tile-number">{number}</span>
      ) : (
        <button className="tile-number" onClick={() => setEditing(true)} aria-label={`Escribir cantidad de ${habit.name}`}>
          {number}
        </button>
      )}
      {!simple && amount > 0 && (
        <button className="tile-less" aria-label={`Restar a ${habit.name}`} onClick={() => void logAmount(habit, day, Math.max(0, amount - step))}>
          <IconMinus size={18} />
        </button>
      )}
      <button
        className={`tile-add ${marked ? 'on' : ''}`}
        aria-label={marked ? `Desmarcar ${habit.name}` : simple ? `Marcar ${habit.name}` : `Sumar ${step} a ${habit.name}`}
        aria-pressed={simple ? marked : undefined}
        onClick={() => void logAmount(habit, day, simple ? (marked ? 0 : 1) : amount + step)}
      >
        <Ring value={goal ? (value / goal) * 100 : 0} size={46} width={3}>
          {marked ? <IconCheck size={20} /> : <IconPlus size={20} />}
        </Ring>
      </button>
    </div>
  );
}
