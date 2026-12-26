// Categorías: tarjeta de color, editor (nombre, icono y color) y reparto de hábitos al borrar.
import { useState, type CSSProperties } from 'react';
import { CATEGORY_ICONS, CATEGORY_PALETTE, categoryColor, categoryIcon, isRetired, type CategoryIconId } from '../../core/habits/categories';
import type { Category, Habit } from '../../core/types';
import { createCategory, dissolveCategory, updateCategory } from '../../data/habitsRepo';
import { Dialog } from './Dialog';
import { CategoryIcon, IconPlus } from './Icons';

export const tint = (color: string | undefined) => ({ '--c': color ? categoryColor(color) : 'var(--muted)' }) as CSSProperties;

const ICON_NAMES: Record<CategoryIconId, string> = {
  corazon: 'Corazón', pesas: 'Pesas', libro: 'Libro', maletin: 'Maletín', chispa: 'Chispa', casa: 'Casa', hoja: 'Hoja', luna: 'Luna', gota: 'Gota',
  cubiertos: 'Cubiertos', nota: 'Nota musical', lapiz: 'Lápiz', dinero: 'Dinero', personas: 'Personas', dialogo: 'Diálogo', sol: 'Sol', pasos: 'Pasos',
  avion: 'Avión', huella: 'Huella', reloj: 'Reloj', diana: 'Diana',
};
const COLOR_NAMES = ['Verde', 'Coral', 'Azul', 'Tierra', 'Lavanda', 'Ocre', 'Turquesa', 'Rosa', 'Oliva', 'Piedra'];

export function CategoryCard({ category, detail, selected, onClick }: { category: Category | null; detail?: string; selected?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className={`cat-card ${selected ? 'on' : ''}`}
      style={tint(category?.color)}
      onClick={onClick}
      {...(selected !== undefined && { role: 'radio', 'aria-checked': selected })}
    >
      <CategoryIcon id={categoryIcon(category ?? undefined)} size={22} />
      <span>
        <strong>{category?.name ?? 'Sin categoría'}</strong>
        {detail && <small>{detail}</small>}
      </span>
    </button>
  );
}

export function NewCategoryCard({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="cat-card new" onClick={onClick}>
      <IconPlus size={20} />
      <span>
        <strong>Nueva</strong>
      </span>
    </button>
  );
}

/** Crear (sin `category`) o editar una categoría. `onSaved` recibe su id. */
export function CategoryEditor({ category, onSaved, onClose, onDelete }: { category?: Category; onSaved?: (id: string) => void; onClose: () => void; onDelete?: () => void }) {
  const [name, setName] = useState(category?.name ?? '');
  const [color, setColor] = useState(category ? categoryColor(category.color) : CATEGORY_PALETTE[0]);
  const [icon, setIcon] = useState<CategoryIconId>(category ? categoryIcon(category) : 'chispa');
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    try {
      const input = { name, color, icon };
      const id = category ? (await updateCategory(category.id, input), category.id) : await createCategory(input);
      onSaved?.(id);
      onClose();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <Dialog
      title={category ? 'Editar categoría' : 'Nueva categoría'}
      actions={[
        { label: 'Cancelar', onClick: onClose },
        { label: category ? 'Guardar' : 'Crear', kind: 'primary', onClick: () => void save() },
      ]}
    >
      <div className="cat-edit" style={tint(color)}>
        <div className="cat-edit-head">
          <span className="glyph">
            <CategoryIcon id={icon} size={24} />
          </span>
          <label className="field">
            <input value={name} maxLength={24} placeholder="Nombre" aria-label="Nombre de la categoría" onChange={(e) => setName(e.target.value)} />
          </label>
        </div>
        {error && <p className="form-error">{error}</p>}
        <h3 className="sub">Icono</h3>
        <div className="cat-icons" role="radiogroup" aria-label="Icono">
          {CATEGORY_ICONS.map((i) => (
            <button key={i} type="button" role="radio" aria-checked={i === icon} aria-label={ICON_NAMES[i]} className={i === icon ? 'on' : ''} onClick={() => setIcon(i)}>
              <CategoryIcon id={i} size={22} />
            </button>
          ))}
        </div>
        <h3 className="sub">Color</h3>
        <div className="swatches" role="radiogroup" aria-label="Color">
          {CATEGORY_PALETTE.map((c, i) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={c === color}
              aria-label={COLOR_NAMES[i]}
              className={`swatch ${c === color ? 'on' : ''}`}
              style={{ background: c }}
              onClick={() => setColor(c)}
            />
          ))}
        </div>
        {onDelete && (
          <button type="button" className="btn link cat-delete" onClick={onDelete}>
            Borrar esta categoría
          </button>
        )}
      </div>
    </Dialog>
  );
}

const NONE = 'ninguna';

/**
 * Quitar una categoría decidiendo antes a dónde va cada uno de sus hábitos. No se puede
 * confirmar hasta haberlo elegido para todos; los hábitos y su historial no se tocan.
 */
export function DissolveCategory({ category, habits, categories, onClose }: { category: Category; habits: Habit[]; categories: Category[]; onClose: () => void }) {
  const own = habits.filter((h) => h.categoryId === category.id);
  const [moves, setMoves] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const others = categories.filter((c) => c.id !== category.id && !isRetired(c));
  const options = (
    <>
      <option value="" disabled>
        Elige…
      </option>
      {others.map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
      <option value={NONE}>Sin categoría</option>
    </>
  );
  const values = own.map((h) => moves[h.id] ?? '');
  const same = values.every((v) => v === values[0]) ? values[0] : '';
  const confirm = async () => {
    try {
      await dissolveCategory(category.id, Object.fromEntries(own.map((h) => [h.id, moves[h.id] === NONE ? null : moves[h.id]])));
      onClose();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  return (
    <Dialog
      title={`Borrar «${category.name}»`}
      actions={[
        { label: 'Cancelar', onClick: onClose },
        { label: own.length ? 'Pasar y borrar' : 'Borrar', kind: 'danger', disabled: values.includes(''), onClick: () => void confirm() },
      ]}
    >
      {own.length === 0 ? (
        <p>No tiene hábitos: se borrará solo la categoría.</p>
      ) : (
        <>
          <p>
            Tiene {own.length} {own.length === 1 ? 'hábito' : 'hábitos'}. No se borran ni pierden su historial: elige a qué categoría {own.length === 1 ? 'pasa' : 'pasan'}.
          </p>
          {own.length > 1 && (
            <label className="field inline">
              <span>Todos a</span>
              <select value={same} aria-label="Pasar todos a" onChange={(e) => setMoves(Object.fromEntries(own.map((h) => [h.id, e.target.value])))}>
                {options}
              </select>
            </label>
          )}
          {own.map((h) => (
            <label key={h.id} className="field inline">
              <span className="cat-move">
                {h.name}
                {h.archivedAt && ' (archivado)'}
              </span>
              <select value={moves[h.id] ?? ''} aria-label={`Pasar ${h.name} a`} onChange={(e) => setMoves({ ...moves, [h.id]: e.target.value })}>
                {options}
              </select>
            </label>
          ))}
        </>
      )}
      {error && <p className="form-error">{error}</p>}
    </Dialog>
  );
}
