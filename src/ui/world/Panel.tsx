// Panel inferior de «Mi mundo». No tapa la escena: ocupa menos de la mitad de la pantalla.
import type { ReactNode } from 'react';
import { IconClose } from '../components/Icons';

export function Panel({ title, onClose, aside, tabs, children, footer }: { title: string; onClose: () => void; aside?: ReactNode; tabs?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <section className="w-panel" role="dialog" aria-label={title}>
      <header className="w-panel-head">
        <h2>{title}</h2>
        {aside}
        <button type="button" className="icon-btn" aria-label="Cerrar" onClick={onClose}>
          <IconClose size={18} />
        </button>
      </header>
      {tabs}
      <div className="w-panel-body">{children}</div>
      {footer}
    </section>
  );
}

export function Tabs<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; name: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="chips w-tabs" role="tablist" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" role="tab" aria-selected={o.id === value} className={`chip ${o.id === value ? 'on' : ''}`} onClick={() => onChange(o.id)}>
          {o.name}
        </button>
      ))}
    </div>
  );
}

/** Miniatura de un producto (public/items, generadas con tools/thumbnails.mjs). */
export function Thumb({ id, size = 64 }: { id: string; size?: number }) {
  return <img className="w-thumb" src={`${import.meta.env.BASE_URL}items/${id}.webp`} width={size} height={size} alt="" loading="lazy" draggable={false} />;
}
