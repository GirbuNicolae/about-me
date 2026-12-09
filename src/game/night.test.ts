import { describe, expect, it } from 'vitest'
import { LIGHTING } from './night.ts'

describe('day and night', () => {
  it('is darker at night, with the lamps, windows and car lights on', () => {
    expect(LIGHTING.light.glow).toBe(0)
    expect(LIGHTING.dark.glow).toBe(1)
    expect(LIGHTING.dark.sun.intensity).toBeLessThan(LIGHTING.light.sun.intensity)
    expect(LIGHTING.dark.hemisphere.intensity).toBeLessThan(LIGHTING.light.hemisphere.intensity)
  })
})
