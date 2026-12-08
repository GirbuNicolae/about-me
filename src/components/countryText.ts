import { type Country, journey } from '../content.ts'

/** How long the "Welcome to" toast stays up (ms). */
export const TOAST_MS = 3500

export const welcomeText = (country: Country) => `Welcome to ${country}`

export const flagOf = (country: Country) => journey.find((leg) => leg.country === country)?.flag ?? ''
