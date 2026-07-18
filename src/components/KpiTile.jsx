import { formatCurrency } from '../lib/money.js'

/**
 * A compact stat tile. `tone` controls the accent color; `icon` is a React node.
 * tone: 'car' | 'bike' | 'cash' | 'online' | 'default'
 */
export default function KpiTile({ label, value, icon, tone = 'default' }) {
  return (
    <div className={`kpi-tile kpi-${tone}`}>
      <div className="kpi-head">
        {icon ? <span className="kpi-icon">{icon}</span> : null}
        <span className="kpi-label">{label}</span>
      </div>
      <div className="kpi-value">{formatCurrency(value)}</div>
    </div>
  )
}
