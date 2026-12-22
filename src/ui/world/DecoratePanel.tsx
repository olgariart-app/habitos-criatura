// Decorar: colocar, mover, girar y guardar objetos, y cambiar paredes, suelo, ventana, luz y vistas.
// Se trabaja sobre un borrador; solo se guarda con «Listo», y solo si todo está en un sitio válido.
import { useState } from 'react';
import { ITEMS, placeableOf, type PlaceItem, type SurfaceItem, type SurfaceKind } from '../../core/game/catalog/items';
import { clampToRoom, findFreeSpot, PLACEMENT_TEXT, placementError, unplaced, type Placed, type Room } from '../../core/game/room';
import { quantity, type Owned } from '../../core/game/shop';
import type { Vec2 } from '../../core/game/types';
import { IconRotate, IconStore } from '../components/Icons';
import { Panel, Tabs, Thumb } from './Panel';

export type Draft = { room: Room; uid: string | null };

const SURFACES: { id: SurfaceKind; name: string }[] = [
  { id: 'pared', name: 'Paredes' },
  { id: 'suelo', name: 'Suelos' },
  { id: 'ventana', name: 'Ventanas' },
  { id: 'luz', name: 'Luz' },
  { id: 'exterior', name: 'Exterior' },
];
type Tab = 'objetos' | SurfaceKind;

/** Primer objeto mal colocado y por qué. */
export function draftError(room: Room): { uid: string; text: string } | null {
  for (const p of room.items) {
    const e = placementError(room.items, p);
    if (e) return { uid: p.uid, text: PLACEMENT_TEXT[e] };
  }
  return null;
}
const change = (d: Draft, uid: string, fn: (p: Placed, item: PlaceItem) => Placed): Draft => ({
  ...d,
  room: { ...d.room, items: d.room.items.map((p) => (p.uid === uid ? fn(p, placeableOf(p.itemId)!) : p)) },
});
export function moveItem(d: Draft, uid: string, at: Vec2): Draft {
  const now = d.room.items.find((p) => p.uid === uid);
  const item = now && placeableOf(now.itemId);
  if (!now || !item) return d;
  const to = clampToRoom(item, at.x, at.z, now.rot);
  return to.x === now.x && to.z === now.z ? d : change(d, uid, (p) => ({ ...p, ...to }));
}

type Props = { draft: Draft; owned: Owned; onChange: (d: Draft) => void; onSave: () => void; onCancel: () => void; onShop: () => void; onError: (m: string) => void };

export function DecoratePanel({ draft, owned, onChange, onSave, onCancel, onShop, onError }: Props) {
  const [tab, setTab] = useState<Tab>('objetos');
  const { room } = draft;
  const selected = room.items.find((p) => p.uid === draft.uid);
  const error = draftError(room);
  // Primero lo que queda por colocar.
  const mine = ITEMS.filter((i): i is PlaceItem => i.kind === 'mueble' && quantity(owned, i.id) > 0).sort((a, b) => Number(!unplaced(owned, room.items, a.id)) - Number(!unplaced(owned, room.items, b.id)));
  const surfaces = ITEMS.filter((i): i is SurfaceItem => i.kind === 'superficie' && i.surface === tab && quantity(owned, i.id) > 0);
  return (
    <Panel
      title="Decorar"
      onClose={onCancel}
      aside={
        <button type="button" className="btn primary small-btn" disabled={!!error} onClick={onSave}>
          Listo
        </button>
      }
      tabs={<Tabs<Tab> label="Qué cambiar" value={tab} onChange={setTab} options={[{ id: 'objetos', name: 'Objetos' }, ...SURFACES]} />}
    >
      {selected ? (
        <div className={`w-selected ${error?.uid === selected.uid ? 'bad' : ''}`}>
          <span>
            <strong>{placeableOf(selected.itemId)?.name}</strong>
            <small>{error ? error.text : 'Arrástralo para moverlo'}</small>
          </span>
          <button
            type="button"
            className="btn secondary small-btn"
            onClick={() =>
              onChange(
                change(draft, selected.uid, (p, item) => {
                  const rot = ((p.rot + 1) % 4) as Placed['rot'];
                  return { ...p, rot, ...clampToRoom(item, p.x, p.z, rot) };
                }),
              )
            }
          >
            <IconRotate size={18} /> Girar
          </button>
          <button type="button" className="btn secondary small-btn" onClick={() => onChange({ uid: null, room: { ...room, items: room.items.filter((p) => p.uid !== selected.uid) } })}>
            <IconStore size={18} /> Retirar
          </button>
        </div>
      ) : (
        <p className={`small w-hint ${error ? 'warn' : 'muted'}`}>{error ? error.text : tab === 'objetos' ? 'Toca un objeto de la habitación para moverlo, o coloca uno de tu inventario.' : 'Elige entre lo que tienes.'}</p>
      )}
      <div className="w-grid">
        {tab === 'objetos'
          ? mine.map((i) => {
              const left = unplaced(owned, room.items, i.id);
              return (
                <button
                  key={i.id}
                  type="button"
                  className="w-item"
                  disabled={!left}
                  onClick={() => {
                    const p = findFreeSpot(room.items, i.id, crypto.randomUUID());
                    if (!p) return onError('No queda sitio libre para este objeto.');
                    onChange({ uid: p.uid, room: { ...room, items: [...room.items, p] } });
                  }}
                >
                  {left > 1 && <span className="w-count">{left}</span>}
                  <Thumb id={i.id} />
                  <strong>{i.name}</strong>
                  <small>{left ? 'Colocar' : 'Colocado'}</small>
                </button>
              );
            })
          : surfaces.map((i) => (
              <button key={i.id} type="button" className={`w-item ${room.style[i.surface] === i.id ? 'on' : ''}`} aria-pressed={room.style[i.surface] === i.id} onClick={() => onChange({ ...draft, room: { ...room, style: { ...room.style, [i.surface]: i.id } } })}>
                <Thumb id={i.id} />
                <strong>{i.name}</strong>
              </button>
            ))}
      </div>
      <button type="button" className="btn link" onClick={onShop}>
        Ver más en la tienda
      </button>
    </Panel>
  );
}
