import { describe, expect, it } from 'vitest'
import { journey } from '../../content.ts'
import { BODY_HEIGHT, doorPoint, FADE_TIME, interiorOrigin, MAX_WALK_IN, walkInAt, walkInRoute, walkInTime } from './interior.ts'
import { BUILDING_FRONT_Z, buildWorld, type Vec3, WALK_Z } from './layout.ts'

const level = buildWorld(journey)

describe('the room', () => {
  it('is far from the road', () => {
    expect(interiorOrigin(level)[0]).toBeLessThan(level.road.fromX - 200)
  })

  it('is a quick fade away', () => {
    expect(FADE_TIME).toBeLessThanOrEqual(0.3)
  })
})

describe('the quick walk in', () => {
  const stop = level.stops[1]
  const from: Vec3 = [stop.x - 3, BODY_HEIGHT, WALK_Z]
  const route = walkInRoute(from, stop)

  it('goes to the foot of the path, then up it to the doorway', () => {
    expect(route[0]).toEqual(from)
    expect(route[1][0]).toBe(stop.doorX)
    expect(route.at(-1)).toEqual(doorPoint(stop))
    expect(doorPoint(stop)[2]).toBeLessThan(BUILDING_FRONT_Z)
  })

  it('is quick, and moves along the way at an even pace', () => {
    const total = walkInTime(route)
    expect(total).toBeGreaterThan(0)
    expect(total).toBeLessThanOrEqual(MAX_WALK_IN)
    expect(walkInAt(route, 0).position).toEqual(from)
    expect(walkInAt(route, total + 1).position).toEqual(doorPoint(stop))
    // Facing +x first (along the pavement), then up the path (-z).
    expect(Math.sin(walkInAt(route, 0).heading)).toBeGreaterThan(0.9)
    expect(Math.cos(walkInAt(route, total * 0.99).heading)).toBeLessThan(-0.9)
  })

  it('arrives at once when already in the doorway', () => {
    const at = walkInRoute(doorPoint(stop), stop)
    expect(walkInTime(at)).toBe(0)
    expect(walkInAt(at, 0).position).toEqual(doorPoint(stop))
  })
})
