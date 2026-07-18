import { ListItem, SwipeoutActions, SwipeoutButton } from 'framework7-react'
import AppIcon from './AppIcon.jsx'
import { formatCurrency } from '../lib/money.js'
import { relativeDayLabel } from '../lib/dates.js'

/**
 * One transaction-style row: category-tinted round icon, plate/type + date,
 * right-aligned Space Grotesk amount (mint for online, near-white for cash) over
 * a small tag. Swipe left to Void (active) or Restore (voided).
 */
export default function EntryListItem({ entry, onClick, onVoid, onRestore, showDate = true }) {
  const isCar = entry.vehicle_type === 'car'
  const isOnline = entry.payment_type === 'online'

  const title = entry.plate_number || (isCar ? 'Car' : 'Bike')
  const sub = []
  if (showDate) sub.push(relativeDayLabel(entry.entry_date))
  sub.push(isCar ? 'Car' : 'Bike')

  return (
    <ListItem
      swipeout
      link={onClick ? '#' : undefined}
      noChevron
      className={`entry-item ${entry.is_void ? 'is-void' : ''}`}
      onClick={
        onClick
          ? (e) => {
              e.preventDefault()
              onClick(entry)
            }
          : undefined
      }
    >
      <div slot="media" className={`cat-icon ${isCar ? 'cat-car' : 'cat-bike'}`}>
        <AppIcon name={isCar ? 'car' : 'bike'} size={22} />
      </div>

      <div slot="title" className="entry-title">
        {title}
      </div>

      <div slot="subtitle" className="entry-sub">
        {sub.join('  ·  ')}
        {entry.is_void ? <span className="void-tag">VOID</span> : null}
      </div>

      <div slot="after" className="entry-after">
        <span className={`entry-amount ${isOnline ? 'is-online' : 'is-cash'}`}>
          {formatCurrency(entry.amount_charged)}
        </span>
        <span className="entry-tag">
          {isOnline ? 'Online' : 'Cash'} · #{entry.serial_no}
        </span>
      </div>

      <SwipeoutActions right>
        {entry.is_void
          ? onRestore && (
              <SwipeoutButton onClick={() => onRestore(entry)}>Restore</SwipeoutButton>
            )
          : onVoid && (
              <SwipeoutButton color="red" onClick={() => onVoid(entry)}>
                Void
              </SwipeoutButton>
            )}
      </SwipeoutActions>
    </ListItem>
  )
}
