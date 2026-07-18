import { Page, Navbar, Button, f7 } from 'framework7-react'
import AppIcon from '../components/AppIcon.jsx'
import { CURRENCY, currencySymbol } from '../lib/money.js'
import { isPinEnabled, lock } from '../lib/pin.js'

export default function SettingsPage() {
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin + '/')
      f7.toast.show({ text: 'App link copied', closeTimeout: 2000 })
    } catch {
      f7.dialog.alert(window.location.origin + '/', 'App link')
    }
  }

  const lockApp = () => {
    f7.dialog.confirm('Lock the app on this device?', 'Lock', () => {
      lock()
      window.location.reload()
    })
  }

  const howItWorks = () => {
    f7.dialog.alert(
      'Add each parked car or bike from the + button. Set your daily prices under Pricing. ' +
        'The Home dashboard shows totals and a revenue chart; Records is the full searchable ledger. ' +
        'Records are never deleted — only voided — so you always keep a permanent history.',
      'How it works',
    )
  }

  return (
    <Page className="settings-page">
      <Navbar large title="Profile" />

      <div className="settings-wrap">
        <div className="profile-hero">
          <span className="hero-glow hero-glow-a" />
          <span className="hero-glow hero-glow-b" />
          <div className="profile-hero-content">
            <div className="avatar avatar-lg">P</div>
            <div>
              <div className="profile-name">Parking Manager</div>
              <div className="profile-sub">Cars &amp; bikes · shared</div>
            </div>
          </div>
        </div>

        <div className="field-label">App</div>
        <div className="set-list">
          <div className="set-row">
            <span className="set-ic tone-mint"><AppIcon name="wallet" size={19} /></span>
            <span className="set-label">Currency</span>
            <span className="set-val">
              {currencySymbol()} {CURRENCY}
            </span>
          </div>
          <div className="set-row">
            <span className="set-ic tone-lime"><AppIcon name="check" size={19} /></span>
            <span className="set-label">Version</span>
            <span className="set-val">1.0.0</span>
          </div>
          <div className="set-row">
            <span className="set-ic tone-violet"><AppIcon name="lock" size={19} /></span>
            <span className="set-label">Access</span>
            <span className="set-val">{isPinEnabled() ? 'PIN lock on' : 'Open (no login)'}</span>
          </div>
        </div>

        <div className="field-label">Actions</div>
        <div className="set-list">
          <button className="set-row is-action" type="button" onClick={copyLink}>
            <span className="set-ic tone-mint"><AppIcon name="share" size={19} /></span>
            <span className="set-label">Share app link</span>
          </button>
          <button className="set-row is-action" type="button" onClick={howItWorks}>
            <span className="set-ic tone-sky"><AppIcon name="help" size={19} /></span>
            <span className="set-label">How it works</span>
          </button>
          {isPinEnabled() ? (
            <button className="set-row is-action" type="button" onClick={lockApp}>
              <span className="set-ic tone-violet"><AppIcon name="lock" size={19} /></span>
              <span className="set-label">Lock app</span>
            </button>
          ) : null}
        </div>

        <div className="form-actions">
          <Button large fill round onClick={() => f7.tab.show('#view-add')}>
            Add an entry
          </Button>
        </div>

        <p className="field-note center">
          Parking Manager — a private tool for your team. Keep the link within your group.
        </p>
        <div className="bottom-spacer" />
      </div>
    </Page>
  )
}
