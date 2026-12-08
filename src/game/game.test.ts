import { describe, expect, it } from 'vitest'
import { journey } from '../content.ts'
import { cameraGoal, damp } from './camera.ts'
import { gameKeys, moveVector } from './controls.ts'
import { buildLevel, crossings, isJumpable, ISLAND, respawnPoint, topOf } from './levels/layout.ts'
import { JUMP_DISTANCE, JUMP_HEIGHT } from './physics.ts'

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

  it('keeps every crossing jumpable, with some actual climbing', () => {
    const all = crossings(level)
    expect(all.length).toBe(level.platforms.length - 1)
    for (const c of all) expect(isJumpable(c), JSON.stringify(c)).toBe(true)
    expect(all.some((c) => c.rise > 0)).toBe(true)
  })

  it('has margins against what the controller can do', () => {
    expect(JUMP_HEIGHT).toBeGreaterThan(1)
    expect(JUMP_DISTANCE).toBeGreaterThan(3)
  })

  it('spawns the player above the first island', () => {
    const first = level.islands[0]
    expect(Math.abs(level.spawn[0] - first.position[0])).toBeLessThan(ISLAND.width / 2)
    expect(level.spawn[1]).toBeGreaterThan(topOf(first))
  })

  it('respawns on the last island reached', () => {
    const third = level.islands[2]
    expect(respawnPoint(level, third.position[0] + 6)[0]).toBe(third.position[0])
    expect(respawnPoint(level, -100)[0]).toBe(level.islands[0].position[0])
  })
})

describe('camera', () => {
  it('sits behind, above and beside the player and looks ahead', () => {
    const { position, lookAt } = cameraGoal([10, 0, 0])
    expect(position[1]).toBeGreaterThan(0)
    expect(position[2]).toBeGreaterThan(0)
    expect(lookAt[0]).toBeGreaterThan(10)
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
