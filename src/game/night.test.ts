import { describe, expect, it } from 'vitest'
import { LIGHTING } from './night.ts'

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
})
