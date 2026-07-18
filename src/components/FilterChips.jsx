/**
 * A horizontal segmented chip group.
 * options: [{ label, value }]  (use value: null for an "All" option)
 */
export default function FilterChips({ options, value, onChange, ariaLabel }) {
  return (
    <div className="segbar" role="group" aria-label={ariaLabel}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          className={`segbtn ${value === o.value ? 'is-active' : ''}`}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
