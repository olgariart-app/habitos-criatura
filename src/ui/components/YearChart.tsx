// Cumplimiento de los doce meses de un año, con el año anterior como referencia.
import { useState } from 'react';
import type { PeriodSummary } from '../../core/habits/stats';

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const W = 336;
const H = 168;
const LEFT = 26;
const TOP = 10;
const BOTTOM = 22;
const step = (W - LEFT) / 12;
const x = (i: number) => LEFT + step * (i + 0.5);
const y = (rate: number) => TOP + (H - TOP - BOTTOM) * (1 - rate / 100);

/** Une los meses con datos; donde falta un mes la línea se interrumpe. */
function path(months: PeriodSummary[]): string {
  let pen = false;
  return months
    .map((m, i) => {
      if (m.total.rate === null) {
        pen = false;
        return '';
      }
      const cmd = `${pen ? 'L' : 'M'}${x(i)} ${y(m.total.rate)}`;
      pen = true;
      return cmd;
    })
    .join('');
}

export function YearChart({ year, months, previous }: { year: number; months: PeriodSummary[]; previous: PeriodSummary[] }) {
  const last = months.reduce((k, m, i) => (m.total.rate !== null ? i : k), 0);
  const [picked, setPicked] = useState<number | null>(null);
  const sel = picked ?? last;
  const m = months[sel];
  const before = previous.some((p) => p.total.rate !== null);
  const prior = previous[sel].total.rate;
  return (
    <div className="year">
      {before && (
        <div className="year-legend">
          <span>
            <i /> {year}
          </span>
          <span>
            <i className="prev" /> {year - 1}
          </span>
        </div>
      )}
      <div className="year-plot">
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          {[0, 50, 100].map((v) => (
            <g key={v}>
              <line x1={LEFT} x2={W} y1={y(v)} y2={y(v)} className="grid" />
              <text x={LEFT - 6} y={y(v) + 3.5} textAnchor="end">
                {v}
              </text>
            </g>
          ))}
          <line x1={x(sel)} x2={x(sel)} y1={TOP} y2={H - BOTTOM} className="cursor" />
          {before && <path d={path(previous)} className="prev" />}
          <path d={path(months)} className="line" />
          {months.map(
            (p, i) => p.total.rate !== null && <circle key={i} cx={x(i)} cy={y(p.total.rate)} r={i === sel ? 5 : 3.2} className={p.open ? 'open' : 'point'} />,
          )}
          {MONTHS.map((n, i) => (
            <text key={n} x={x(i)} y={H - 5} textAnchor="middle" className={i === sel ? 'on' : ''}>
              {n[0].toUpperCase()}
            </text>
          ))}
        </svg>
        <div className="year-hits" style={{ left: `${(LEFT / W) * 100}%` }}>
          {months.map((p, i) => (
            <button
              key={i}
              aria-pressed={i === sel}
              aria-label={`${MONTHS[i]}: ${p.total.rate === null ? 'sin datos' : `${p.total.rate} %`}`}
              onClick={() => setPicked(i)}
              onPointerEnter={(e) => e.pointerType === 'mouse' && setPicked(i)}
            />
          ))}
        </div>
      </div>
      <p className="year-detail">
        <strong>{MONTHS[sel].replace(/^./, (c) => c.toUpperCase())}</strong>
        <span>
          {m.total.rate === null
            ? 'Sin objetivos que evaluar'
            : `${m.total.rate} % · ${m.total.completed} de ${m.total.evaluated} objetivos${m.open ? ' · en curso' : ''}${prior === null ? '' : ` · ${prior} % en ${year - 1}`}`}
        </span>
      </p>
    </div>
  );
}
