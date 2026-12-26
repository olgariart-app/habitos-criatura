// Retrato de una mascota para el selector: la silueta de su especie con su color.
import type { Look, SpeciesId } from '../../core/game/catalog/species';

type Props = { species: SpeciesId; look: Pick<Look, 'color' | 'mark' | 'markColor'>; size?: number };

/** Gato, perro y conejo, con la misma cara que en la habitación. */
function Sculpted({ species, look, size }: Required<Props>) {
  const c = look.color;
  const m = look.markColor;
  const spots = look.mark === 'manchas';
  const tips = look.mark === 'puntas';
  const eyeY = species === 'conejo' ? 24 : 21.5;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      {species === 'gato' && (
        <>
          <path d="M6.500 19 7.500 4.500Q8 3 9.500 4L18 11z" fill={tips ? m : c} />
          <path d="M33.500 19 32.500 4.500Q32 3 30.500 4L22 11z" fill={tips || spots ? m : c} />
          <path d="M9 13 9.500 7.500 14 11.500zM31 13 30.500 7.500 26 11.500z" fill="#f0b9ae" />
        </>
      )}
      {species === 'conejo' && (
        <>
          <ellipse cx="13.500" cy="10" rx="4" ry="9.500" transform="rotate(-10 13.500 10)" fill={spots || tips ? m : c} />
          <ellipse cx="26.500" cy="10" rx="4" ry="9.500" transform="rotate(10 26.500 10)" fill={spots || tips ? m : c} />
          <ellipse cx="13.700" cy="10.500" rx="2" ry="6.800" transform="rotate(-10 13.700 10.500)" fill="#f0b9ae" />
          <ellipse cx="26.300" cy="10.500" rx="2" ry="6.800" transform="rotate(10 26.300 10.500)" fill="#f0b9ae" />
        </>
      )}
      <ellipse cx="20" cy={species === 'conejo' ? 26 : 22.5} rx={species === 'conejo' ? 13 : 15} ry={species === 'conejo' ? 11.5 : 13} fill={c} />
      {look.mark === 'rayas' && <path d="M20 10.500v4.500M15.500 11.500l1 3.500M24.500 11.500l-1 3.500" stroke={m} strokeWidth="1.700" strokeLinecap="round" transform={species === 'conejo' ? 'translate(0 5)' : undefined} />}
      {spots && <circle cx="27" cy={eyeY - 1} r="5.500" fill={m} />}
      {look.mark === 'antifaz' && <rect x="8" y={eyeY - 4.5} width="24" height="9" rx="4.500" fill={m} />}
      <ellipse cx="20" cy={eyeY + 8} rx="9.500" ry="5.300" fill="#fffaf2" opacity=".92" />
      {species === 'perro' && (
        <>
          <path d="M20 9.700c1.300 3 1.300 8 2.500 13h-5c1.200-5 1.200-10 2.500-13z" fill="#fffaf2" opacity=".92" />
          <path d="M12 8.500C4.500 8 2 14 2.500 27c.2 2.500 4 2.500 5.500-1 1.500-4 1-11 4-17.500zM28 8.500c7.500-.5 10 5.500 9.500 18.500-.2 2.500-4 2.500-5.500-1-1.500-4-1-11-4-17.500z" fill={spots || tips ? m : c} stroke="#00000022" strokeWidth=".700" />
        </>
      )}
      {[13, 27].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={eyeY} rx="2.900" ry="3.200" fill="#2b1713" />
          <circle cx={x - 0.8} cy={eyeY - 1.1} r=".950" fill="#fffaf2" />
        </g>
      ))}
      <ellipse cx="20" cy={eyeY + 4.3} rx={species === 'perro' ? 2.6 : 1.5} ry={species === 'perro' ? 1.8 : 1.1} fill={species === 'perro' ? '#35232a' : '#c9777a'} />
      <path d={`M20 ${eyeY + 5.500}v1.500m-2.800-.3q1.400 1.900 2.800.3 1.400 1.600 2.800-.3`} fill="none" stroke="#4a2f33" strokeWidth=".900" strokeLinecap="round" />
    </svg>
  );
}

export function PetFace({ species, look, size = 34 }: Props) {
  if (species === 'gato' || species === 'perro' || species === 'conejo') return <Sculpted species={species} look={look} size={size} />;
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
