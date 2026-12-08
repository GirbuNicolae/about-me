import { describe, expect, it } from 'vitest'
import { journey } from '../content.ts'
import { cameraGoal, damp } from './camera.ts'
import { gameKeys, moveVector } from './controls.ts'
import { playableLegs, playableSegments } from './levels/built.ts'
import { arrivalPoint, BRIDGE_SPACING, buildLevel, buildWorld, countryAt, CHANGE_OFFSET, ROAD, vehicleAt, CHECKPOINT_REACH, checkpointAt, crossings, ISLAND, topOf, WALL_HEIGHT } from './levels/layout.ts'
import { JUMP_HEIGHT } from './physics.ts'
import { DRIVE_BRAKE, DRIVE_SPEED, driveVelocity, turnToward } from './driving.ts'
import { swapScale } from './player/swap.ts'
import { carHeight, carShapes } from './vehicles/shapes.ts'
import { type VehicleId, vehicles } from '../content.ts'

const moldova = journey.find((l) => l.country === 'Moldova')!

describe('moveVector', () => {
  it('maps keys to the ground plane', () => {
    expect(moveVector({})).toEqual({ x: 0, z: 0 })
    expect(moveVector({ right: true })).toEqual({ x: 1, z: 0 })
    expect(moveVector({ left: true })).toEqual({ x: -1, z: 0 })
    expect(moveVector({ forward: true })).toEqual({ x: 0, z: -1 })
    expect(moveVector({ back: true })).toEqual({ x: 0, z: 1 })
  })

  it('cancels opposite keys and normalises diagonals', () => {
    expect(moveVector({ left: true, right: true })).toEqual({ x: 0, z: 0 })
    const d = moveVector({ right: true, forward: true })
    expect(Math.hypot(d.x, d.z)).toBeCloseTo(1)
    expect(d.x).toBeCloseTo(Math.SQRT1_2)
    expect(d.z).toBeCloseTo(-Math.SQRT1_2)
  })

  it('knows which keys belong to the game', () => {
    for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD']) {
      expect(gameKeys.has(key)).toBe(true)
    }
    expect(gameKeys.has('Tab')).toBe(false)
  })
})

describe('buildLevel', () => {
  const level = buildLevel(moldova)

  it('makes one island per journey segment, in order along the road', () => {
    expect(level.islands.map((i) => i.segmentId)).toEqual(moldova.segments.map((s) => s.id))
    const xs = level.islands.map((i) => i.position[0])
    expect(xs).toEqual([...xs].sort((a, b) => a - b))
  })

  it('is one continuous, flat road: no gaps and nothing to climb', () => {
    const all = crossings(level)
    expect(all.length).toBe(level.platforms.length - 1)
    for (const c of all) expect(c.gap <= 0 && c.rise === 0, JSON.stringify(c)).toBe(true)
  })

  it('has walls along the edges well above the highest jump', () => {
    expect(JUMP_HEIGHT).toBeGreaterThan(1)
    expect(WALL_HEIGHT).toBeGreaterThan(JUMP_HEIGHT + 2)
  })

  it('spawns the player above the first island', () => {
    const first = level.islands[0]
    expect(Math.abs(level.spawn[0] - first.position[0])).toBeLessThan(ISLAND.width / 2)
    expect(level.spawn[1]).toBeGreaterThan(topOf(first))
  })

})

describe('camera', () => {
  it('sits behind, above and beside the player and looks ahead', () => {
    const { position, lookAt } = cameraGoal([10, 0, 0])
    expect(position[1]).toBeGreaterThan(0)
    expect(position[2]).toBeGreaterThan(0)
    expect(lookAt[0]).toBeGreaterThan(10)
  })

  it('looks less far ahead on a portrait phone, so the player stays on screen', () => {
    expect(cameraGoal([10, 0, 0], 375 / 812).lookAt[0]).toBe(10)
    expect(cameraGoal([10, 0, 0], 768 / 1024).lookAt[0]).toBeGreaterThan(10)
    expect(cameraGoal([10, 0, 0], 768 / 1024).lookAt[0]).toBeLessThan(cameraGoal([10, 0, 0]).lookAt[0])
  })

  it('damps toward the target independently of frame rate', () => {
    const oneStep = damp(0, 10, 5, 0.1)
    let twoSteps = damp(0, 10, 5, 0.05)
    twoSteps = damp(twoSteps, 10, 5, 0.05)
    expect(oneStep).toBeCloseTo(twoSteps)
    expect(oneStep).toBeGreaterThan(0)
    expect(oneStep).toBeLessThan(10)
  })
})

