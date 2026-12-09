import RAPIER from '@dimforge/rapier3d-compat'
import { beforeAll, describe, expect, it } from 'vitest'
import { playableLegs } from './levels/built.ts'
import { buildWorld, doorAt, doorPathFloor, doorPaths, type Level, pavementFloors, roadBox, roadWalls, WALK_Z } from './levels/layout.ts'

// A real (headless) Rapier world, so the walls are tested without rendering or timing.
beforeAll(() => RAPIER.init())

const level = buildWorld(playableLegs)

function box(world: RAPIER.World, position: number[], halfExtents: number[]) {
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(position[0], position[1], position[2]))
  world.createCollider(RAPIER.ColliderDesc.cuboid(halfExtents[0], halfExtents[1], halfExtents[2]), body)
}

/** The road's colliders, as JourneyLevel builds them (optionally without the walls). */
function roadWorld(l: Level, walls = true) {
  const w = new RAPIER.World({ x: 0, y: -20, z: 0 })
  const road = roadBox(l)
  box(w, road.position, road.size.map((s) => s / 2))
  if (walls) for (const wall of roadWalls(l)) box(w, wall.position, wall.halfExtents)
  for (const floor of pavementFloors(l)) box(w, floor.position, floor.halfExtents)
  for (const path of doorPaths(l)) {
    const floor = doorPathFloor(path)
    box(w, floor.position, floor.halfExtents)
  }
  return w
}

/** Runs at full driving speed in one direction for 3 s; returns the lowest height. */
function runFrom(l: Level, x: number, angle: number, walls = true) {
  const w = roadWorld(l, walls)
  const player = w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, 1, 0).lockRotations())
  w.createCollider(RAPIER.ColliderDesc.capsule(0.45, 0.4).setFriction(0), player)
  let lowest = Infinity
  for (let i = 0; i < 180; i++) {
    const v = player.linvel()
    player.setLinvel({ x: Math.cos(angle) * 11, y: v.y, z: Math.sin(angle) * 11 }, true)
    w.step()
    lowest = Math.min(lowest, player.translation().y)
  }
  w.free()
  return lowest
}

const directions = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4)
// Both ends, every stop, and every border (where the road crosses water).
const starts = [
  ['the start', level.road.fromX + 1],
  ...level.stops.map((s) => [s.segmentId, s.x] as const),
  ...level.borders.map((b) => [`the ${b.country} border`, b.x] as const),
  ['the finish', level.road.toX - 1],
] as const

describe('no falling', () => {
  it.each(starts)('keeps you on the road from %s, whichever way you run', (_, x) => {
    for (const angle of directions) expect(runFrom(level, x, angle), `angle ${angle}`).toBeGreaterThan(0)
  })

  it('needs the walls (without them you run off the side)', () => {
    expect(runFrom(level, level.stops[0].x, Math.PI / 2, false)).toBeLessThan(0)
  })
})

describe('walking in', () => {
  it('lets you walk off the road up the path to a building, and reach its door', () => {
    const path = doorPaths(level)[0]
    const w = roadWorld(level)
    const player = w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(path.x, 1, WALK_Z).lockRotations())
    w.createCollider(RAPIER.ColliderDesc.capsule(0.45, 0.4).setFriction(0), player)
    let reached: string | null = null
    for (let i = 0; i < 180 && !reached; i++) {
      player.setLinvel({ x: 0, y: player.linvel().y, z: -4 }, true)
      w.step()
      const p = player.translation()
      expect(p.y).toBeGreaterThan(0)
      reached = doorAt(level, [p.x, p.y, p.z])
    }
    w.free()
    expect(reached).toBe(path.segmentId)
  })
})
