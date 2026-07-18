import { formatWeekday, fromISODate, todayISO } from '../lib/dates.js'

/**
 * Lightweight bar chart (no SVG). One highlighted (peak) bar in lime.
 * data: [{ date: 'YYYY-MM-DD', total: number }] oldest first.
 * labelMode: 'weekday' (single letter) | 'date' (day-of-month number)
 */
export default function RevenueBarChart({ data = [], labelMode = 'weekday' }) {
  const max = Math.max(1, ...data.map((d) => d.total))
  const peak = Math.max(...data.map((d) => d.total))
  const today = todayISO()

  const label = (iso) =>
    labelMode === 'weekday' ? formatWeekday(iso).charAt(0) : String(fromISODate(iso).getDate())

  return (
    <div className="chart" role="img" aria-label="Revenue chart">
      <div className="chart-bars">
        {data.map((d) => {
          const pct = Math.round((d.total / max) * 100)
          const isPeak = d.total > 0 && d.total === peak
          const isToday = labelMode === 'weekday' && d.date === today
          return (
            <div className="chart-col" key={d.date}>
              <div className="chart-track">
                <div
                  className={`chart-bar ${isPeak ? 'is-peak' : ''}`}
                  style={{ height: `${Math.max(pct, d.total > 0 ? 8 : 3)}%` }}
                />
              </div>
              <div className={`chart-label ${isPeak ? 'is-peak' : ''} ${isToday ? 'is-today' : ''}`}>
                {label(d.date)}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
