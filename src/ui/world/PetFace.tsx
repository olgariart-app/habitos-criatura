// Retrato de una mascota para el selector: la silueta de su especie con su color.
import type { Look, SpeciesId } from '../../core/game/catalog/species';

export function PetFace({ species, look, size = 34 }: { species: SpeciesId; look: Pick<Look, 'color' | 'mark' | 'markColor'>; size?: number }) {
  const c = look.color;
  const m = look.mark === 'liso' ? null : look.markColor;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      {species === 'boro' && (
        <g fill={c}>
          <circle cx="9.5" cy="11" r="5.5" />
          <circle cx="30.5" cy="11" r="5.5" />
          <ellipse cx="20" cy="22" rx="15.5" ry="13" />
        </g>
      )}
      {species === 'zuri' && (
        <g fill={c}>
          <ellipse cx="11" cy="11" rx="4.600" ry="10" transform="rotate(-20 11 11)" />
          <ellipse cx="29" cy="11" rx="4.600" ry="10" transform="rotate(20 29 11)" />
          <ellipse cx="20" cy="25" rx="12.500" ry="11" />
        </g>
      )}
      {species === 'tiko' && (
        <g>
          <path d="M20 2l3.500 9h-7zM12.500 6l5 7-6.500 2zM27.500 6l-5 7 6.500 2z" fill="#f0b860" />
          <ellipse cx="20" cy="22" rx="13.500" ry="13" fill={c} />
        </g>
      )}
      {m && <ellipse cx="27" cy="15.500" rx="5" ry="4" fill={m} />}
      <ellipse cx="20" cy="28" rx="6.500" ry="4.500" fill="#fffaf2" opacity=".8" />
      <circle cx="13.500" cy="22" r="2.200" fill="#262a44" />
      <circle cx="26.500" cy="22" r="2.200" fill="#262a44" />
      <ellipse cx="20" cy="26" rx="2" ry="1.300" fill="#262a44" />
    </svg>
  );
}
