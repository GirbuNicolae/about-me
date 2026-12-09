import { type Country, journey } from '../content.ts'

export const flagOf = (country: Country) => journey.find((leg) => leg.country === country)?.flag ?? ''
