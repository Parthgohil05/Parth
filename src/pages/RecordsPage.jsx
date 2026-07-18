import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Page, Navbar, List, Preloader, f7 } from 'framework7-react'
import AppIcon from '../components/AppIcon.jsx'
import Segmented from '../components/Segmented.jsx'
import EntryListItem from '../components/EntryListItem.jsx'
import { listEntries, voidEntry, unvoidEntry } from '../lib/api.js'
import { formatCurrency } from '../lib/money.js'
import { relativeDayLabel } from '../lib/dates.js'

const VEHICLE_OPTS = [
  { label: 'All', value: null },
  { label: 'Cars', value: 'car', icon: <AppIcon name="car" size={16} /> },
  { label: 'Bikes', value: 'bike', icon: <AppIcon name="bike" size={16} /> },
]
const PAYMENT_OPTS = [
  { label: 'All', value: null },
  { label: 'Cash', value: 'cash', icon: <AppIcon name="cash" size={16} /> },
  { label: 'Online', value: 'online', icon: <AppIcon name="online" size={16} /> },
]

export default function RecordsPage(props) {
  const router = props.f7router

  const [search, setSearch] = useState('')
  const [vehicle, setVehicle] = useState(null)
  const [payment, setPayment] = useState(null)
  const [includeVoid, setIncludeVoid] = useState(false)

  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const firstIn = useRef(true)

  const load = useCallback(
    async (silent) => {
      if (!silent) setLoading(true)
      try {
        setError(null)
        const rows = await listEntries({
          search,
          vehicleType: vehicle,
          paymentType: payment,
          includeVoid,
          limit: 500,
        })
        setEntries(rows)
      } catch (e) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    },
    [search, vehicle, payment, includeVoid],
  )

  useEffect(() => {
    const t = setTimeout(() => load(true), 250)
    return () => clearTimeout(t)
  }, [load])

  const onBeforeIn = () => {
    if (firstIn.current) {
      firstIn.current = false
      return
    }
    load(true)
  }

  const handleVoid = (entry) => {
    f7.dialog.prompt('Reason for voiding (optional):', 'Void entry', async (reason) => {
      try {
        await voidEntry(entry.id, reason)
        f7.toast.show({ text: `Entry #${entry.serial_no} voided`, closeTimeout: 2000 })
        load(true)
      } catch (e) {
        f7.dialog.alert(e.message, 'Could not void')
      }
    })
  }

  const handleRestore = (entry) => {
    f7.dialog.confirm(`Restore entry #${entry.serial_no}?`, 'Restore', async () => {
      try {
        await unvoidEntry(entry.id)
        f7.toast.show({ text: `Entry #${entry.serial_no} restored`, closeTimeout: 2000 })
        load(true)
      } catch (e) {
        f7.dialog.alert(e.message, 'Could not restore')
      }
    })
  }

  const editEntry = (entry) => router.navigate(`/entry/${entry.id}/edit/`)

  // Group by day (entries already sorted by date desc, serial desc).
  const { groups, total, count } = useMemo(() => {
    const map = new Map()
    let sum = 0
    let n = 0
    for (const e of entries) {
      if (!map.has(e.entry_date)) map.set(e.entry_date, [])
      map.get(e.entry_date).push(e)
      if (!e.is_void) {
        sum += Number(e.amount_charged)
        n += 1
      }
    }
    return { groups: [...map.entries()], total: sum, count: n }
  }, [entries])

  const dayTotal = (rows) =>
    rows.reduce((s, e) => (e.is_void ? s : s + Number(e.amount_charged)), 0)

  return (
    <Page onPageBeforeIn={onBeforeIn} ptr onPtrRefresh={(done) => load(true).finally(done)} className="records-page">
      <Navbar large title="Records" />

      <div className="records-wrap">
        <div className="search-field">
          <AppIcon name="search" size={19} />
          <input
            type="text"
            placeholder="Search plate, note, or #serial"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search ? (
            <button className="search-clear" type="button" onClick={() => setSearch('')} aria-label="Clear">
              <AppIcon name="void" size={16} />
            </button>
          ) : null}
        </div>

        <div className="filters-block">
          <Segmented options={VEHICLE_OPTS} value={vehicle} onChange={setVehicle} ariaLabel="Vehicle filter" />
          <Segmented options={PAYMENT_OPTS} value={payment} onChange={setPayment} ariaLabel="Payment filter" />
          <button
            type="button"
            className={`void-toggle ${includeVoid ? 'is-on' : ''}`}
            onClick={() => setIncludeVoid((v) => !v)}
          >
            {includeVoid ? 'Hide voided' : 'Show voided'}
          </button>
        </div>

        {error ? (
          <div className="notice">
            <span className="notice-icon"><AppIcon name="alert" size={24} /></span>
            <div>
              <b>Couldn’t load records</b>
              <div className="notice-msg">{error}</div>
            </div>
          </div>
        ) : loading ? (
          <div className="loading-block">
            <Preloader color="white" />
          </div>
        ) : entries.length === 0 ? (
          <div className="empty-block">
            <span className="empty-icon"><AppIcon name="inbox" size={30} /></span>
            <p>No matching records.</p>
          </div>
        ) : (
          <>
            <div className="records-summary">
              <span>
                {count} {count === 1 ? 'record' : 'records'}
              </span>
              <span className="rs-total">{formatCurrency(total)}</span>
            </div>

            {groups.map(([date, rows]) => (
              <div className="day-group" key={date}>
                <div className="day-head">
                  <span className="day-name">{relativeDayLabel(date)}</span>
                  <span className="day-total">{formatCurrency(dayTotal(rows))}</span>
                </div>
                <List dividersIos mediaList className="entry-list">
                  {rows.map((entry) => (
                    <EntryListItem
                      key={entry.id}
                      entry={entry}
                      onClick={editEntry}
                      onVoid={handleVoid}
                      onRestore={handleRestore}
                      showDate={false}
                    />
                  ))}
                </List>
              </div>
            ))}
          </>
        )}
        <div className="bottom-spacer" />
      </div>
    </Page>
  )
}
