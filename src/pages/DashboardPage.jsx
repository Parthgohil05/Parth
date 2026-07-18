import { useCallback, useEffect, useRef, useState } from 'react'
import { Page, List, f7 } from 'framework7-react'
import TopBar from '../components/TopBar.jsx'
import KpiTile from '../components/KpiTile.jsx'
import AppIcon from '../components/AppIcon.jsx'
import RevenueBarChart from '../components/RevenueBarChart.jsx'
import FilterChips from '../components/FilterChips.jsx'
import EntryListItem from '../components/EntryListItem.jsx'
import {
  getSummaryRange,
  get7DayRevenue,
  getWeeklyRevenue,
  listEntries,
  voidEntry,
} from '../lib/api.js'
import { formatCurrency, formatCurrencyParts } from '../lib/money.js'
import {
  todayISO,
  addDaysISO,
  toISODate,
  fromISODate,
  formatDateShort,
  relativeDayLabel,
} from '../lib/dates.js'

function presetRange(preset) {
  const today = todayISO()
  switch (preset) {
    case 'today':
      return { from: today, to: today }
    case 'yesterday': {
      const y = addDaysISO(today, -1)
      return { from: y, to: y }
    }
    case 'week':
      return { from: addDaysISO(today, -6), to: today }
    case 'month': {
      const d = fromISODate(today)
      return { from: toISODate(new Date(d.getFullYear(), d.getMonth(), 1)), to: today }
    }
    case 'all':
      return { from: '2000-01-01', to: today }
    default:
      return { from: today, to: today }
  }
}

const PRESETS = [
  { label: 'Today', value: 'today' },
  { label: 'Yesterday', value: 'yesterday' },
  { label: '7 days', value: 'week' },
  { label: 'Month', value: 'month' },
  { label: 'All', value: 'all' },
]
const PRESET_LABELS = {
  today: 'Today',
  yesterday: 'Yesterday',
  week: 'Last 7 days',
  month: 'This month',
  all: 'All time',
}

const ZERO_SUMMARY = {
  car_total: 0,
  bike_total: 0,
  cash_total: 0,
  online_total: 0,
  grand_total: 0,
  entry_count: 0,
}
function zeroWeek() {
  const t = todayISO()
  const out = []
  for (let i = 6; i >= 0; i--) out.push({ date: addDaysISO(t, -i), total: 0 })
  return out
}

