import { describe, expect, it } from 'vitest'
import { PALETTE } from './levels/rooms.ts'
import { LIGHTING } from './night.ts'

/** WCAG relative luminance and contrast ratio. */
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

describe('day and night', () => {
  it('is darker at night, with the lamps, windows and car lights on', () => {
    expect(LIGHTING.light.glow).toBe(0)
    expect(LIGHTING.dark.glow).toBe(1)
    expect(LIGHTING.dark.sun.intensity).toBeLessThan(LIGHTING.light.sun.intensity)
    expect(LIGHTING.dark.hemisphere.intensity).toBeLessThan(LIGHTING.light.hemisphere.intensity)
  })

  it('is a moonlit night, not black: the sky and the floor are lifted off black', () => {
    const lum = (hex: string) => [1, 3, 5].reduce((sum, i) => sum + parseInt(hex.slice(i, i + 2), 16), 0) / 3
    expect(lum(LIGHTING.dark.sky)).toBeGreaterThan(40)
    // The floor is lit (dimly), so it is set lighter than the sky to look about as light.
    expect(lum(LIGHTING.dark.floor)).toBeGreaterThan(lum(LIGHTING.dark.sky))
    expect(LIGHTING.light.floor).toBe(LIGHTING.light.sky)
  })

  it('by day, the markers inside the buildings stand out on every floor (at least 3:1)', () => {
    // The rings stand by the walls, off the rug in the middle of the room.
    for (const [theme, { floor }] of Object.entries(PALETTE)) {
      expect(contrast(LIGHTING.light.marker, floor), theme).toBeGreaterThanOrEqual(3)
    }
  })
})
