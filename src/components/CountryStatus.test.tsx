import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { axeViolations } from '../test/axe.ts'
import { CountryStatus, CountryToast } from './CountryStatus.tsx'
import { TOAST_MS, welcomeText } from './countryText.ts'

afterEach(() => vi.useRealTimers())

describe('CountryStatus', () => {
  it('names the current country in a status region', async () => {
    const { container, rerender } = render(<CountryStatus country="Moldova" />)
    expect(screen.getByRole('status')).toHaveTextContent('Moldova 🇲🇩')
    rerender(<CountryStatus country="Romania" />)
    expect(screen.getByRole('status')).toHaveTextContent('Romania 🇷🇴')
    expect(await axeViolations(container)).toEqual([])
  })
})

describe('CountryToast', () => {
  it('shows nothing at first, then a short welcome on each border crossing', () => {
    vi.useFakeTimers()
    const { container, rerender } = render(<CountryToast country="Moldova" />)
    expect(container).toBeEmptyDOMElement()

    rerender(<CountryToast country="Romania" />)
    const toast = screen.getByText('Welcome to Romania')
    // Screen readers get the change from CountryStatus instead.
    expect(toast).toHaveAttribute('aria-hidden', 'true')

    act(() => vi.advanceTimersByTime(TOAST_MS))
    expect(container).toBeEmptyDOMElement()

    rerender(<CountryToast country="Belgium" />)
    expect(screen.getByText(welcomeText('Belgium'))).toBeInTheDocument()
  })
})
