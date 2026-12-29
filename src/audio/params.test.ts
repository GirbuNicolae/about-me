import { describe, expect, it } from 'vitest'
import { CAR_PARTS, chimeNotes, constructionLevel, engineLevel, engineRate, engineVoice, STEP_LENGTH, stepsFor } from './params.ts'
import { SAMPLE_NAMES, sampleUrl } from './samples.ts'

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

  it('the recorded engine idles at its own pace and speeds up and gets louder with speed, capped', () => {
    expect(engineRate(0)).toBe(1)
    expect(engineRate(15)).toBeGreaterThan(engineRate(5))
    expect(engineRate(100)).toBeCloseTo(1.9, 6)
    expect(engineLevel(15)).toBeGreaterThan(engineLevel(0))
    expect(engineLevel(100)).toBeLessThanOrEqual(0.7)
    // The parts of the recording, in order, without overlap.
    expect(CAR_PARTS.start[1]).toBeLessThanOrEqual(CAR_PARTS.idle[0])
    expect(CAR_PARTS.idle[1]).toBeLessThanOrEqual(CAR_PARTS.rev[0])
  })

  it('the construction site is silent from 8 m out and full at its fence', () => {
    expect(constructionLevel(20)).toBe(0)
    expect(constructionLevel(8)).toBe(0)
    expect(constructionLevel(5)).toBeCloseTo(0.5, 6)
    expect(constructionLevel(2)).toBe(1)
    expect(constructionLevel(0)).toBe(1)
  })

  it('every recorded effect has its file', () => {
    for (const name of SAMPLE_NAMES) expect(sampleUrl(name), name).toBeDefined()
  })
})
