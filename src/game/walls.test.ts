import RAPIER from '@dimforge/rapier3d-compat'
import { beforeAll, describe, expect, it } from 'vitest'
import { playableLegs } from './levels/built.ts'
import { buildLevel, buildWorld, islandWalls, kerbWalls, type Platform, ROAD, topOf } from './levels/layout.ts'
import { JUMP_SPEED } from './physics.ts'

// A real (headless) Rapier world, so the walls are tested without rendering or timing.
beforeAll(() => RAPIER.init())

const level = buildLevel(playableLegs[0])
const road = level.platforms.find((p) => p.kind === 'road')!

function box(world: RAPIER.World, position: number[], halfExtents: number[]) {
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(position[0], position[1], position[2]))
  world.createCollider(RAPIER.ColliderDesc.cuboid(halfExtents[0], halfExtents[1], halfExtents[2]), body)
}

/** Drops the player's capsule on the road's centre and pushes it sideways at full driving speed for 2 s. */
function driveSideways(r: Platform, walls: boolean, side: 1 | -1) {
  const world = new RAPIER.World({ x: 0, y: -20, z: 0 })
  box(world, r.position, r.size.map((s) => s / 2))
  if (walls) for (const wall of kerbWalls(r)) box(world, wall.position, wall.halfExtents)
  const player = world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic().setTranslation(r.position[0], topOf(r) + 0.9, 0).lockRotations(),
  )
  world.createCollider(RAPIER.ColliderDesc.capsule(0.45, 0.4).setFriction(0), player)
  for (let i = 0; i < 120; i++) {
    const v = player.linvel()
    player.setLinvel({ x: 0, y: v.y, z: side * 11 }, true)
    world.step()
  }
  return player.translation()
}

describe('road kerbs', () => {
  it.each([1, -1] as const)('keep a car on the road when it steers into them (side %i)', (side) => {
    const p = driveSideways(road, true, side)
    expect(Math.abs(p.z)).toBeLessThan(ROAD.width / 2)
    expect(p.y).toBeGreaterThan(topOf(road))
  })

  it('are what keeps it there (without them it falls off)', () => {
    const p = driveSideways(road, false, 1)
    expect(p.y).toBeLessThan(topOf(road))
  })

  it('stop short of the islands at both ends', () => {
    for (const wall of kerbWalls(road)) {
      expect(wall.halfExtents[0] * 2).toBeLessThan(road.size[0] - 2 * ROAD.overlap + 0.001)
    }
  })
})

describe('no falling', () => {
  const world = buildWorld(playableLegs)

  /** The whole journey's colliders, as CountryLevel builds them. */
  function journeyWorld() {
    const w = new RAPIER.World({ x: 0, y: -20, z: 0 })
    for (const p of world.platforms) {
      box(w, p.position, p.size.map((s) => s / 2))
      if (p.kind === 'road') for (const wall of kerbWalls(p)) box(w, wall.position, wall.halfExtents)
    }
    for (const wall of islandWalls(world)) box(w, wall.position, wall.halfExtents)
    return w
  }

  // Start on every island and on the middle of every road; run (and keep jumping) in eight directions.
  const starts = world.platforms.map((p) => [p.id, p.position[0]] as const)
  const directions = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4)

  it.each(starts)('keeps you on the road from %s, whichever way you run and jump', (_, x) => {
    for (const angle of directions) {
      const w = journeyWorld()
      const player = w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, 1, 0).lockRotations())
      w.createCollider(RAPIER.ColliderDesc.capsule(0.45, 0.4).setFriction(0), player)
      let lowest = Infinity
      for (let i = 0; i < 180; i++) {
        const v = player.linvel()
        // Jump whenever standing on the road (as in the game: only from the ground). The capsule's centre is
        // 0.85 above the road surface when it stands on it.
        const standing = player.translation().y < 0.9 && Math.abs(v.y) < 0.5
        const jump = standing ? JUMP_SPEED : v.y
        player.setLinvel({ x: Math.cos(angle) * 11, y: jump, z: Math.sin(angle) * 11 }, true)
        w.step()
        lowest = Math.min(lowest, player.translation().y)
      }
      expect(lowest, `angle ${angle}`).toBeGreaterThan(0)
      w.free()
    }
  })
})
