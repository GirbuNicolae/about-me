import { describe, expect, it } from 'vitest'
import { BEAM_U, BEAM_V, beamAlpha, beamPixels } from './beam.ts'

describe('the light beam', () => {
  it('is brightest at the lamp and fades out to nothing at the far end', () => {
    expect(beamAlpha(0.5, 1)).toBeCloseTo(1, 6)
    expect(beamAlpha(0.5, 0.5)).toBeLessThan(beamAlpha(0.5, 0.9))
    expect(beamAlpha(0.5, 0)).toBe(0)
  })

  it('fades towards its sides, with no hard edge', () => {
    expect(beamAlpha(0.6, 0.8)).toBeLessThan(beamAlpha(0.5, 0.8))
    expect(beamAlpha(0, 0.9)).toBe(0)
    expect(beamAlpha(1, 0.9)).toBe(0)
  })

  it('is a white texture with the brightness in its alpha', () => {
    const pixels = beamPixels()
    expect(pixels).toHaveLength(BEAM_U * BEAM_V * 4)
    expect(pixels[0]).toBe(255)
    expect(Math.max(...pixels.filter((_, i) => i % 4 === 3))).toBeGreaterThan(200)
  })
})
