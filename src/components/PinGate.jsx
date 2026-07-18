import { useState } from 'react'
import { Icon } from 'framework7-react'
import { isUnlocked, tryUnlock } from '../lib/pin.js'

/**
 * Optional soft lock. When VITE_APP_PIN is unset, isUnlocked() is always true
 * and this renders its children immediately (no gate at all).
 */
export default function PinGate({ children }) {
  const [unlocked, setUnlocked] = useState(isUnlocked())
  const [pin, setPin] = useState('')
  const [error, setError] = useState(false)

  if (unlocked) return children

  const submit = (e) => {
    e.preventDefault()
    if (tryUnlock(pin)) {
      setUnlocked(true)
    } else {
      setError(true)
      setPin('')
    }
  }

  return (
    <div className="pin-gate safe-areas">
      <form className="pin-card" onSubmit={submit}>
        <div className="pin-logo">
          <Icon f7="lock_fill" />
        </div>
        <h1 className="pin-title">Parking Manager</h1>
        <p className="pin-hint">Enter the access PIN to continue</p>
        <input
          className={`pin-input ${error ? 'has-error' : ''}`}
          type="password"
          inputMode="numeric"
          autoComplete="off"
          autoFocus
          value={pin}
          onChange={(e) => {
            setPin(e.target.value)
            setError(false)
          }}
          placeholder="••••"
        />
        {error ? <div className="pin-error">Incorrect PIN. Try again.</div> : null}
        <button className="pin-btn" type="submit">
          Unlock
        </button>
      </form>
    </div>
  )
}
