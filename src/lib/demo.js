// In-memory demo backend. Enabled with VITE_DEMO=1 so the whole app can be
// previewed (with realistic sample data) before Supabase is set up.
import { todayISO, addDaysISO } from './dates.js'
import { round2 } from './money.js'

// Deterministic sample ledger spanning the last ~6 weeks so the Week and Month
// charts + the grouped Records list all look populated.
function seed() {
  const t = todayISO()
  const rows = []
  let serial = 1000
  const perDay = [3, 2, 4, 2, 3, 1, 2] // varies by weekday index
  const plates = ['GJ01AB1234', 'GJ05CD4321', 'MH12KK1111', 'GJ27FF2020', 'DL8CAF4477', 'GJ18JD5566']
  for (let d = 41; d >= 0; d--) {
    const date = addDaysISO(t, -d)
    const n = perDay[d % 7]
    for (let k = 0; k < n; k++) {
      const isCar = (d + k) % 2 === 0
      const online = (d * 2 + k) % 3 === 0
      const amount = isCar ? (online ? 60 : 50) : online ? 25 : 20
      rows.push({
        id: `demo-${serial}`,
        serial_no: serial++,
        entry_date: date,
        vehicle_type: isCar ? 'car' : 'bike',
        payment_type: online ? 'online' : 'cash',
        amount_charged: amount,
        plate_number: k === 0 ? plates[(d + serial) % plates.length] : null,
        notes: null,
        is_void: false,
        void_reason: null,
        created_at: `${date}T${String(8 + k).padStart(2, '0')}:30:00Z`,
      })
    }
  }
  return rows
}

let entries = seed()
let nextSerial = 2000
const defaults = { car: 50, bike: 20 }
let overrides = []

const active = () => entries.filter((e) => !e.is_void)
const sum = (rows, pred) => round2(rows.filter(pred).reduce((s, e) => s + e.amount_charged, 0))
const inRange = (e, from, to) => (!from || e.entry_date >= from) && (!to || e.entry_date <= to)

export async function getPricingDefaults() {
  return { ...defaults }
}
export async function updatePricingDefault(vehicleType, minPrice) {
  defaults[vehicleType] = round2(minPrice)
  return []
}
export async function listDailyPrices() {
  return [...overrides].sort((a, b) =>
    a.price_date === b.price_date
      ? a.vehicle_type.localeCompare(b.vehicle_type)
      : b.price_date.localeCompare(a.price_date),
  )
}
export async function upsertDailyPrice({ priceDate, vehicleType, minPrice, note }) {
  const found = overrides.find((o) => o.price_date === priceDate && o.vehicle_type === vehicleType)
  if (found) Object.assign(found, { min_price: round2(minPrice), note: note || null })
  else
    overrides.push({
      id: `ov-${overrides.length + 1}`,
      price_date: priceDate,
      vehicle_type: vehicleType,
      min_price: round2(minPrice),
      note: note || null,
    })
  return []
}
export async function deleteDailyPrice(id) {
  overrides = overrides.filter((o) => o.id !== id)
  return []
}
export async function getEffectivePrice(dateISO, vehicleType) {
  const o = overrides.find((x) => x.price_date === dateISO && x.vehicle_type === vehicleType)
  return o ? o.min_price : defaults[vehicleType]
}

