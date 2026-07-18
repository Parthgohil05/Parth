// Currency + amount helpers. Totals are always summed in Postgres; the client
// only formats them here, so there is no floating-point drift on displayed sums.

export const CURRENCY = 'INR' // change here if you use a different currency
const LOCALE = 'en-IN'

const currencyFmt = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: CURRENCY,
  maximumFractionDigits: 2,
})

const numberFmt = new Intl.NumberFormat(LOCALE, {
  maximumFractionDigits: 2,
})

/** "₹1,250.00" */
export function formatCurrency(amount) {
  const n = Number(amount)
  return currencyFmt.format(Number.isFinite(n) ? n : 0)
}

/** Compact-ish number without the currency symbol: "1,250" */
export function formatNumber(amount) {
  const n = Number(amount)
  return numberFmt.format(Number.isFinite(n) ? n : 0)
}

/** The currency symbol for the active locale/currency, e.g. "₹". */
export function currencySymbol() {
  const parts = currencyFmt.formatToParts(0)
  const sym = parts.find((p) => p.type === 'currency')
  return sym ? sym.value : ''
}

/**
 * Split a formatted amount into { main, fraction } so the cents can be dimmed.
 * e.g. 12480.65 -> { main: "₹12,480", fraction: ".65" }
 */
export function formatCurrencyParts(amount) {
  const n = Number(amount)
  const parts = currencyFmt.formatToParts(Number.isFinite(n) ? n : 0)
  let main = ''
  let fraction = ''
  for (const p of parts) {
    if (p.type === 'decimal' || p.type === 'fraction') fraction += p.value
    else main += p.value
  }
  return { main, fraction }
}

/** Round to 2 decimals as a Number (avoids 19.999999 style artifacts). */
export function round2(value) {
  const n = Number(value)
  if (!Number.isFinite(n)) return 0
  return Math.round((n + Number.EPSILON) * 100) / 100
}

/** True when the string/number is a valid, non-negative money amount. */
export function isValidAmount(value) {
  if (value === '' || value === null || value === undefined) return false
  const n = Number(value)
  return Number.isFinite(n) && n >= 0
}
