import type { Country } from '../content.ts'
import { flagOf } from './countryText.ts'

/** The country you are in, as text. A status region, so screen readers hear each border crossing. */
export function CountryStatus({ country }: { country: Country }) {
  return (
    <output className="country-status">
      <span className="country-status-label">{country}</span> <span aria-hidden="true">{flagOf(country)}</span>
    </output>
  )
}
