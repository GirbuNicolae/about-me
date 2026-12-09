import { describe, expect, it } from 'vitest'
import { journey } from '../../content.ts'
import { BODY_HEIGHT, doorPoint, interiorOrigin, WALK_IN_SPEED, walkInAt, walkInTime } from './interior.ts'
import { BUILDING_FRONT_Z, buildWorld, type Vec3 } from './layout.ts'

const level = buildWorld(journey)
// A stop with a building of its own, so its door is in line with it
const stop = level.stops.find((s) => s.doorX === s.x && level.stops.every((o) => o === s || o.doorX !== s.x))!

describe('the walk into a building', () => {
  it('ends in the doorway, behind the front of the building, in line with the stop', () => {
    const [x, y, z] = doorPoint(stop)
    expect(x).toBe(stop.x)
    expect(y).toBe(BODY_HEIGHT)
    expect(z).toBeLessThan(BUILDING_FRONT_Z)
  })

  it('goes straight there at walking pace, facing the door', () => {
    const from: Vec3 = [stop.x - 2, BODY_HEIGHT, 0]
    const to = doorPoint(stop)
    const total = walkInTime(from, to)
    expect(total).toBeCloseTo(Math.hypot(2, to[2]) / WALK_IN_SPEED, 5)
    expect(walkInAt(from, to, 0).position).toEqual(from)
    expect(walkInAt(from, to, total / 2).position[0]).toBeCloseTo(stop.x - 1, 5)
    expect(walkInAt(from, to, total + 5).position).toEqual(to)
    // Heading towards -z (the building) and a little +x.
    const heading = walkInAt(from, to, 0).heading
    expect(Math.sin(heading)).toBeGreaterThan(0)
    expect(Math.cos(heading)).toBeLessThan(0)
  })

  it('arrives at once when already at the door', () => {
    const at = doorPoint(stop)
    expect(walkInTime(at, at)).toBe(0)
    expect(walkInAt(at, at, 0).position).toEqual(at)
  })
})

describe('the room', () => {
  it('is far from the road', () => {
    expect(interiorOrigin(level)[0]).toBeLessThan(level.road.fromX - 200)
  })
})
