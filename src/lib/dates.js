// Local-date helpers. entry_date is a business date (a calendar day), so we must
// use the LOCAL date, never toISOString() (which is UTC and can be off by a day).

/** Date object -> "YYYY-MM-DD" in local time. */
export function toISODate(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Today as "YYYY-MM-DD" (local). */
export function todayISO() {
  return toISODate(new Date())
}

/** "YYYY-MM-DD" -> Date at local midnight (safe for display/formatting). */
export function fromISODate(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Add n days to an ISO date, returns ISO. */
export function addDaysISO(iso, n) {
  const d = fromISODate(iso)
  d.setDate(d.getDate() + n)
  return toISODate(d)
}

/** Array of the last 7 ISO dates ending (inclusive) at endISO, oldest first. */
export function last7DaysISO(endISO) {
  const out = []
  for (let i = 6; i >= 0; i--) out.push(addDaysISO(endISO, -i))
  return out
}

const shortFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' })
const longFmt = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})
const weekdayFmt = new Intl.DateTimeFormat('en-IN', { weekday: 'short' })

/** "18 Jul" */
export function formatDateShort(iso) {
  return shortFmt.format(fromISODate(iso))
}

/** "Fri, 18 Jul 2026" */
export function formatDateLong(iso) {
  return longFmt.format(fromISODate(iso))
}

/** "Fri" */
export function formatWeekday(iso) {
  return weekdayFmt.format(fromISODate(iso))
}

/** Human label for a date relative to today. */
export function relativeDayLabel(iso) {
  const t = todayISO()
  if (iso === t) return 'Today'
  if (iso === addDaysISO(t, -1)) return 'Yesterday'
  return formatDateLong(iso)
}
