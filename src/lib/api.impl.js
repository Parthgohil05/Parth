// Real Supabase-backed data layer. Screens go through api.js (which may swap in
// the demo backend when VITE_DEMO=1).
import { supabase, isSupabaseConfigured } from './supabase.js'
import { round2 } from './money.js'
import { last7DaysISO, addDaysISO } from './dates.js'

function ensureConfigured() {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Not connected to the database yet. Add your Supabase URL and anon key (see README).',
    )
  }
}

function unwrap({ data, error }) {
  if (error) throw new Error(error.message || 'Database error')
  return data
}

const ENTRY_COLS =
  'id,serial_no,entry_date,vehicle_type,payment_type,amount_charged,plate_number,notes,is_void,void_reason,created_at'

// ------------------------------ Pricing ------------------------------

/** Returns { car: number, bike: number } of default minimum prices. */
export async function getPricingDefaults() {
  ensureConfigured()
  const data = unwrap(await supabase.from('pricing_defaults').select('vehicle_type,min_price'))
  const map = { car: 0, bike: 0 }
  for (const row of data) map[row.vehicle_type] = Number(row.min_price)
  return map
}

export async function updatePricingDefault(vehicleType, minPrice) {
  ensureConfigured()
  return unwrap(
    await supabase
      .from('pricing_defaults')
      .update({ min_price: round2(minPrice) })
      .eq('vehicle_type', vehicleType)
      .select(),
  )
}

/** All date-specific overrides, newest date first. */
export async function listDailyPrices() {
  ensureConfigured()
  return unwrap(
    await supabase
      .from('daily_prices')
      .select('*')
      .order('price_date', { ascending: false })
      .order('vehicle_type', { ascending: true }),
  )
}

export async function upsertDailyPrice({ priceDate, vehicleType, minPrice, note }) {
  ensureConfigured()
  return unwrap(
    await supabase
      .from('daily_prices')
      .upsert(
        {
          price_date: priceDate,
          vehicle_type: vehicleType,
          min_price: round2(minPrice),
          note: note?.trim() || null,
        },
        { onConflict: 'price_date,vehicle_type' },
      )
      .select(),
  )
}

export async function deleteDailyPrice(id) {
  ensureConfigured()
  return unwrap(await supabase.from('daily_prices').delete().eq('id', id).select())
}

/** Effective price for a date+type (override if present, else default). */
export async function getEffectivePrice(dateISO, vehicleType) {
  ensureConfigured()
  const data = unwrap(
    await supabase.rpc('effective_min_price', {
      p_date: dateISO,
      p_vehicle_type: vehicleType,
    }),
  )
  return data == null ? 0 : Number(data)
}

// ------------------------------ Dashboard ----------------------------

/** Totals over a date range, optional car/bike + cash/online filters. */
export async function getSummaryRange(from, to, vehicleType = null, paymentType = null) {
  ensureConfigured()
  const data = unwrap(
    await supabase.rpc('parking_summary', {
      p_from: from,
      p_to: to,
      p_vehicle_type: vehicleType,
      p_payment_type: paymentType,
    }),
  )
  const row = Array.isArray(data) ? data[0] : data
  return {
    car_total: Number(row?.car_total ?? 0),
    bike_total: Number(row?.bike_total ?? 0),
    cash_total: Number(row?.cash_total ?? 0),
    online_total: Number(row?.online_total ?? 0),
    grand_total: Number(row?.grand_total ?? 0),
    entry_count: Number(row?.entry_count ?? 0),
  }
}

/** Per-day summary rows (excludes voided) for a date range. */
export async function getDailySummary(from, to) {
  ensureConfigured()
  return unwrap(
    await supabase
      .from('v_daily_summary')
      .select('*')
      .gte('entry_date', from)
      .lte('entry_date', to)
      .order('entry_date', { ascending: false }),
  )
}

/** [{ date, total }] for the 7 days ending at endISO (oldest first). */
export async function get7DayRevenue(endISO) {
  ensureConfigured()
  const days = last7DaysISO(endISO)
  const rows = await getDailySummary(days[0], days[6])
  const byDate = new Map(rows.map((r) => [r.entry_date, Number(r.grand_total)]))
  return days.map((iso) => ({ date: iso, total: byDate.get(iso) || 0 }))
}

