import { useEffect, useState } from 'react'
import { Page, Navbar, NavRight, Link, List, ListInput, Button, Preloader, f7 } from 'framework7-react'
import AppIcon from '../components/AppIcon.jsx'
import { getEntry, getEffectivePrice, createEntry, updateEntry } from '../lib/api.js'
import { currencySymbol, formatNumber } from '../lib/money.js'
import { todayISO } from '../lib/dates.js'

export default function EntryFormPage(props) {
  const entryId = props.f7route?.params?.id || null
  const isEdit = Boolean(entryId)
  const router = props.f7router
  const initialVehicle = props.f7route?.params?.vehicle === 'bike' ? 'bike' : 'car'

  const [vehicleType, setVehicleType] = useState(initialVehicle)
  const [paymentType, setPaymentType] = useState('cash')
  const [entryDate, setEntryDate] = useState(todayISO())
  const [plateNumber, setPlateNumber] = useState('')
  const [notes, setNotes] = useState('')

  // The amount is FIXED — always the configured price for this vehicle + date.
  const [price, setPrice] = useState(0)
  const [priceReady, setPriceReady] = useState(false)
  const [loadingEntry, setLoadingEntry] = useState(isEdit)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!isEdit) return
    let active = true
    setLoadingEntry(true)
    getEntry(entryId)
      .then((e) => {
        if (!active || !e) return
        setVehicleType(e.vehicle_type)
        setPaymentType(e.payment_type)
        setEntryDate(e.entry_date)
        setPlateNumber(e.plate_number || '')
        setNotes(e.notes || '')
      })
      .catch((err) => f7.dialog.alert(err.message, 'Could not load entry'))
      .finally(() => active && setLoadingEntry(false))
    return () => {
      active = false
    }
  }, [entryId, isEdit])

  // Price is derived from Pricing settings (default, or a date override).
  useEffect(() => {
    let active = true
    setPriceReady(false)
    getEffectivePrice(entryDate, vehicleType)
      .then((p) => {
        if (!active) return
        setPrice(Number(p) || 0)
        setPriceReady(true)
      })
      .catch(() => active && setPriceReady(true))
    return () => {
      active = false
    }
  }, [entryDate, vehicleType])

  const resetForm = () => {
    setVehicleType('car')
    setPaymentType('cash')
    setEntryDate(todayISO())
    setPlateNumber('')
    setNotes('')
  }

  const save = async () => {
    setSaving(true)
    try {
      const payload = { entryDate, vehicleType, paymentType, amount: price, plateNumber, notes }
      if (isEdit) {
        const res = await updateEntry(entryId, payload)
        f7.toast.show({ text: `Entry #${res.serial_no} updated`, closeTimeout: 2000 })
        if (router) router.back()
      } else {
        const res = await createEntry(payload)
        f7.toast.show({
          text: `Saved — serial #${res.serial_no}`,
          closeTimeout: 2500,
          icon: '<i class="f7-icons">checkmark_alt_circle_fill</i>',
        })
        resetForm()
      }
    } catch (e) {
      f7.dialog.alert(e.message, 'Could not save')
    } finally {
      setSaving(false)
    }
  }

  const VehiclePick = ({ type, label }) => (
    <button
      type="button"
      className={`pick-card ${vehicleType === type ? 'is-active' : ''}`}
      onClick={() => setVehicleType(type)}
    >
      <span className="pick-ic">
        <AppIcon name={type} size={26} />
      </span>
      <span className="pick-label">{label}</span>
    </button>
  )
  const PayPick = ({ type, label, icon }) => (
    <button
      type="button"
      className={`pick-card ${paymentType === type ? 'is-active' : ''}`}
      onClick={() => setPaymentType(type)}
    >
      <span className="pick-ic">
        <AppIcon name={icon} size={24} />
      </span>
      <span className="pick-label">{label}</span>
    </button>
  )

  return (
    <Page className="form-page">
      <Navbar large title={isEdit ? 'Edit entry' : 'Add entry'} backLink={isEdit ? 'Back' : undefined}>
        {!isEdit ? (
          <NavRight>
            <Link onClick={resetForm} aria-label="Reset">
              <AppIcon name="refresh" size={20} />
            </Link>
          </NavRight>
        ) : null}
      </Navbar>

      {loadingEntry ? (
        <div className="loading-block">
          <Preloader color="white" />
        </div>
      ) : (
        <div className="form-wrap">
          <div className="field-label">Vehicle</div>
          <div className="pick-row">
            <VehiclePick type="car" label="Car" />
            <VehiclePick type="bike" label="Bike" />
          </div>

          <div className="field-label">Payment</div>
          <div className="pick-row">
            <PayPick type="cash" label="Cash" icon="cash" />
            <PayPick type="online" label="Online" icon="online" />
          </div>

          <div className="field-label">Amount</div>
          <div className="amount-card">
            <div className="amount-fixed">
              <span className="amount-cur">{currencySymbol()}</span>
              <span className="amount-big">{formatNumber(price)}</span>
            </div>
            <div className="price-hint">
              <AppIcon name="pricing" size={16} />
              <span>
                Fixed {vehicleType === 'car' ? 'car' : 'bike'} price for this date · set in Pricing
              </span>
            </div>
          </div>

          <div className="field-label">Details</div>
          <List insetIos strongIos>
            <ListInput
              label="Date"
              type="date"
              value={entryDate}
              onInput={(e) => setEntryDate(e.target.value || todayISO())}
            />
            <ListInput
              label="Plate number"
              type="text"
              placeholder="Optional"
              value={plateNumber}
              onInput={(e) => setPlateNumber(e.target.value)}
              autocapitalize="characters"
            />
            <ListInput
              label="Notes"
              type="textarea"
              placeholder="Optional"
              value={notes}
              onInput={(e) => setNotes(e.target.value)}
              resizable
            />
          </List>

          <div className="form-actions">
            <Button large fill round preloader loading={saving} disabled={saving || !priceReady} onClick={save}>
              {isEdit ? 'Save changes' : 'Save entry'}
            </Button>
          </div>
          <div className="bottom-spacer" />
        </div>
      )}
    </Page>
  )
}
