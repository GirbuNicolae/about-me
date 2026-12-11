import { describe, expect, it } from 'vitest'
import { chimeNotes, engineVoice, STEP_LENGTH, stepsFor } from './params.ts'

describe('the sounds behind the game', () => {
  it('steps once every stride, carrying what is left over to the next frame', () => {
    expect(stepsFor(0, STEP_LENGTH.outdoors * 0.5, false)).toEqual([0, STEP_LENGTH.outdoors * 0.5])
    const [steps, left] = stepsFor(STEP_LENGTH.outdoors * 0.5, STEP_LENGTH.outdoors * 0.7, false)
    expect(steps).toBe(1)
    expect(left).toBeCloseTo(STEP_LENGTH.outdoors * 0.2, 6)
    // Shorter strides indoors.
    expect(stepsFor(0, 1.25, true)[0]).toBe(2)
    expect(stepsFor(0, -1, false)).toEqual([0, 0])
  })

  it('the engine idles low and rises in pitch and loudness with speed', () => {
    const idle = engineVoice(0)
    const fast = engineVoice(15)
    expect(fast.pitch).toBeGreaterThan(idle.pitch)
    expect(fast.level).toBeGreaterThan(idle.level)
    expect(engineVoice(100)).toEqual(engineVoice(20))
    expect(engineVoice(100).level).toBeLessThanOrEqual(0.5)
  })

  it('chimes two notes at a spot, and a rising arpeggio at the last one in a room', () => {
    expect(chimeNotes(false)).toHaveLength(2)
    const last = chimeNotes(true)
    expect(last.length).toBeGreaterThan(2)
    expect([...last].sort((a, b) => a - b)).toEqual(last)
  })
})
