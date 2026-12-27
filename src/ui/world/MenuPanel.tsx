// El menú de Mi mundo: la única puerta a todas las opciones. Cerrado, solo se ve la habitación.
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { Pet } from '../../core/game/pets';
import { IconBall, IconCare, IconDecorate, IconEdit, IconPaw, IconSettings, IconShop, IconStore, IconTimer, IconWalk } from '../components/Icons';
import { WalletPill } from '../components/WalletPill';
import { Wellbeing } from './CarePanel';
import { Panel } from './Panel';
import { PetFace } from './PetImage';

export type Section = 'cuidar' | 'jugar' | 'tienda' | 'inventario' | 'decorar' | 'actividades' | 'paseos' | 'ajustes';
const icon = (I: typeof IconBall): ReactNode => <I size={26} />;
/** Primero lo que se hace con las mascotas; después, la habitación; al final, lo demás. */
const OPTIONS: { id: Section | 'animales'; name: string; icon: ReactNode }[] = [
  { id: 'cuidar', name: 'Alimentar', icon: icon(IconCare) },
  { id: 'jugar', name: 'Jugar', icon: icon(IconBall) },
  { id: 'animales', name: 'Mascotas', icon: icon(IconPaw) },
  { id: 'tienda', name: 'Tienda', icon: icon(IconShop) },
  { id: 'inventario', name: 'Inventario', icon: icon(IconStore) },
  { id: 'decorar', name: 'Decoración', icon: icon(IconDecorate) },
  { id: 'paseos', name: 'Paseos', icon: icon(IconWalk) },
  { id: 'actividades', name: 'Actividades', icon: icon(IconTimer) },
  { id: 'ajustes', name: 'Ajustes', icon: icon(IconSettings) },
];

type Props = { pets: Pet[]; selected: Pet; now: Date; onSelect: (id: string) => void; onOpen: (s: Section) => void; onCustomize: () => void; onClose: () => void };

export function MenuPanel({ pets, selected, now, onSelect, onOpen, onCustomize, onClose }: Props) {
  return (
    <Panel
      title={selected.name}
      onClose={onClose}
      aside={
        <>
          <WalletPill />
          <button type="button" className="icon-btn" aria-label={`Nombre y accesorios de ${selected.name}`} onClick={onCustomize}>
            <IconEdit size={18} />
          </button>
        </>
      }
    >
      <div className="w-who">
        {pets.length > 1 &&
          pets.map((p) => (
            <button key={p.id} type="button" aria-pressed={p.id === selected.id} aria-label={p.name} className={p.id === selected.id ? 'on' : ''} onClick={() => onSelect(p.id)}>
              <PetFace variety={p.variety} size={46} />
            </button>
          ))}
        <Wellbeing pet={selected} now={now} compact />
      </div>
      <nav className="w-options" aria-label="Opciones">
        {OPTIONS.map((o) =>
          o.id === 'animales' ? (
            <Link key={o.id} to="/animales">
              {o.icon}
              {o.name}
            </Link>
          ) : (
            <button key={o.id} type="button" onClick={() => onOpen(o.id as Section)}>
              {o.icon}
              {o.name}
            </button>
          ),
        )}
      </nav>
    </Panel>
  );
}