/** [{ date (week start), total }] for the last `weeks` weeks ending at endISO. */
export async function getWeeklyRevenue(endISO, weeks = 6) {
  ensureConfigured()
  const start = addDaysISO(endISO, -(weeks * 7 - 1))
  const rows = await getDailySummary(start, endISO)
  const byDate = new Map(rows.map((r) => [r.entry_date, Number(r.grand_total)]))
  const buckets = []
  for (let w = 0; w < weeks; w++) {
    const wStart = addDaysISO(start, w * 7)
    let sum = 0
    for (let d = 0; d < 7; d++) sum += byDate.get(addDaysISO(wStart, d)) || 0
    buckets.push({ date: wStart, total: sum })
  }
  return buckets
}

/** Most recently created active entries. */
export async function getRecentEntries(limit = 8) {
  ensureConfigured()
  return unwrap(
    await supabase
      .from('parking_entries')
      .select(ENTRY_COLS)
      .eq('is_void', false)
      .order('created_at', { ascending: false })
      .limit(limit),
  )
}

// ------------------------------ Records ------------------------------

export async function listEntries({
  from,
  to,
  vehicleType,
  paymentType,
  search,
  includeVoid = false,
  limit = 500,
} = {}) {
  ensureConfigured()
  let q = supabase
    .from('parking_entries')
    .select(ENTRY_COLS)
    .order('entry_date', { ascending: false })
    .order('serial_no', { ascending: false })
    .limit(limit)

  if (from) q = q.gte('entry_date', from)
  if (to) q = q.lte('entry_date', to)
  if (vehicleType) q = q.eq('vehicle_type', vehicleType)
  if (paymentType) q = q.eq('payment_type', paymentType)
  if (!includeVoid) q = q.eq('is_void', false)

  if (search && search.trim()) {
    // Strip characters that would break PostgREST's or() syntax.
    const safe = search.trim().replace(/[,()*]/g, ' ').trim()
    if (safe) {
      const ors = [`plate_number.ilike.%${safe}%`, `notes.ilike.%${safe}%`]
      const digits = safe.replace(/[^0-9]/g, '')
      if (digits) ors.push(`serial_no.eq.${digits}`)
      q = q.or(ors.join(','))
    }
  }

  return unwrap(await q)
}

export async function getEntry(id) {
  ensureConfigured()
  return unwrap(await supabase.from('parking_entries').select('*').eq('id', id).single())
}

export async function createEntry({ entryDate, vehicleType, paymentType, amount, plateNumber, notes }) {
  ensureConfigured()
  return unwrap(
    await supabase
      .from('parking_entries')
      .insert({
        entry_date: entryDate,
        vehicle_type: vehicleType,
        payment_type: paymentType,
        amount_charged: round2(amount),
        plate_number: plateNumber?.trim() || null,
        notes: notes?.trim() || null,
      })
      .select('id,serial_no')
      .single(),
  )
}

export async function updateEntry(id, { entryDate, vehicleType, paymentType, amount, plateNumber, notes }) {
  ensureConfigured()
  return unwrap(
    await supabase
      .from('parking_entries')
      .update({
        entry_date: entryDate,
        vehicle_type: vehicleType,
        payment_type: paymentType,
        amount_charged: round2(amount),
        plate_number: plateNumber?.trim() || null,
        notes: notes?.trim() || null,
      })
      .eq('id', id)
      .select('id,serial_no')
      .single(),
  )
}

/** Soft-void a record (never a hard delete). */
export async function voidEntry(id, reason) {
  ensureConfigured()
  return unwrap(
    await supabase
      .from('parking_entries')
      .update({ is_void: true, void_reason: reason?.trim() || null })
      .eq('id', id)
      .select('id')
      .single(),
  )
}

/** Restore a previously voided record. */
export async function unvoidEntry(id) {
  ensureConfigured()
  return unwrap(
    await supabase
      .from('parking_entries')
      .update({ is_void: false, void_reason: null })
      .eq('id', id)
      .select('id')
      .single(),
  )
}
