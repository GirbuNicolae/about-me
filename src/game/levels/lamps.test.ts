import { describe, expect, it } from 'vitest'
import { journey } from '../../content.ts'
import { LAMP_SPACING, lampParts, streetLamps } from './lamps.ts'
import { buildWorld, parkingSpaces, SHELTER_OFFSET_X, SPACE_LENGTH } from './layout.ts'

const world = buildWorld(journey)

describe('street lamps', () => {
  const lamps = streetLamps(world)

  it('line both pavements of the whole road', () => {
    const near = lamps.filter((l) => l.side === 1).map((l) => l.x)
    expect(near[0]).toBeLessThan(world.stops[0].x)
    expect(near.at(-1)!).toBeGreaterThan(world.stops.at(-1)!.x - LAMP_SPACING)
    expect(lamps.some((l) => l.side === -1)).toBe(true)
    for (const l of lamps) expect(l.x).toBeLessThanOrEqual(world.road.toX)
  })

  it('stand on the lines between parking spaces on the near side, never in one', () => {
    const spaces = parkingSpaces(world)
    for (const l of lamps.filter((lamp) => lamp.side === 1)) {
      expect(Math.min(...spaces.map((s) => Math.abs(s - l.x)))).toBeCloseTo(SPACE_LENGTH / 2, 6)
    }
  })

  it('keep clear of the shelters and the kiosk on the far side', () => {
    const blocked = [...world.stops.map((s) => s.x + SHELTER_OFFSET_X), world.kiosk!.x]
    for (const l of lamps.filter((lamp) => lamp.side === -1)) for (const b of blocked) expect(Math.abs(l.x - b)).toBeGreaterThan(2)
  })

  it('have a post, an arm and a hood', () => {
    expect(lampParts(lamps[0])).toHaveLength(3)
  })
})
