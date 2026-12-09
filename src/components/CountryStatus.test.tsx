import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { axeViolations } from '../test/axe.ts'
import { CountryStatus } from './CountryStatus.tsx'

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
