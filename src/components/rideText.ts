import { type Country, journey, vehicles, type VehicleId } from '../content.ts'

/** How long the "New ride" / "Welcome to" toast stays up (ms). */
export const TOAST_MS = 3500

export function toastText(vehicle: VehicleId): string {
  const v = vehicles[vehicle]
  return vehicle === 'walk' ? 'Back on foot' : `New ride: ${v.model}${v.year ? ` ${v.year}` : ''}`
}

export const welcomeText = (country: Country) => `Welcome to ${country}`

export const flagOf = (country: Country) => journey.find((leg) => leg.country === country)?.flag ?? ''

/** The toast for what changed: a new country, a new ride, or both (fast travel can do both at once). */
export function changeText(change: { country?: Country; vehicle?: VehicleId }): string {
  return [change.country && welcomeText(change.country), change.vehicle && toastText(change.vehicle)]
    .filter(Boolean)
    .join(' · ')
}
