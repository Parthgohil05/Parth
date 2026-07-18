/**
 * iOS-style segmented control (equal full-width segments).
 * options: [{ label, value, icon? }]  (icon is an optional React node)
 */
export default function Segmented({ options, value, onChange, ariaLabel }) {
  return (
    <div className="seg" role="group" aria-label={ariaLabel}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          className={`seg-opt ${value === o.value ? 'is-active' : ''}`}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.icon ? <span className="seg-ic">{o.icon}</span> : null}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  )
}
