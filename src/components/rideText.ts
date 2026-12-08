import { vehicles, type VehicleId } from '../content.ts'

/** How long the "New ride" toast stays up (ms). */
export const TOAST_MS = 3500

export function toastText(vehicle: VehicleId): string {
  const v = vehicles[vehicle]
  return vehicle === 'walk' ? 'Back on foot' : `New ride: ${v.model}${v.year ? ` ${v.year}` : ''}`
}
