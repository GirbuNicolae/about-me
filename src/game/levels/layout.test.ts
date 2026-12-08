import { describe, expect, it } from 'vitest'
import { journey } from '../../content.ts'
import { JUMP_HEIGHT, WALK_SPEED } from '../physics.ts'
import { DRIVE_SPEED } from '../driving.ts'
import { carShapes } from '../vehicles/shapes.ts'
import { playableSegments } from './built.ts'
import {
  arrivalPoint,
  BORDER_SPACING,
  buildWorld,
  CHANGE_OFFSET,
  CHECKPOINT_REACH,
  checkpointAt,
  countryAt,
  ROAD,
  roadBox,
  roadWalls,
  STOP_REACH,
  STOP_SPACING,
  vehicleAt,
  WALL_HEIGHT,
} from './layout.ts'

const world = buildWorld(journey)
const segments = journey.flatMap((leg) => leg.segments)

describe('the road', () => {
  it('is one straight road from before the first stop to after the last, with its top at y = 0', () => {
    const { position, size } = roadBox(world)
    expect(position[0] - size[0] / 2).toBeLessThan(world.stops[0].x)
    expect(position[0] + size[0] / 2).toBeGreaterThan(world.stops.at(-1)!.x)
    expect(position[1] + size[1] / 2).toBe(0)
    for (const shape of Object.values(carShapes)) expect(shape.width).toBeLessThan(ROAD.width / 2)
  })

  it('is walled along both kerbs and across both ends, well above the highest jump', () => {
    const walls = roadWalls(world)
    expect(walls).toHaveLength(4)
    expect(WALL_HEIGHT).toBeGreaterThan(JUMP_HEIGHT + 2)
    for (const wall of walls) expect(wall.halfExtents[1] * 2).toBe(WALL_HEIGHT)
  })

  it('spawns the player on the road just before the first stop', () => {
    expect(world.spawn[0]).toBeLessThan(world.stops[0].x)
    expect(world.spawn[0]).toBeGreaterThan(world.road.fromX)
    expect(world.spawn[1]).toBeGreaterThan(0)
  })

  it('is short: driving the whole road takes well under half a minute', () => {
    const length = world.road.toX - world.road.fromX
    expect(length / DRIVE_SPEED).toBeLessThan(20)
    // The walk to the first car is a few seconds.
    expect((world.vehicleChanges[0].x - world.spawn[0]) / WALK_SPEED).toBeLessThan(6)
  })
})

describe('bus stops', () => {
  it('has a stop for every checkpoint, in travel order, finishing on Contact', () => {
    expect(world.stops.map((s) => s.segmentId)).toEqual(segments.map((s) => s.id))
    expect(world.stops.map((s) => s.label)).toEqual(segments.map((s) => s.label))
    expect(segments.at(-1)!.kind).toBe('contact')
    expect(playableSegments.map((s) => s.id)).toEqual(world.stops.map((s) => s.segmentId))
  })

  it('spaces the stops evenly within a country, and further apart across a border', () => {
    world.stops.slice(1).forEach((stop, i) => {
      const gap = stop.x - world.stops[i].x
      expect(gap).toBe(stop.country === world.stops[i].country ? STOP_SPACING : BORDER_SPACING)
    })
    expect(STOP_REACH * 2).toBeLessThan(STOP_SPACING)
  })

  it('finds the stop the player is at, and none in between', () => {
    const [a, b] = world.stops
    expect(checkpointAt(world, [a.x, 1, 0])).toBe(a.segmentId)
    expect(checkpointAt(world, [b.x + STOP_REACH - 0.1, 0.9, 2])).toBe(b.segmentId)
    expect(checkpointAt(world, [(a.x + b.x) / 2, 1, 0])).toBeNull()
    expect(checkpointAt(world, [a.x, CHECKPOINT_REACH + 1, 0])).toBeNull()
  })

  it('fast-travels onto the chosen stop, where its checkpoint is active', () => {
    for (const stop of world.stops) expect(checkpointAt(world, arrivalPoint(world, stop.segmentId)!)).toBe(stop.segmentId)
    expect(arrivalPoint(world, 'nowhere')).toBeUndefined()
  })
})

describe('vehicle changes', () => {
  it('changes the vehicle just before every stop where the journey does, across borders too', () => {
    const expected = segments.flatMap((s, i) => (i > 0 && s.vehicle !== segments[i - 1].vehicle ? [[s.id, segments[i - 1].vehicle, s.vehicle]] : []))
    expect(world.vehicleChanges.map((c) => [c.segmentId, c.previous, c.vehicle])).toEqual(expected)
    for (const change of world.vehicleChanges) {
      const stop = world.stops.find((s) => s.segmentId === change.segmentId)!
      expect(stop.x - change.x).toBe(CHANGE_OFFSET)
    }
  })

  it('swaps as you pass the change point, both ways, and gives fast travellers the stop\'s vehicle', () => {
    for (const change of world.vehicleChanges) {
      expect(vehicleAt(world, change.x - 0.1)).toBe(change.previous)
      expect(vehicleAt(world, change.x + 0.1)).toBe(change.vehicle)
    }
    for (const stop of world.stops) expect(vehicleAt(world, arrivalPoint(world, stop.segmentId)![0])).toBe(stop.vehicle)
    expect(vehicleAt(world, world.spawn[0])).toBe('walk')
  })

  it('has every car of the journey on the road', () => {
    const cars = new Set(world.stops.map((s) => s.vehicle).filter((v) => v !== 'walk'))
    expect([...cars].sort()).toEqual(Object.keys(carShapes).sort())
  })
})

describe('countries', () => {
  it('puts a border halfway between countries, and knows the country on both sides', () => {
    expect(world.borders.map((b) => [b.previous, b.country])).toEqual(journey.slice(1).map((leg, i) => [journey[i].country, leg.country]))
    expect(countryAt(world, world.spawn[0])).toBe(journey[0].country)
    for (const border of world.borders) {
      expect(countryAt(world, border.x - 0.1)).toBe(border.previous)
      expect(countryAt(world, border.x + 0.1)).toBe(border.country)
    }
    for (const stop of world.stops) expect(countryAt(world, stop.x)).toBe(stop.country)
  })

  it('gives each country its own land along the road, with water under the road at the borders', () => {
    expect(world.verges.map((v) => v.country)).toEqual(journey.map((l) => l.country))
    for (const border of world.borders) {
      for (const verge of world.verges) expect(border.x < verge.fromX || border.x > verge.toX).toBe(true)
    }
  })

  it('has flag colours for every country', () => {
    for (const leg of journey) expect(leg.flagColours.every((c) => /^#[0-9a-f]{6}$/i.test(c))).toBe(true)
  })
})
