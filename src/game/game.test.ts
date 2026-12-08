import { describe, expect, it } from 'vitest'
import { cameraGoal, damp } from './camera.ts'
import { gameKeys, moveVector } from './controls.ts'
import { DRIVE_BRAKE, DRIVE_SPEED, driveVelocity, turnToward } from './driving.ts'
import { swapScale } from './player/swap.ts'
import { carHeight, carShapes, wheelSpin } from './vehicles/shapes.ts'
import { type VehicleId, vehicles } from '../content.ts'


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

describe('wheelSpin', () => {
  it('turns the wheels by the distance rolled over the radius', () => {
    expect(wheelSpin(0, 2, 0.5, 0.1)).toBeCloseTo(0.4)
    expect(wheelSpin(1, 0, 0.3, 0.1)).toBe(1)
  })
  it('stays within one turn', () => {
    expect(wheelSpin(6, 10, 0.3, 0.1)).toBeLessThan(Math.PI * 2)
  })
})
