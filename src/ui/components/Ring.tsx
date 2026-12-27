// Anillo de progreso, con contenido opcional en el centro.
import type { ReactNode } from 'react';

export function Ring({ value, size, width, children, className = '' }: { /** 0 a 100. */ value: number; size: number; width: number; children?: ReactNode; className?: string }) {
  const r = (size - width) / 2;
  const length = 2 * Math.PI * r;
  const shown = Math.max(0, Math.min(100, value));
  return (
    <span className={`ring ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" fill="none" strokeWidth={width}>
        <circle className="ring-track" cx={size / 2} cy={size / 2} r={r} />
        {shown > 0 && <circle className="ring-value" cx={size / 2} cy={size / 2} r={r} strokeLinecap="round" strokeDasharray={`${(shown / 100) * length} ${length}`} />}
      </svg>
      <span className="ring-in">{children}</span>
    </span>
  );
}
