// Retrato de una mascota para el selector: la silueta de su especie con su color.
import type { Look, SpeciesId } from '../../core/game/catalog/species';

type Props = { species: SpeciesId; look: Pick<Look, 'color' | 'mark' | 'markColor'>; size?: number };

/** Con la misma cara que en la habitación. */
export function PetFace({ species, look, size = 34 }: Props) {
  const c = look.color;
  const m = look.markColor;
  const spots = look.mark === 'manchas';
  const tips = look.mark === 'puntas';
  const dark = species === 'perro' || species === 'boro' || species === 'zuri';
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
      {species === 'boro' &&
        [8.5, 31.5].map((x) => (
          <g key={x}>
            <circle cx={x} cy="10.500" r="5.300" fill={spots || tips ? m : c} />
            <circle cx={x} cy="11" r="2.900" fill="#f0b9ae" />
          </g>
        ))}
      {species === 'zuri' && (
        <>
          <path d="M5.500 19C3.500 13 3.500 6 5.500 2.500 6 1.500 7 1.500 8 2.300 12 5 16 8.500 18 12z" fill={tips ? m : c} />
          <path d="M34.500 19c2-6 2-13 0-16.500C34 1.500 33 1.500 32 2.300 28 5 24 8.500 22 12z" fill={spots || tips ? m : c} />
          <path d="M7.500 15.500C6.500 11.500 6.500 8 7.500 5.500 10.500 7.500 13 10 14.500 12zM32.500 15.500c1-4 1-7.500 0-10C29.500 7.500 27 10 25.500 12z" fill="#f0b9ae" />
        </>
      )}
      {species === 'tiko' && (
        <>
          <path d="M11 13C8.500 9 8.500 5 10.500 1.500 13.500 4 15.500 7.500 16.500 11.500zM29 13c2.500-4 2.500-8 .5-11.500C26.500 4 24.500 7.500 23.500 11.500zM17.500 11 20 5l2.500 6z" fill="#ecb263" />
          <path d="M8 24C3 23 .800 19 .800 14 5 14 8.500 16 10.500 19zM32 24c5-1 7.200-5 7.200-10-4.200 0-7.700 2-9.700 5z" fill={spots || tips ? m : c} />
          <path d="M7.500 21.500C4.800 20.500 3.200 18.500 2.800 16 5.500 16.500 7.700 18 9 20zM32.500 21.500c2.700-1 4.300-3 4.700-5.500-2.700.5-4.900 2-6.200 4z" fill="#ecb263" />
        </>
      )}
      <ellipse cx="20" cy={species === 'conejo' ? 26 : 22.5} rx={species === 'conejo' ? 13 : 15} ry={species === 'conejo' ? 11.5 : 13} fill={c} />
      {look.mark === 'rayas' && <path d="M20 10.500v4.500M15.500 11.500l1 3.500M24.500 11.500l-1 3.500" stroke={m} strokeWidth="1.700" strokeLinecap="round" transform={species === 'conejo' ? 'translate(0 5)' : undefined} />}
      {spots && <circle cx="27" cy={eyeY - 1} r="5.500" fill={m} />}
      {look.mark === 'antifaz' && <rect x="8" y={eyeY - 4.5} width="24" height="9" rx="4.500" fill={m} />}
      {species === 'zuri' ? (
        <path d="M5.800 26.500C10 26 15 25 20 23.500 25 25 30 26 34.200 26.500 31.500 32.500 26 35.500 20 35.500S8.500 32.500 5.800 26.500z" fill="#fffaf2" opacity=".92" />
      ) : (
        <ellipse cx="20" cy={eyeY + 8} rx={species === 'boro' ? 7 : 9.5} ry="5.300" fill="#fffaf2" opacity=".92" />
      )}
      {species === 'perro' && (
        <>
          <path d="M20 9.700c1.300 3 1.300 8 2.500 13h-5c1.200-5 1.200-10 2.500-13z" fill="#fffaf2" opacity=".92" />
          <path d="M12 8.500C4.500 8 2 14 2.500 27c.2 2.500 4 2.500 5.500-1 1.500-4 1-11 4-17.500zM28 8.500c7.500-.5 10 5.500 9.500 18.500-.2 2.500-4 2.500-5.500-1-1.500-4-1-11-4-17.500z" fill={spots || tips ? m : c} stroke="#00000022" strokeWidth=".700" />
        </>
      )}
      {[9, 31].map((x) => (
        <circle key={x} cx={x} cy={eyeY + 4.8} r="2.300" fill="#f0a994" opacity=".7" />
      ))}
      {[13, 27].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={eyeY} rx="2.200" ry="2.900" fill="#2b1713" />
          <circle cx={x - 0.6} cy={eyeY - 1.1} r=".750" fill="#fffaf2" />
        </g>
      ))}
      {species === 'tiko' ? (
        <path d="M17.500 25.500v.1M22.500 25.500v.1" stroke="#3a2a30" strokeWidth="1.400" strokeLinecap="round" />
      ) : (
        <ellipse cx="20" cy={eyeY + 4.3} rx={dark ? 2.3 : 1.5} ry={dark ? 1.6 : 1.1} fill={dark ? '#35232a' : '#c9777a'} />
      )}
      <path d={`M20 ${eyeY + 5.500}${species === 'tiko' ? 'm0 1.500' : 'v1.500'}m-2.800-.3q1.400 1.900 2.800.3 1.400 1.600 2.800-.3`} fill="none" stroke="#4a2f33" strokeWidth=".900" strokeLinecap="round" />
    </svg>
  );
}
