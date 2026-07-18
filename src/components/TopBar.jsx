import AppIcon from './AppIcon.jsx'

function greetingByHour() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

/** Sticky home-screen header: monogram avatar + greeting + one action button. */
export default function TopBar({ name = 'Parking Manager', onAction, actionIcon = 'refresh', dot = false }) {
  return (
    <div className="topbar">
      <div className="topbar-left">
        <div className="avatar">P</div>
        <div className="greet">
          <span className="greet-hi">{greetingByHour()}</span>
          <span className="greet-name">{name}</span>
        </div>
      </div>
      {onAction ? (
        <button className="topbar-btn" onClick={onAction} type="button" aria-label="Refresh">
          <AppIcon name={actionIcon} size={20} />
          {dot ? <span className="topbar-dot" /> : null}
        </button>
      ) : null}
    </div>
  )
}
