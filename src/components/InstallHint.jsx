import { useEffect, useState } from 'react'
import { Icon } from 'framework7-react'

const DISMISS_KEY = 'parking.installhint.dismissed'

function isIos() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent || '')
}
function isInStandalone() {
  return (
    window.navigator.standalone === true ||
    window.matchMedia('(display-mode: standalone)').matches
  )
}

/**
 * iOS Safari has no automatic install prompt, so we show a one-time hint telling
 * the user to use Share -> Add to Home Screen. Hidden on Android/desktop and when
 * already installed (standalone).
 */
export default function InstallHint() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    let dismissed = false
    try {
      dismissed = localStorage.getItem(DISMISS_KEY) === '1'
    } catch {
      /* ignore */
    }
    if (isIos() && !isInStandalone() && !dismissed) {
      const t = setTimeout(() => setShow(true), 1200)
      return () => clearTimeout(t)
    }
    return undefined
  }, [])

  if (!show) return null

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, '1')
    } catch {
      /* ignore */
    }
    setShow(false)
  }

  return (
    <div className="install-hint safe-areas">
      <button className="install-close" onClick={dismiss} aria-label="Dismiss">
        <Icon f7="xmark" />
      </button>
      <div className="install-body">
        <Icon f7="square_arrow_up" className="install-share-icon" />
        <div className="install-text">
          <b>Install this app</b>
          <div>
            Tap <b>Share</b>, then <b>Add to Home Screen</b>.
          </div>
        </div>
      </div>
    </div>
  )
}