export default function DashboardPage(props) {
  const router = props.f7router

  const [preset, setPreset] = useState('today')
  const [range, setRange] = useState(presetRange('today'))
  const [customLabel, setCustomLabel] = useState(null)
  const [chartMode, setChartMode] = useState('week')

  const [summary, setSummary] = useState(ZERO_SUMMARY)
  const [split, setSplit] = useState(ZERO_SUMMARY)
  const [chartData, setChartData] = useState(zeroWeek)
  const [entries, setEntries] = useState([])
  const [error, setError] = useState(null)

  const firstIn = useRef(true)

  const load = useCallback(async () => {
    try {
      setError(null)
      const chartFn =
        chartMode === 'week' ? get7DayRevenue(todayISO()) : getWeeklyRevenue(todayISO(), 6)
      const [sum, spl, ch, ent] = await Promise.all([
        getSummaryRange(range.from, range.to),
        getSummaryRange(range.from, range.to),
        chartFn,
        listEntries({ from: range.from, to: range.to, limit: 12 }),
      ])
      setSummary(sum)
      setSplit(spl)
      setChartData(ch)
      setEntries(ent)
    } catch (e) {
      setError(e.message)
    }
  }, [range, chartMode])

  useEffect(() => {
    load()
  }, [load])

  const onBeforeIn = () => {
    if (firstIn.current) {
      firstIn.current = false
      return
    }
    load()
  }

  const choosePreset = (p) => {
    setPreset(p)
    setCustomLabel(null)
    setRange(presetRange(p))
  }

  const openCalendar = () => {
    const cal = f7.calendar.create({
      rangePicker: true,
      openIn: 'sheet',
      header: true,
      footer: true,
      on: {
        closed(c) {
          const val = c.value
          if (val && val.length === 2) {
            const from = toISODate(val[0])
            const to = toISODate(val[1])
            setPreset('custom')
            setCustomLabel(`${formatDateShort(from)} – ${formatDateShort(to)}`)
            setRange({ from, to })
          }
          c.destroy()
        },
      },
    })
    cal.open()
  }

  const handleVoid = (entry) => {
    f7.dialog.prompt('Reason for voiding (optional):', 'Void entry', async (reason) => {
      try {
        await voidEntry(entry.id, reason)
        f7.toast.show({ text: `Entry #${entry.serial_no} voided`, closeTimeout: 2000 })
        load()
      } catch (e) {
        f7.dialog.alert(e.message, 'Could not void')
      }
    })
  }

  const periodLabel = preset === 'custom' ? customLabel || 'Custom' : PRESET_LABELS[preset]
  const rangeText =
    preset === 'all'
      ? 'All time'
      : range.from === range.to
        ? relativeDayLabel(range.from)
        : `${formatDateShort(range.from)} – ${formatDateShort(range.to)}`
  const heroParts = formatCurrencyParts(summary ? summary.grand_total : 0)
  const chartTotal = chartData.reduce((a, d) => a + d.total, 0)

  return (
    <Page onPageBeforeIn={onBeforeIn} className="home-page">
      <TopBar onAction={() => load()} dot={preset !== 'today'} />

      <div className="home">
        {/* Period selector */}
        <div className="period-row">
          <FilterChips
            options={PRESETS}
            value={preset === 'custom' ? null : preset}
            onChange={choosePreset}
            ariaLabel="Date range"
          />
          <button className="period-cal" type="button" onClick={openCalendar} aria-label="Custom range">
            <AppIcon name="calendar" size={19} />
          </button>
        </div>

        {error ? (
          <div className="notice">
            <span className="notice-icon"><AppIcon name="alert" size={24} /></span>
            <div>
              <b>Couldn’t load data</b>
              <div className="notice-msg">{error}</div>
              <div className="notice-hint">
                First run? Make sure your Supabase keys are set and the schema was created (README).
              </div>
            </div>
          </div>
        ) : null}

        <>
            {/* Balance hero */}
            <div className="hero">
              <span className="hero-glow hero-glow-a" />
              <span className="hero-glow hero-glow-b" />
              <div className="hero-content">
                <div className="hero-top">
                  <span className="hero-label">Total collection</span>
                  <span className="hero-pill">
                    <AppIcon name="trend" size={13} strokeWidth={2.2} />
                    {periodLabel}
                  </span>
                </div>
                <div className="hero-value">
                  {heroParts.main}
                  <span className="hero-frac">{heroParts.fraction}</span>
                </div>
                <div className="hero-bottom">
                  <span className="hero-meta">
                    <AppIcon name="calendar" size={15} /> {rangeText}
                  </span>
                  <span className="hero-count">
                    {summary.entry_count} {summary.entry_count === 1 ? 'entry' : 'entries'}
                  </span>
                </div>
              </div>
            </div>

            {/* Breakdown tiles */}
            <div className="kpi-grid">
              <KpiTile label="Cars" value={split.car_total} icon={<AppIcon name="car" size={20} />} tone="car" />
              <KpiTile label="Bikes" value={split.bike_total} icon={<AppIcon name="bike" size={20} />} tone="bike" />
              <KpiTile label="Cash" value={split.cash_total} icon={<AppIcon name="cash" size={20} />} tone="cash" />
              <KpiTile label="Online" value={split.online_total} icon={<AppIcon name="online" size={20} />} tone="online" />
            </div>

            {/* Spend chart */}
            <div className="spend-card">
              <div className="spend-head">
                <div>
                  <div className="spend-title">Revenue</div>
                  <div className="spend-total">{formatCurrency(chartTotal)}</div>
                </div>
                <div className="seg-toggle">
                  <button
                    type="button"
                    className={chartMode === 'week' ? 'on' : ''}
                    onClick={() => setChartMode('week')}
                  >
                    Week
                  </button>
                  <button
                    type="button"
                    className={chartMode === 'month' ? 'on' : ''}
                    onClick={() => setChartMode('month')}
                  >
                    Month
                  </button>
                </div>
              </div>
              <RevenueBarChart data={chartData} labelMode={chartMode === 'week' ? 'weekday' : 'date'} />
            </div>

            {/* Recent activity */}
            <div className="sec-head">
              <span className="sec-title">Recent activity</span>
              <button className="link-mint" type="button" onClick={() => f7.tab.show('#view-records')}>
                See all
              </button>
            </div>

            {entries.length === 0 ? (
              <div className="empty-block">
                <span className="empty-icon"><AppIcon name="inbox" size={30} /></span>
                <p>No entries for this period.</p>
              </div>
            ) : (
              <List dividersIos mediaList className="entry-list">
                {entries.map((entry) => (
                  <EntryListItem
                    key={entry.id}
                    entry={entry}
                    onVoid={handleVoid}
                    onClick={(e) => router.navigate(`/entry/${e.id}/edit/`)}
                  />
                ))}
              </List>
            )}
        </>
        <div className="bottom-spacer" />
      </div>
    </Page>
  )
}
