import { afterEach, describe, expect, it, vi } from 'vitest'
import { setSound, soundEngine, soundOn, tick } from './sound.ts'

afterEach(() => {
  setSound(false)
  localStorage.clear()
})

describe('sound', () => {
  it('is off until turned on, and remembers the choice', () => {
    expect(soundOn()).toBe(false)
    expect(soundEngine()).toBeNull()
    // Playing while off does nothing (and does not throw).
    expect(() => tick()).not.toThrow()
    setSound(true)
    expect(soundOn()).toBe(true)
    expect(localStorage.getItem('sound')).toBe('on')
    setSound(false)
    expect(localStorage.getItem('sound')).toBe('off')
  })

  it('loads a silent engine where the browser has no Web Audio (it never throws)', async () => {
    setSound(true)
    await vi.waitFor(() => expect(soundEngine()).not.toBeNull(), { timeout: 5000 })
    const engine = soundEngine()
    expect(() => {
      engine!.step(false)
      engine!.engine(5)
      engine!.chime(true)
      engine!.ambience('day')
      engine!.construction(1)
    }).not.toThrow()
    expect(engine!.loaded()).toEqual({})
  })
})
