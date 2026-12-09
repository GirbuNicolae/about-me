import { describe, expect, it } from 'vitest'
import { journey } from '../../content.ts'
import { WALK_SPEED } from '../physics.ts'
import { DRIVE_SPEED } from '../driving.ts'
import { carShapes } from '../vehicles/shapes.ts'
import { playableSegments } from './built.ts'
import {
  buildingSites,
  ROAD_AHEAD,
  ROAD_BEHIND,
  PROMPT_HEIGHT,
  promptAnchorPoint,
  arrivalPoint,
  ASK_KIOSK_ID,
  BORDER_SPACING,
  buildingPosition,
  buildWorld,
  CHANGE_OFFSET,
  LEAVE_OFFSET,
  CHECKPOINT_REACH,
  checkpointAt,
  KIOSK_REACH,
  countryAt,
  journeyFraction,
  ROAD,
  roadBox,
  roadWalls,
  parkings,
  CROSSING_OFFSET,
  walkable,
  WALK_Z,
  parkingAt,
  PARKED_Z,
  doorPaths,
  SHELTER_Z,
  BUILDING_FRONT_Z,
  stopAccent,
  STOP_REACH,
  STOP_SPACING,
  stepAt,
  vehicleAt,
  VERGE_HALF_DEPTH,
  WALL_HEIGHT,
} from './layout.ts'
import { BUILDING_SCALE, BUILDING_SITE, buildingGeometry } from './buildings.ts'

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

  it('is walled along the near kerb, the back of the far pavement (open at each door) and both ends, taller than the player', () => {
    const walls = roadWalls(world)
    const doors = doorPaths(world).length
    // Near wall, far wall in doors + 1 pieces, two ends, and three walls around each door's path.
    expect(walls).toHaveLength(1 + doors + 1 + 2 + 3 * doors)
    expect(WALL_HEIGHT).toBeGreaterThan(2)
    for (const wall of walls) expect(wall.halfExtents[1] * 2).toBe(WALL_HEIGHT)
  })

  it('comes from before the start, drawn but closed: the start wall stands at the roadblock', () => {
    expect(world.behind.toX).toBe(world.road.fromX)
    expect(world.behind.toX - world.behind.fromX).toBe(ROAD_BEHIND)
    const drawn = roadBox(world, true)
    expect(drawn.position[0] - drawn.size[0] / 2).toBe(world.behind.fromX)
    const startWall = roadWalls(world).reduce((a, b) => (a.position[0] < b.position[0] ? a : b))
    expect(startWall.position[0] - startWall.halfExtents[0]).toBeCloseTo(world.road.fromX, 5)
    // The first country's land goes back beside it.
    expect(world.verges[0].fromX).toBe(world.behind.fromX)
  })

  it('goes on past the finish, drawn but closed: the end wall stands where the road works start', () => {
    expect(world.ahead.fromX).toBe(world.road.toX)
    expect(world.ahead.toX - world.ahead.fromX).toBe(ROAD_AHEAD)
    const drawn = roadBox(world, true)
    expect(drawn.position[0] + drawn.size[0] / 2).toBe(world.ahead.toX)
    const endWall = roadWalls(world).reduce((a, b) => (a.position[0] > b.position[0] ? a : b))
    expect(endWall.position[0] + endWall.halfExtents[0]).toBeCloseTo(world.road.toX, 5)
    // The last country's land goes on beside it.
    expect(world.verges.at(-1)!.toX).toBe(world.ahead.toX)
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
    expect((world.vehicleChanges[0].x - world.spawn[0]) / WALK_SPEED).toBeLessThan(8)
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
    const [a, b, c] = world.stops
    expect(checkpointAt(world, [a.x, 1, 0])).toBe(a.segmentId)
    expect(checkpointAt(world, [b.x + STOP_REACH - 0.1, 0.9, 2])).toBe(b.segmentId)
    // (Halfway between the first two is the kiosk, see below.)
    expect(checkpointAt(world, [(b.x + c.x) / 2, 1, 0])).toBeNull()
    expect(checkpointAt(world, [a.x, CHECKPOINT_REACH + 1, 0])).toBeNull()
  })

  it('fast-travels onto the chosen stop, where its checkpoint is active', () => {
    for (const stop of world.stops) expect(checkpointAt(world, arrivalPoint(world, stop.segmentId)!)).toBe(stop.segmentId)
    expect(arrivalPoint(world, 'nowhere')).toBeUndefined()
  })
})