describe('checkpoints', () => {
  const level = buildLevel(playableLegs[0])

  it('labels every island with its journey segment', () => {
    expect(level.islands.map((i) => i.label)).toEqual(playableLegs[0].segments.map((s) => s.label))
  })

  it('finds the checkpoint the player stands on, and none in between', () => {
    const [a, b] = level.islands
    expect(checkpointAt(level, [a.position[0], 1, 0])).toBe(a.segmentId)
    expect(checkpointAt(level, [b.position[0] + 4, 0.9, 3])).toBe(b.segmentId)
    // Over the gap between the two islands
    expect(checkpointAt(level, [(a.position[0] + b.position[0]) / 2, 1, 0])).toBeNull()
    // Fallen below the island
    expect(checkpointAt(level, [a.position[0], -3, 0])).toBeNull()
    // Way above it
    expect(checkpointAt(level, [a.position[0], CHECKPOINT_REACH + 1, 0])).toBeNull()
  })

  it('fast-travels onto the chosen island, where its checkpoint is active', () => {
    for (const island of level.islands) {
      const arrival = arrivalPoint(level, island.segmentId!)!
      expect(checkpointAt(level, arrival)).toBe(island.segmentId)
    }
    expect(arrivalPoint(level, 'nowhere')).toBeUndefined()
  })
})

describe('playable levels', () => {
  it('only offers checkpoints that have a 3D island', () => {
    const islandIds = playableLegs.flatMap((leg) => buildLevel(leg).islands.map((i) => i.segmentId))
    expect(playableSegments.map((s) => s.id)).toEqual(islandIds)
  })
})

describe('roads and vehicle changes', () => {
  const leg = playableLegs[0]
  const level = buildLevel(leg)

  it('joins every two islands with a road', () => {
    leg.segments.slice(0, -1).forEach((segment, i) => {
      const between = level.platforms.filter(
        (p) => p.kind !== 'island' && p.position[0] > level.islands[i].position[0] && p.position[0] < level.islands[i + 1].position[0],
      )
      expect(between.map((p) => p.kind), segment.id).toEqual(['road'])
    })
  })

  it('makes roads continuous, level with the islands and wide enough to drive', () => {
    for (const road of level.platforms.filter((p) => p.kind === 'road')) {
      expect(topOf(road)).toBe(0)
      expect(road.size[2]).toBeGreaterThanOrEqual(ROAD.width)
      for (const shape of Object.values(carShapes)) expect(shape.width).toBeLessThan(road.size[2] / 2)
    }
    expect(crossings(level).filter((c) => c.gap <= 0).length).toBe(level.platforms.filter((p) => p.kind === 'road').length * 2)
  })

  it('changes the vehicle on every island where the journey does', () => {
    const changes = leg.segments.filter((s, i) => i > 0 && s.vehicle !== leg.segments[i - 1].vehicle)
    expect(level.vehicleChanges.map((p) => [p.segmentId, p.previous, p.vehicle])).toEqual(
      changes.map((s) => [s.id, leg.segments[leg.segments.indexOf(s) - 1].vehicle, s.vehicle]),
    )
  })

  it('swaps the vehicle as you pass the change point, both ways', () => {
    for (const change of level.vehicleChanges) {
      expect(vehicleAt(level, change.x - 0.1)).toBe(change.previous)
      expect(vehicleAt(level, change.x + 0.1)).toBe(change.vehicle)
    }
  })

  it('keeps the island\'s vehicle on the crossing after it, and gives it to fast travellers', () => {
    level.islands.forEach((island, i) => {
      expect(vehicleAt(level, arrivalPoint(level, island.segmentId!)![0])).toBe(leg.segments[i].vehicle)
      expect(vehicleAt(level, island.position[0] + ISLAND.width / 2 + 1)).toBe(leg.segments[i].vehicle)
    })
    expect(vehicleAt(level, -50)).toBe('walk')
    expect(CHANGE_OFFSET).toBeGreaterThan(0)
  })
})

