import { useEffect, useRef, useState } from 'react'
import { type Country, vehicles, type VehicleId } from '../content.ts'
import { changeText, flagOf, TOAST_MS } from './rideText.ts'
import { vehicleName } from './vehicleName.ts'

/** Where you are and what you ride, as text. A status region, so screen readers hear each change. */
export function RideStatus({ country, vehicle }: { country: Country; vehicle: VehicleId }) {
  return (
    <output className="ride-status">
      <span className="ride-status-label">{country}</span> <span aria-hidden="true">{flagOf(country)}</span> ·{' '}
      <span className="ride-status-label">Ride:</span> {vehicleName(vehicles[vehicle])}
    </output>
  )
}

/**
 * A short visual toast when the country or the ride changes (not on first render). Hidden from screen
 * readers: RideStatus already announces the change.
 */
export function RideToast({ country, vehicle }: { country: Country; vehicle: VehicleId }) {
  const [message, setMessage] = useState<string | null>(null)
  const previous = useRef({ country, vehicle })

  useEffect(() => {
    const before = previous.current
    if (before.country === country && before.vehicle === vehicle) return
    previous.current = { country, vehicle }
    setMessage(
      changeText({
        country: before.country !== country ? country : undefined,
        vehicle: before.vehicle !== vehicle ? vehicle : undefined,
      }),
    )
    const timer = setTimeout(() => setMessage(null), TOAST_MS)
    return () => clearTimeout(timer)
  }, [country, vehicle])

  if (!message) return null
  return (
    <p className="ride-toast" aria-hidden="true" key={message}>
      {message}
    </p>
  )
}
