import { useEffect, useRef, useState } from 'react'
import { vehicles, type VehicleId } from '../content.ts'
import { TOAST_MS, toastText } from './rideText.ts'
import { vehicleName } from './vehicleName.ts'

/** The current ride, as text. A status region, so screen readers hear each change of car. */
export function RideStatus({ vehicle }: { vehicle: VehicleId }) {
  return (
    <output className="ride-status">
      <span className="ride-status-label">Ride:</span> {vehicleName(vehicles[vehicle])}
    </output>
  )
}

/**
 * A short visual toast when the ride changes (not on first render). Hidden from screen readers:
 * RideStatus already announces the change.
 */
export function RideToast({ vehicle }: { vehicle: VehicleId }) {
  const [shown, setShown] = useState<VehicleId | null>(null)
  const previous = useRef(vehicle)

  useEffect(() => {
    if (previous.current === vehicle) return
    previous.current = vehicle
    setShown(vehicle)
    const timer = setTimeout(() => setShown(null), TOAST_MS)
    return () => clearTimeout(timer)
  }, [vehicle])

  if (!shown) return null
  return (
    <p className="ride-toast" aria-hidden="true" key={shown}>
      {toastText(shown)}
    </p>
  )
}
