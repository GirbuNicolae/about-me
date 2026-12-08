import { describe, expect, it } from 'vitest'
import { currentMonth, duration, formatMonth, formatRange, safeDuration } from './dates.ts'

describe('dates', () => {
  it('formats a month', () => {
    expect(formatMonth('2021-10')).toBe('Oct 2021')
    expect(formatMonth('2017-04')).toBe('Apr 2017')
  })

  it('formats a range, with Present when there is no end', () => {
    expect(formatRange('2021-10', '2025-10')).toBe('Oct 2021 – Oct 2025')
    expect(formatRange('2026-01')).toBe('Jan 2026 – Present')
  })

  it('counts durations like LinkedIn (both months included)', () => {
    expect(duration('2021-10', '2025-10')).toBe('4 yrs 1 mo')
    expect(duration('2020-09', '2021-02')).toBe('6 mos')
    expect(duration('2025-09', '2026-11')).toBe('1 yr 3 mos')
    expect(duration('2026-01', '2026-12')).toBe('1 yr')
  })

  it('returns the current month', () => {
    expect(currentMonth(new Date(2026, 11, 8))).toBe('2026-12')
  })

  it('never throws when rendering a duration', () => {
    expect(safeDuration('2026-01', '2025-06')).toBe('')
    expect(safeDuration('2021-10', '2025-10')).toBe('4 yrs 1 mo')
  })

  it('rejects bad input', () => {
    expect(() => formatMonth('2021-13')).toThrow()
    expect(() => formatMonth('Oct 2021')).toThrow()
    expect(() => duration('2025-10', '2021-10')).toThrow()
  })
})
