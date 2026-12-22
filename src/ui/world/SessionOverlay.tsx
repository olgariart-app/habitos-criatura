// Actividad compartida en marcha: el tiempo que queda y, en la respiración, el ritmo a seguir.
import { useEffect, useRef, useState } from 'react';
import { breathAt, clockText, remainingMs, sessionInfo, type Session } from '../../core/game/sessions';
import { endSession } from '../../data/game/worldRepo';
import { keepAwake } from '../../platform/wakeLock';

export function SessionOverlay({ session, petName, onDone }: { session: Session; petName: string; onDone: (completed: boolean) => void }) {
  const [now, setNow] = useState(() => new Date());
  const circle = useRef<HTMLSpanElement>(null);
  const finished = useRef(false);
  const left = remainingMs(session, now);
  const breathing = session.kind === 'respiracion';
  const elapsed = (now.getTime() - Date.parse(session.startedAt)) / 1000;

  useEffect(() => keepAwake(), []);
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 250);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (!breathing) return;
    let frame = 0;
    const draw = () => {
      const { air } = breathAt((Date.now() - Date.parse(session.startedAt)) / 1000);
      if (circle.current) circle.current.style.transform = `scale(${0.62 + air * 0.38})`;
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [breathing, session.startedAt]);
  useEffect(() => {
    if (left > 0 || finished.current) return;
    finished.current = true;
    void endSession(true).then(() => onDone(true));
  }, [left, onDone]);

  return (
    <div className={`w-live ${session.kind}`}>
      {breathing ? (
        <div className="w-breath">
          <span ref={circle} />
          <strong aria-live="polite">{breathAt(elapsed).text}</strong>
        </div>
      ) : null}
      <div className="w-live-bar">
        <span>
          <small>
            {sessionInfo(session.kind).name} con {petName}
          </small>
          <strong role="timer">{clockText(left)}</strong>
        </span>
        <button
          type="button"
          className="btn secondary small-btn"
          onClick={() => {
            finished.current = true;
            void endSession(false).then(() => onDone(false));
          }}
        >
          Terminar
        </button>
      </div>
    </div>
  );
}
