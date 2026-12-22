export function Swatches({ colors, value, onChange, label }: { colors: string[]; value: string; onChange: (c: string) => void; label: string }) {
  return (
    <div className="w-swatches" role="radiogroup" aria-label={label}>
      {colors.map((c, i) => (
        <button key={c} type="button" role="radio" aria-checked={c === value} aria-label={`${label} ${i + 1}`} className={c === value ? 'on' : ''} style={{ background: c }} onClick={() => onChange(c)} />
      ))}
    </div>
  );
}
