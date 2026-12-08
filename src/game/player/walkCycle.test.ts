import { describe, expect, it } from 'vitest'
import { AIR_POSE, emptyPose, mixPose, walkPose } from './walkCycle.ts'

describe('walkPose', () => {
  it('stands still with no stride', () => {
    const p = walkPose(0.3, 0)
    expect(p.hipL).toBeCloseTo(0)
    expect(p.hipR).toBeCloseTo(0)
    expect(p.kneeL).toBeCloseTo(0)
    expect(p.bob).toBeCloseTo(0)
  })

  it('swings legs opposite each other and arms opposite the legs', () => {
    const p = walkPose(0.25, 1)
    expect(p.hipL).toBeGreaterThan(0.5)
    expect(p.hipR).toBeCloseTo(-p.hipL)
    expect(Math.sign(p.shoulderL)).toBe(-Math.sign(p.hipL))
  })

  it('only bends knees and elbows one way', () => {
    for (let t = 0; t < 1; t += 0.05) {
      const p = walkPose(t, 1)
      for (const v of [p.kneeL, p.kneeR, p.elbowL, p.elbowR, p.bob]) expect(v).toBeGreaterThanOrEqual(0)
    }
  })

  it('repeats every cycle and clamps the stride', () => {
    expect(walkPose(1.2, 1).hipL).toBeCloseTo(walkPose(0.2, 1).hipL)
    expect(walkPose(0.25, 5).hipL).toBeCloseTo(walkPose(0.25, 1).hipL)
  })
})

describe('mixPose', () => {
  it('blends between poses', () => {
    const standing = walkPose(0, 0)
    expect(mixPose(standing, AIR_POSE, 0)).toEqual(standing)
    expect(mixPose(standing, AIR_POSE, 1).hipL).toBeCloseTo(AIR_POSE.hipL)
    expect(mixPose(standing, AIR_POSE, 0.5).kneeL).toBeCloseTo((standing.kneeL + AIR_POSE.kneeL) / 2)
  })

  it('can blend in place without allocating', () => {
    const pose = walkPose(0.25, 1, emptyPose())
    const expected = mixPose({ ...pose }, AIR_POSE, 0.5)
    expect(mixPose(pose, AIR_POSE, 0.5, pose)).toBe(pose)
    expect(pose).toEqual(expected)
  })
})
