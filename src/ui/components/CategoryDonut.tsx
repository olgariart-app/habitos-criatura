// Reparto de lo completado entre categorías. Datos reales: se recalcula con cada cambio.
import { categoryColor } from '../../core/habits/categories';
import type { categoryShare } from '../../core/habits/stats';
import type { Category } from '../../core/types';

const R = 46;
const LENGTH = 2 * Math.PI * R;
/** A partir de aquí las más pequeñas se juntan en «Otras». */
const MAX = 7;

export function CategoryDonut({ share, categories }: { share: ReturnType<typeof categoryShare>; categories: Category[] }) {
  if (share.total === 0) return <p className="muted small donut-empty">Aún no hay nada completado en este periodo. Cuando lo haya, aquí verás a qué categorías dedicas más.</p>;
  const byId = new Map(categories.map((c) => [c.id, c]));
  const all = share.parts.map((p) => {
    const c = p.categoryId ? byId.get(p.categoryId) : undefined;
    return { key: p.categoryId ?? 'ninguna', name: c?.name ?? 'Sin categoría', color: c ? categoryColor(c.color) : 'var(--neutral)', count: p.count, percent: p.percent };
  });
  const rows = all.length <= MAX ? all : all.slice(0, MAX - 1);
  if (rows.length < all.length) {
    const rest = all.slice(MAX - 1);
    rows.push({ key: 'otras', name: 'Otras', color: 'var(--neutral)', count: rest.reduce((s, r) => s + r.count, 0), percent: rest.reduce((s, r) => s + r.percent, 0) });
  }
  const gap = rows.length > 1 ? 2.5 : 0;
  let start = 0;
  return (
    <div className="donut">
      <svg viewBox="0 0 120 120" role="img" aria-label={rows.map((r) => `${r.name}: ${Math.round(r.percent)} %`).join(', ')}>
        <g transform="rotate(-90 60 60)" fill="none" strokeWidth="11">
          {rows.map((r) => {
            const size = (r.percent / 100) * LENGTH;
            const from = start;
            start += size;
            return (
              <circle key={r.key} cx="60" cy="60" r={R} style={{ stroke: r.color }} className="donut-part" strokeDasharray={`${Math.max(1, size - gap)} ${LENGTH}`} strokeDashoffset={-from}>
                <title>{`${r.name}: ${r.count}`}</title>
              </circle>
            );
          })}
        </g>
        <text x="60" y="63" textAnchor="middle" className="donut-total">
          {share.total}
        </text>
        <text x="60" y="76" textAnchor="middle" className="donut-unit">
          {share.total === 1 ? 'vez' : 'veces'}
        </text>
      </svg>
      <ul>
        {rows.map((r) => (
          <li key={r.key}>
            <i className="dot" style={{ background: r.color }} />
            <span>{r.name}</span>
            <small>{r.count}</small>
            <strong>{r.percent < 1 ? '<1' : Math.round(r.percent)} %</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}
