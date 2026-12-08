import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { axeViolations } from '../test/axe.ts'
import { RideStatus, RideToast } from './RideStatus.tsx'
import { TOAST_MS, toastText } from './rideText.ts'

afterEach(() => vi.useRealTimers())

describe('RideStatus', () => {
  it('names the current ride in a status region', async () => {
    const { container, rerender } = render(<RideStatus vehicle="walk" />)
    expect(screen.getByRole('status')).toHaveTextContent('Ride: On foot')
    rerender(<RideStatus vehicle="polo-2010" />)
    expect(screen.getByRole('status')).toHaveTextContent('Ride: VW Polo 2010 (grey hatchback, facelift)')
    expect(await axeViolations(container)).toEqual([])
  })
})

describe('RideToast', () => {
  it('shows nothing at first, then a short toast on each change of ride', () => {
    vi.useFakeTimers()
    const { container, rerender } = render(<RideToast vehicle="walk" />)
    expect(container).toBeEmptyDOMElement()

    rerender(<RideToast vehicle="jetta-hybrid-2013" />)
    const toast = screen.getByText('New ride: VW Jetta Hybrid 2013')
    // Screen readers get the change from RideStatus instead.
    expect(toast).toHaveAttribute('aria-hidden', 'true')

    act(() => vi.advanceTimersByTime(TOAST_MS))
    expect(container).toBeEmptyDOMElement()

    rerender(<RideToast vehicle="walk" />)
    expect(screen.getByText('Back on foot')).toBeInTheDocument()
  })

  it('words the toast from the content', () => {
    expect(toastText('tucson-2021')).toBe('New ride: Hyundai Tucson 2021')
  })
})
