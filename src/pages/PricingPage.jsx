import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Page,
  Navbar,
  List,
  ListInput,
  ListItem,
  SwipeoutActions,
  SwipeoutButton,
  Button,
  Preloader,
  f7,
} from 'framework7-react'
import AppIcon from '../components/AppIcon.jsx'
import {
  getPricingDefaults,
  updatePricingDefault,
  listDailyPrices,
  upsertDailyPrice,
  deleteDailyPrice,
} from '../lib/api.js'
import { isValidAmount, formatCurrency, currencySymbol } from '../lib/money.js'
import { todayISO, formatDateLong } from '../lib/dates.js'

export default function PricingPage() {
  const [carPrice, setCarPrice] = useState('')
  const [bikePrice, setBikePrice] = useState('')
  const [overrides, setOverrides] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [savingDefaults, setSavingDefaults] = useState(false)

  const [ovDate, setOvDate] = useState(todayISO())
  const [ovType, setOvType] = useState('car')
  const [ovPrice, setOvPrice] = useState('')
  const [ovNote, setOvNote] = useState('')
  const [savingOverride, setSavingOverride] = useState(false)

  const firstIn = useRef(true)

  const load = useCallback(async (silent) => {
    if (!silent) setLoading(true)
    try {
      setError(null)
      const [defs, ovs] = await Promise.all([getPricingDefaults(), listDailyPrices()])
      setCarPrice(String(defs.car))
      setBikePrice(String(defs.bike))
      setOverrides(ovs)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const onBeforeIn = () => {
    if (firstIn.current) {
      firstIn.current = false
      return
    }
    load(true)
  }

  const saveDefaults = async () => {
    if (!isValidAmount(carPrice) || !isValidAmount(bikePrice)) {
      f7.dialog.alert('Enter valid prices for both car and bike.', 'Invalid price')
      return
    }
    setSavingDefaults(true)
    try {
      await Promise.all([
        updatePricingDefault('car', Number(carPrice)),
        updatePricingDefault('bike', Number(bikePrice)),
      ])
      f7.toast.show({ text: 'Default prices saved', closeTimeout: 2000 })
    } catch (e) {
      f7.dialog.alert(e.message, 'Could not save')
    } finally {
      setSavingDefaults(false)
    }
  }

  const addOverride = async () => {
    if (!isValidAmount(ovPrice)) {
      f7.dialog.alert('Enter a valid price for the override.', 'Invalid price')
      return
    }
    setSavingOverride(true)
    try {
      await upsertDailyPrice({ priceDate: ovDate, vehicleType: ovType, minPrice: Number(ovPrice), note: ovNote })
      f7.toast.show({ text: 'Override saved', closeTimeout: 2000 })
      setOvPrice('')
      setOvNote('')
      load(true)
    } catch (e) {
      f7.dialog.alert(e.message, 'Could not save override')
    } finally {
      setSavingOverride(false)
    }
  }

  const removeOverride = (ov) => {
    f7.dialog.confirm(
      `Delete the ${ov.vehicle_type} override for ${formatDateLong(ov.price_date)}?`,
      'Delete override',
      async () => {
        try {
          await deleteDailyPrice(ov.id)
          f7.toast.show({ text: 'Override deleted', closeTimeout: 2000 })
          load(true)
        } catch (e) {
          f7.dialog.alert(e.message, 'Could not delete')
        }
      },
    )
  }

  const PriceCard = ({ type, label, value, onChange }) => (
    <div className={`price-card price-${type}`}>
      <span className="price-ic">
        <AppIcon name={type} size={22} />
      </span>
      <div className="price-cap">{label}</div>
      <div className="price-edit">
        <span className="price-cur">{currencySymbol()}</span>
        <input type="number" inputMode="decimal" value={value} onChange={(e) => onChange(e.target.value)} />
      </div>
    </div>
  )

  return (
    <Page onPageBeforeIn={onBeforeIn} ptr onPtrRefresh={(done) => load(true).finally(done)} className="pricing-page">
      <Navbar large title="Pricing" />

      {error ? (
        <div className="notice">
          <span className="notice-icon"><AppIcon name="alert" size={24} /></span>
          <div>
            <b>Couldn’t load pricing</b>
            <div className="notice-msg">{error}</div>
          </div>
        </div>
      ) : loading ? (
        <div className="loading-block">
          <Preloader color="white" />
        </div>
      ) : (
        <div className="pricing-wrap">
          <div className="field-label">Default per-day prices</div>
          <div className="price-cards">
            <PriceCard type="car" label="Car / day" value={carPrice} onChange={setCarPrice} />
            <PriceCard type="bike" label="Bike / day" value={bikePrice} onChange={setBikePrice} />
          </div>
          <p className="field-note">
            Used to pre-fill the amount when adding an entry (staff can still adjust it).
          </p>
          <Button fill round preloader loading={savingDefaults} disabled={savingDefaults} onClick={saveDefaults}>
            Save default prices
          </Button>

          <div className="field-label">Add a date override</div>
          <div className="pick-row">
            <button
              type="button"
              className={`pick-card ${ovType === 'car' ? 'is-active' : ''}`}
              onClick={() => setOvType('car')}
            >
              <span className="pick-ic"><AppIcon name="car" size={24} /></span>
              <span className="pick-label">Car</span>
            </button>
            <button
              type="button"
              className={`pick-card ${ovType === 'bike' ? 'is-active' : ''}`}
              onClick={() => setOvType('bike')}
            >
              <span className="pick-ic"><AppIcon name="bike" size={24} /></span>
              <span className="pick-label">Bike</span>
            </button>
          </div>
          <List insetIos strongIos>
            <ListInput label="Date" type="date" value={ovDate} onInput={(e) => setOvDate(e.target.value || todayISO())} />
            <ListInput
              label={`Price (${currencySymbol()})`}
              type="number"
              inputmode="decimal"
              placeholder="0"
              value={ovPrice}
              onInput={(e) => setOvPrice(e.target.value)}
            />
            <ListInput
              label="Note"
              type="text"
              placeholder="Optional (e.g. festival)"
              value={ovNote}
              onInput={(e) => setOvNote(e.target.value)}
            />
          </List>
          <Button fill round preloader loading={savingOverride} disabled={savingOverride} onClick={addOverride}>
            Save override
          </Button>

          <div className="field-label">Current overrides</div>
          {overrides.length === 0 ? (
            <div className="empty-block">
              <span className="empty-icon"><AppIcon name="pricing" size={28} /></span>
              <p>No date overrides. Default prices apply every day.</p>
            </div>
          ) : (
            <List dividersIos mediaList className="entry-list">
              {overrides.map((ov) => (
                <ListItem
                  key={ov.id}
                  swipeout
                  title={`${ov.vehicle_type === 'car' ? 'Car' : 'Bike'} · ${formatCurrency(ov.min_price)}`}
                  subtitle={formatDateLong(ov.price_date)}
                  text={ov.note || undefined}
                >
                  <div slot="media" className={`cat-icon ${ov.vehicle_type === 'car' ? 'cat-car' : 'cat-bike'}`}>
                    <AppIcon name={ov.vehicle_type === 'car' ? 'car' : 'bike'} size={20} />
                  </div>
                  <SwipeoutActions right>
                    <SwipeoutButton color="red" onClick={() => removeOverride(ov)}>
                      Delete
                    </SwipeoutButton>
                  </SwipeoutActions>
                </ListItem>
              ))}
            </List>
          )}
          <div className="bottom-spacer" />
        </div>
      )}
    </Page>
  )
}
