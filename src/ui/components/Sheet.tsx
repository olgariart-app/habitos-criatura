// Hoja que sube desde abajo, para paneles que no son una pregunta.
// Se cierra con la ✕, tocando fuera o con Escape; cerrar no cambia ningún dato.
import { useEffect, type ReactNode } from 'react';
import { IconClose } from './Icons';

export function Sheet({ title, onClose, children, aside }: { title: string; onClose: () => void; children: ReactNode; aside?: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="dialog-backdrop sheet-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <section className="dialog sheet" role="dialog" aria-modal="true" aria-label={title}>
        <header className="sheet-head">
          <h2>{title}</h2>
          {aside}
          <button type="button" className="icon-btn" aria-label="Cerrar" onClick={onClose}>
            <IconClose size={18} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
