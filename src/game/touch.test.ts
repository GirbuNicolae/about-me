import { describe, expect, it } from 'vitest'
import { inputDirection, STICK_DEAD_ZONE, stickVector } from './controls.ts'
import { qualitySettings } from './quality.ts'

describe('stickVector', () => {
  const r = 60

  it('maps screen directions onto the road like the arrow keys', () => {
    expect(stickVector(r, 0, r)).toEqual({ x: 1, z: 0 })
    expect(stickVector(-r, 0, r)).toEqual({ x: -1, z: 0 })
    // Screen up (negative y) is away from the camera (-z), like ArrowUp.
    expect(stickVector(0, -r, r)).toEqual({ x: 0, z: -1 })
    expect(stickVector(0, r, r)).toEqual({ x: 0, z: 1 })
  })

  it('ignores a resting thumb inside the dead zone', () => {
    expect(stickVector(0, 0, r)).toEqual({ x: 0, z: 0 })
    expect(stickVector(r * STICK_DEAD_ZONE * 0.9, 0, r)).toEqual({ x: 0, z: 0 })
  })

  it('grows with the push and stops at full strength past the ring', () => {
    const half = stickVector(r / 2, 0, r)
    expect(half.x).toBeGreaterThan(0)
    expect(half.x).toBeLessThan(1)
    const far = stickVector(r * 3, r * 3, r)
    expect(Math.hypot(far.x, far.z)).toBeCloseTo(1)
  })
})

describe('inputDirection', () => {
  it('uses the joystick while it is pushed, the keys otherwise', () => {
    expect(inputDirection({ right: true }, { x: 0, z: 0 })).toEqual({ x: 1, z: 0 })
    expect(inputDirection({ right: true }, { x: -0.5, z: 0 })).toEqual({ x: -0.5, z: 0 })
  })
})

describe('qualitySettings', () => {
  it('never goes above DPR 1.5, and drops shadows and resolution when low', () => {
    expect(qualitySettings('high')).toEqual({ dpr: [1, 1.5], shadows: true })
    expect(qualitySettings('low')).toEqual({ dpr: [1, 1], shadows: false })
  })
})
