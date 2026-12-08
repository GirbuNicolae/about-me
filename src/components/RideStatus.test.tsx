import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { axeViolations } from '../test/axe.ts'
import { RideStatus, RideToast } from './RideStatus.tsx'
import { changeText, TOAST_MS, toastText } from './rideText.ts'

afterEach(() => vi.useRealTimers())

describe('RideStatus', () => {
  it('names the country and the current ride in a status region', async () => {
    const { container, rerender } = render(<RideStatus country="Moldova" vehicle="walk" />)
    expect(screen.getByRole('status')).toHaveTextContent('Moldova 🇲🇩 · Ride: On foot')
    rerender(<RideStatus country="Romania" vehicle="megane-sw-2010" />)
    expect(screen.getByRole('status')).toHaveTextContent('Romania 🇷🇴 · Ride: Renault Mégane SW 2010 (dark blue estate)')
    expect(await axeViolations(container)).toEqual([])
  })
})

describe('RideToast', () => {
  it('shows nothing at first, then a short toast on each change of ride or country', () => {
    vi.useFakeTimers()
    const { container, rerender } = render(<RideToast country="Moldova" vehicle="walk" />)
    expect(container).toBeEmptyDOMElement()

    rerender(<RideToast country="Moldova" vehicle="jetta-hybrid-2013" />)
    const toast = screen.getByText('New ride: VW Jetta Hybrid 2013')
    // Screen readers get the change from RideStatus instead.
    expect(toast).toHaveAttribute('aria-hidden', 'true')

    act(() => vi.advanceTimersByTime(TOAST_MS))
    expect(container).toBeEmptyDOMElement()

    rerender(<RideToast country="Romania" vehicle="jetta-hybrid-2013" />)
    expect(screen.getByText('Welcome to Romania')).toBeInTheDocument()

    rerender(<RideToast country="Belgium" vehicle="tucson-2021" />)
    expect(screen.getByText('Welcome to Belgium · New ride: Hyundai Tucson 2021')).toBeInTheDocument()

    rerender(<RideToast country="Belgium" vehicle="walk" />)
    expect(screen.getByText('Back on foot')).toBeInTheDocument()
  })

  it('words the toast from the content', () => {
    expect(toastText('tucson-2021')).toBe('New ride: Hyundai Tucson 2021')
    expect(changeText({ country: 'Belgium' })).toBe('Welcome to Belgium')
  })
})