function summarize(rows) {
  return {
    car_total: sum(rows, (e) => e.vehicle_type === 'car'),
    bike_total: sum(rows, (e) => e.vehicle_type === 'bike'),
    cash_total: sum(rows, (e) => e.payment_type === 'cash'),
    online_total: sum(rows, (e) => e.payment_type === 'online'),
    grand_total: sum(rows, () => true),
    entry_count: rows.length,
  }
}
export async function getSummaryRange(from, to, vehicleType = null, paymentType = null) {
  const rows = active().filter(
    (e) =>
      inRange(e, from, to) &&
      (!vehicleType || e.vehicle_type === vehicleType) &&
      (!paymentType || e.payment_type === paymentType),
  )
  return summarize(rows)
}
export async function getDailySummary(from, to) {
  const byDate = {}
  for (const e of active()) {
    if (!inRange(e, from, to)) continue
    ;(byDate[e.entry_date] ||= []).push(e)
  }
  return Object.entries(byDate)
    .map(([entry_date, rows]) => ({ entry_date, ...summarize(rows) }))
    .sort((a, b) => b.entry_date.localeCompare(a.entry_date))
}
export async function get7DayRevenue(endISO) {
  const out = []
  for (let i = 6; i >= 0; i--) {
    const date = addDaysISO(endISO, -i)
    out.push({ date, total: sum(active(), (e) => e.entry_date === date) })
  }
  return out
}
export async function getWeeklyRevenue(endISO, weeks = 6) {
  const start = addDaysISO(endISO, -(weeks * 7 - 1))
  const out = []
  for (let w = 0; w < weeks; w++) {
    const wStart = addDaysISO(start, w * 7)
    const wEnd = addDaysISO(wStart, 6)
    out.push({ date: wStart, total: sum(active(), (e) => e.entry_date >= wStart && e.entry_date <= wEnd) })
  }
  return out
}
export async function getRecentEntries(limit = 8) {
  return active()
    .slice()
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, limit)
}
export async function listEntries({
  from,
  to,
  vehicleType,
  paymentType,
  search,
  includeVoid = false,
  limit = 500,
} = {}) {
  let rows = entries.filter((e) => inRange(e, from, to))
  if (!includeVoid) rows = rows.filter((e) => !e.is_void)
  if (vehicleType) rows = rows.filter((e) => e.vehicle_type === vehicleType)
  if (paymentType) rows = rows.filter((e) => e.payment_type === paymentType)
  if (search && search.trim()) {
    const s = search.trim().toLowerCase()
    rows = rows.filter(
      (e) =>
        (e.plate_number || '').toLowerCase().includes(s) ||
        (e.notes || '').toLowerCase().includes(s) ||
        String(e.serial_no) === s.replace(/[^0-9]/g, ''),
    )
  }
  return rows
    .sort((a, b) =>
      a.entry_date === b.entry_date ? b.serial_no - a.serial_no : b.entry_date.localeCompare(a.entry_date),
    )
    .slice(0, limit)
}
export async function getEntry(id) {
  return entries.find((e) => e.id === id) || null
}
export async function createEntry({ entryDate, vehicleType, paymentType, amount, plateNumber, notes }) {
  const serial = nextSerial++
  const row = {
    id: `demo-${serial}`,
    serial_no: serial,
    entry_date: entryDate,
    vehicle_type: vehicleType,
    payment_type: paymentType,
    amount_charged: round2(amount),
    plate_number: plateNumber?.trim() || null,
    notes: notes?.trim() || null,
    is_void: false,
    void_reason: null,
    created_at: `${entryDate}T12:00:00Z`,
  }
  entries.push(row)
  return { id: row.id, serial_no: row.serial_no }
}
export async function updateEntry(id, { entryDate, vehicleType, paymentType, amount, plateNumber, notes }) {
  const e = entries.find((x) => x.id === id)
  if (e)
    Object.assign(e, {
      entry_date: entryDate,
      vehicle_type: vehicleType,
      payment_type: paymentType,
      amount_charged: round2(amount),
      plate_number: plateNumber?.trim() || null,
      notes: notes?.trim() || null,
    })
  return { id, serial_no: e?.serial_no }
}
export async function voidEntry(id, reason) {
  const e = entries.find((x) => x.id === id)
  if (e) Object.assign(e, { is_void: true, void_reason: reason?.trim() || null })
  return { id }
}
export async function unvoidEntry(id) {
  const e = entries.find((x) => x.id === id)
  if (e) Object.assign(e, { is_void: false, void_reason: null })
  return { id }
}