describe('vehicle changes', () => {
  it('changes the vehicle just before every stop where the journey does, and just after a country left in another', () => {
    const expected: [string, string, string][] = []
    let previous = segments[0].vehicle
    journey.forEach((leg, i) => {
      for (const s of leg.segments) {
        if (s.vehicle !== previous) expected.push([s.id, previous, s.vehicle])
        previous = s.vehicle
      }
      const next = journey[i + 1]
      if (leg.leaveIn && next && leg.leaveIn.vehicle !== previous) {
        expected.push([next.segments[0].id, previous, leg.leaveIn.vehicle])
        previous = leg.leaveIn.vehicle
      }
    })
    expect(world.vehicleChanges.map((c) => [c.segmentId, c.previous, c.vehicle])).toEqual(expected)
    for (const change of world.vehicleChanges) {
      // Either just before the stop it is for, or just after the last stop of the country being left.
      const stop = world.stops.find((s) => s.segmentId === change.segmentId)!
      const passed = world.stops.findLast((s) => s.x < change.x)!
      expect(stop.x - change.x === CHANGE_OFFSET || change.x - passed.x === LEAVE_OFFSET).toBe(true)
    }
  })

  it('leaves Romania in the Tucson, right after its last stop', () => {
    const last = world.stops.findLast((s) => s.country === 'Romania')!
    expect(vehicleAt(world, last.x + LEAVE_OFFSET + 0.1)).toBe('tucson-2021')
    expect(vehicleAt(world, last.x)).toBe('ct200h-2012')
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

describe('the buildings behind the stops', () => {
  /** A stop's building in world space: [minX, maxX, minZ, maxZ, minY]. */
  const extent = (i: number) => {
    const stop = world.stops[i]
    const box = buildingGeometry(stop.building, { seed: stop.company, flag: stop.flag, accent: stopAccent(stop) }).boundingBox!
    const [x, y, z] = buildingPosition(stop, BUILDING_SITE.depth)
    const k = BUILDING_SCALE
    return { minX: x + k * box.min.x, maxX: x + k * box.max.x, minZ: z + k * box.min.z, maxZ: z + k * box.max.z, minY: y + k * box.min.y }
  }

  it('gives every stop the building set for it in content.ts', () => {
    expect(world.stops.map((s) => s.building)).toEqual(segments.map((s) => s.building))
  })

  it('stands each building behind its shelter, on the floor, without touching the next one', () => {
    world.stops.forEach((stop, i) => {
      const e = extent(i)
      expect(e.maxZ, stop.segmentId).toBeLessThan(SHELTER_Z - 0.7) // the shelter's back
      expect(e.minZ, stop.segmentId).toBeGreaterThan(-VERGE_HALF_DEPTH)
      expect(e.minY, stop.segmentId).toBeCloseTo(0, 5) // stands on the floor, level with the road's top
      const verge = world.verges.find((v) => v.country === stop.country)!
      expect(e.minX, stop.segmentId).toBeGreaterThanOrEqual(verge.fromX)
      expect(e.maxX, stop.segmentId).toBeLessThanOrEqual(verge.toX)
      if (i > 0) expect(e.minX, stop.segmentId).toBeGreaterThan(extent(i - 1).maxX + 1)
    })
  })

  it('gives every stop a building of its own, all small and about the same size', () => {
    expect(buildingSites(world).every((site) => site.stops.length === 1)).toBe(true)
    for (const stop of world.stops) expect(stop.building.floors ?? 2, stop.segmentId).toBeLessThanOrEqual(3)
  })
})

describe('the Ask me kiosk', () => {
  const [a, b] = world.stops
  const kiosk = world.kiosk!

  it('stands halfway between the first two stops, so you pass it right after the start', () => {
    expect(kiosk.x).toBe((a.x + b.x) / 2)
    expect(KIOSK_REACH).toBeGreaterThan(1)
  })

  it('is what you are at between the two stops, and never takes over a stop', () => {
    expect(checkpointAt(world, [kiosk.x, 1, 0])).toBe(ASK_KIOSK_ID)
    expect(checkpointAt(world, [kiosk.x - KIOSK_REACH + 0.1, 1, -2])).toBe(ASK_KIOSK_ID)
    expect(checkpointAt(world, [a.x + STOP_REACH, 1, 0])).toBe(a.segmentId)
    expect(checkpointAt(world, [b.x - STOP_REACH, 1, 0])).toBe(b.segmentId)
    for (let x = a.x; x <= b.x; x += 0.25) expect(checkpointAt(world, [x, 1, 0]), `x = ${x}`).not.toBeNull()
  })

  it('is not a journey stop, and appears only when the first two stops are a normal distance apart', () => {
    expect(world.stops.some((s) => s.segmentId === ASK_KIOSK_ID)).toBe(false)
    expect(buildWorld([{ ...journey[0], segments: journey[0].segments.slice(0, 1) }]).kiosk).toBeNull()
  })
})

describe('journeyFraction', () => {
  const xs = world.stops.map((s) => s.x)
  const last = xs.length - 1
  it('is 0 at (and before) the first stop and 1 at (and past) the last', () => {
    expect(journeyFraction(world, xs[0] - 10)).toBe(0)
    expect(journeyFraction(world, xs[0])).toBe(0)
    expect(journeyFraction(world, xs[last])).toBe(1)
    expect(journeyFraction(world, xs[last] + 10)).toBe(1)
  })
  it('puts every stop at an even step, so the dots line up with the stop buttons', () => {
    xs.forEach((x, i) => expect(journeyFraction(world, x)).toBeCloseTo(i / last))
  })
  it('grows steadily between two stops', () => {
    const mid = (xs[1] + xs[2]) / 2
    expect(journeyFraction(world, mid)).toBeCloseTo(1.5 / last)
  })
})

describe('buildings shared by neighbouring stops', () => {
  const sites = buildingSites(buildWorld(journey))
  const named = (id: string) => sites.find((s) => s.stops.some((stop) => stop.segmentId === id))!

  it('gives INDRIVO one stop, one building', () => {
    expect(named('indrivo').stops.map((s) => s.segmentId)).toEqual(['indrivo'])
  })

  it('sends every stop of a shared building to its one entrance, in the middle', () => {
    for (const site of sites) for (const stop of site.stops) expect(stop.doorX).toBe(site.x)
  })

  it('gives every stop exactly one building', () => {
    expect(sites.flatMap((s) => s.stops).length).toBe(buildWorld(journey).stops.length)
  })
})


describe('where the stop prompt floats', () => {
  it('over the entrance of the stop the player is at, over the kiosk, or nowhere', () => {
    const stop = world.stops[2]
    expect(promptAnchorPoint(world, stop.segmentId)).toEqual([stop.doorX, PROMPT_HEIGHT, BUILDING_FRONT_Z])
    expect(promptAnchorPoint(world, ASK_KIOSK_ID)).toEqual([world.kiosk!.x, PROMPT_HEIGHT, SHELTER_Z])
    expect(promptAnchorPoint(world, null)).toBeNull()
    expect(promptAnchorPoint(world, 'nowhere')).toBeNull()
  })
})

describe('stepAt', () => {
  it('is the last stop reached, so the clothes change as you arrive at a stop (and change back going back)', () => {
    const [first, second] = world.stops
    expect(stepAt(world, first.x - 20)).toBe(first.segmentId)
    expect(stepAt(world, second.x - STOP_REACH - 0.1)).toBe(first.segmentId)
    expect(stepAt(world, second.x - STOP_REACH + 0.1)).toBe(second.segmentId)
    const last = world.stops[world.stops.length - 1]
    expect(stepAt(world, last.x + 50)).toBe(last.segmentId)
  })
})

describe('borders', () => {
  it('has a painted line at each border, between the country you leave and the one you enter', () => {
    expect(world.borders.map((b) => `${b.previous}|${b.country}`)).toEqual(['Moldova|Romania', 'Romania|Belgium'])
    for (const b of world.borders) {
      const before = world.stops.filter((s) => s.x < b.x).at(-1)!
      const after = world.stops.find((s) => s.x > b.x)!
      expect(before.country).toBe(b.previous)
      expect(after.country).toBe(b.country)
    }
  })
})

describe('parkings and crossings', () => {
  const spots = parkings(world)

  it('has one parking per car, across the road, each with a zebra crossing just before it', () => {
    expect(spots.map((p) => p.car)).toEqual(['polo-2010', 'jetta-hybrid-2013', 'megane-sw-2010', 'ct200h-2012', 'tucson-2021'])
    for (const p of spots) expect(p.x - p.crossingX).toBeCloseTo(CROSSING_OFFSET, 6)
  })

  it('swaps the Jetta for the Mégane at the Moldova/Romania border', () => {
    const megane = spots.find((p) => p.car === 'megane-sw-2010')!
    expect(megane.x).toBe(world.borders[0].x)
  })

  it('lets you walk on the pavements, and on the road only on a crossing', () => {
    const p = spots[0]
    expect(walkable(world, p.x, WALK_Z)).toBe(true)
    expect(walkable(world, p.x, -WALK_Z)).toBe(true)
    expect(walkable(world, p.x, 0)).toBe(false)
    expect(walkable(world, p.crossingX, 0)).toBe(true)
  })

  it('gets you into a car by walking into its bay, not from the road or the far side', () => {
    const p = spots[0]
    expect(parkingAt(world, [p.x, 1, PARKED_Z])?.car).toBe(p.car)
    expect(parkingAt(world, [p.x, 1, 0])).toBeNull()
    expect(parkingAt(world, [p.x, 1, WALK_Z])).toBeNull()
  })
})
