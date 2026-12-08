import { useEffect, useRef, useState } from 'react'
import type { Country } from '../content.ts'
import { flagOf, TOAST_MS, welcomeText } from './countryText.ts'

/** The country you are in, as text. A status region, so screen readers hear each border crossing. */
export function CountryStatus({ country }: { country: Country }) {
  return (
    <output className="country-status">
      <span className="country-status-label">{country}</span> <span aria-hidden="true">{flagOf(country)}</span>
    </output>
  )
}

/**
 * A short visual "Welcome to …" toast when you cross a border (not on first render). Hidden from screen readers:
 * CountryStatus already announces the change.
 */
export function CountryToast({ country }: { country: Country }) {
  const [shown, setShown] = useState<Country | null>(null)
  const previous = useRef(country)

  useEffect(() => {
    if (previous.current === country) return
    previous.current = country
    setShown(country)
    const timer = setTimeout(() => setShown(null), TOAST_MS)
    return () => clearTimeout(timer)
  }, [country])

  if (!shown) return null
  return (
    <p className="country-toast" aria-hidden="true" key={shown}>
      {welcomeText(shown)}
    </p>
  )
}
