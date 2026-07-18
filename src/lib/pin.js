// Optional shared PIN gate.
//
// IMPORTANT: this is a casual-access deterrent, NOT real security. The PIN is
// baked into the built JavaScript (readable in DevTools) and the "unlocked" flag
// lives in localStorage. It only stops someone from casually opening the app.
// Real protection would require turning on Supabase Auth.

const PIN = (import.meta.env.VITE_APP_PIN ?? '').toString().trim()
const STORAGE_KEY = 'parking.pin.ok'

/** Is a PIN configured at build time? */
export function isPinEnabled() {
  return PIN.length > 0
}

/** Has the user already unlocked on this device (or is the gate disabled)? */
export function isUnlocked() {
  if (!isPinEnabled()) return true
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

/** Try to unlock with the entered value. Returns true on success. */
export function tryUnlock(entered) {
  if (!isPinEnabled()) return true
  if (entered != null && entered.toString().trim() === PIN) {
    try {
      localStorage.setItem(STORAGE_KEY, '1')
    } catch {
      /* ignore storage errors */
    }
    return true
  }
  return false
}

/** Forget the unlock (used by an optional "Lock" action). */
export function lock() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* ignore */
  }
}
