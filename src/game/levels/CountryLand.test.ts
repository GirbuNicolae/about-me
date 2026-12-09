import { describe, expect, it } from 'vitest'
import { journey } from '../../content.ts'
import { COUNTRY_MARGIN, countryOutline } from './countryShapes.ts'
import { buildWorld } from './layout.ts'

describe('country-shaped land', () => {
  const level = buildWorld(journey)
  const outlines = level.verges.map((verge) => ({ verge, xs: countryOutline(verge).map(([x]) => x) }))

  it("spans each country's stretch of road, and no more than its margin past either end", () => {
    for (const { verge, xs } of outlines) {
      expect(Math.min(...xs)).toBeCloseTo(verge.fromX - COUNTRY_MARGIN, 5)
      expect(Math.max(...xs)).toBeCloseTo(verge.toX + COUNTRY_MARGIN, 5)
    }
  })

  it('leaves water between neighbouring countries, where the bridges are', () => {
    for (let i = 0; i + 1 < outlines.length; i++) {
      expect(Math.max(...outlines[i].xs)).toBeLessThan(Math.min(...outlines[i + 1].xs))
    }
  })
})