describe('driving', () => {
  it('speeds up gradually to top speed', () => {
    let v = { x: 0, z: 0 }
    v = driveVelocity(v, { x: 1, z: 0 }, 1 / 60)
    expect(v.x).toBeGreaterThan(0)
    expect(v.x).toBeLessThan(1)
    for (let i = 0; i < 120; i++) v = driveVelocity(v, { x: 1, z: 0 }, 1 / 60)
    expect(v).toEqual({ x: DRIVE_SPEED, z: 0 })
  })

  it('brakes to a stop when no key is held', () => {
    let v = { x: DRIVE_SPEED, z: 0 }
    const frames = Math.ceil((DRIVE_SPEED / DRIVE_BRAKE) * 60) + 1
    for (let i = 0; i < frames; i++) v = driveVelocity(v, { x: 0, z: 0 }, 1 / 60)
    expect(v).toEqual({ x: 0, z: 0 })
  })

  it('turns the short way round', () => {
    const near = turnToward(Math.PI - 0.1, -Math.PI + 0.1, 10, 1 / 60)
    expect(near).toBeGreaterThan(Math.PI - 0.1)
    expect(turnToward(0, 1, 10, 10)).toBeCloseTo(1)
  })
})

describe('vehicles', () => {
  it('has a low-poly model for every car in the journey', () => {
    const cars = (Object.keys(vehicles) as VehicleId[]).filter((id) => id !== 'walk')
    expect(Object.keys(carShapes).sort()).toEqual(cars.sort())
    for (const shape of Object.values(carShapes)) expect(carHeight(shape)).toBeGreaterThan(1)
  })

  it('makes the SUV the tallest and gives the estate the longest roof', () => {
    const heights = Object.entries(carShapes).map(([id, s]) => [id, carHeight(s)] as const)
    expect(heights.sort((a, b) => b[1] - a[1])[0][0]).toBe('tucson-2021')
    const roofs = Object.entries(carShapes).map(([id, s]) => [id, s.cabin.length] as const)
    expect(roofs.sort((a, b) => b[1] - a[1])[0][0]).toBe('megane-sw-2010')
  })

  it('pops in with a little overshoot and settles at full size', () => {
    expect(swapScale(0)).toBeCloseTo(0)
    expect(Math.max(...[0.6, 0.7, 0.8, 0.9].map(swapScale))).toBeGreaterThan(1)
    expect(swapScale(1)).toBe(1)
  })
})

describe('the whole journey', () => {
  const world = buildWorld(journey)

  it('has an island for every checkpoint, in travel order, finishing on Contact', () => {
    expect(world.islands.map((i) => i.segmentId)).toEqual(journey.flatMap((l) => l.segments.map((s) => s.id)))
    const last = journey[journey.length - 1].segments.at(-1)!
    expect(last.kind).toBe('contact')
    expect(world.islands.at(-1)!.segmentId).toBe(last.id)
  })

  it('joins countries with a road bridge and a border in its middle', () => {
    expect(world.borders.map((b) => [b.previous, b.country])).toEqual(
      journey.slice(1).map((leg, i) => [journey[i].country, leg.country]),
    )
    for (const border of world.borders) {
      const bridge = world.platforms.find(
        (p) => p.kind === 'road' && Math.abs(p.position[0] - border.x) < 0.01 && p.id.startsWith('bridge-'),
      )!
      expect(bridge.size[0]).toBeCloseTo(BRIDGE_SPACING - ISLAND.width + 2 * ROAD.overlap)
      expect(topOf(bridge)).toBe(0)
    }
  })

  it('is one continuous road from start to finish', () => {
    for (const c of crossings(world)) expect(c.gap <= 0 && c.rise === 0, JSON.stringify(c)).toBe(true)
  })

  it('knows the country on both sides of each border', () => {
    expect(countryAt(world, world.spawn[0])).toBe(journey[0].country)
    for (const border of world.borders) {
      expect(countryAt(world, border.x - 0.1)).toBe(border.previous)
      expect(countryAt(world, border.x + 0.1)).toBe(border.country)
    }
    for (const island of world.islands) expect(countryAt(world, island.position[0])).toBe(island.country)
  })

  it('swaps cars across countries too, from the data', () => {
    const changes = world.islands.filter((island, i) => i > 0 && island.vehicle !== world.islands[i - 1].vehicle)
    expect(world.vehicleChanges.map((p) => p.segmentId)).toEqual(changes.map((i) => i.segmentId))
    for (const island of world.islands) {
      expect(vehicleAt(world, arrivalPoint(world, island.segmentId!)![0])).toBe(island.vehicle)
    }
    // Every car in the journey appears on the road.
    const cars = new Set(world.islands.map((i) => i.vehicle).filter((v) => v !== 'walk'))
    expect([...cars].sort()).toEqual(Object.keys(carShapes).sort())
  })

  it('has flag colours for every country', () => {
    for (const leg of journey) expect(leg.flagColours.every((c) => /^#[0-9a-f]{6}$/i.test(c))).toBe(true)
  })
})
