import type { Group } from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { gameStore, resetGame } from '../store.ts'
import { carLoadOrder, carVariant, loadModels, modelStore, resetModels, startLoadingModels } from './modelLoader.ts'

const scene = () => ({ isGroup: true }) as unknown as Group

beforeEach(() => {
  resetGame()
  resetModels()
  vi.useFakeTimers()
})
afterEach(() => vi.useRealTimers())

describe('carLoadOrder', () => {
  it('loads the car you are in first, then the rest in journey order, each once', () => {
    expect(carLoadOrder('walk')).toEqual(['polo-2010', 'jetta-hybrid-2013', 'megane-sw-2010', 'ct200h-2012', 'tucson-2021'])
    expect(carLoadOrder('ct200h-2012')).toEqual(['ct200h-2012', 'polo-2010', 'jetta-hybrid-2013', 'megane-sw-2010', 'tucson-2021'])
  })
})

describe('loadModels', () => {
  it('loads one at a time and shows each detailed car as it arrives', async () => {
    let active = 0
    let most = 0
    const load = vi.fn(async (url: string) => {
      active++
      most = Math.max(most, active)
      await Promise.resolve()
      active--
      if (url.includes('jetta')) throw new Error('404')
      return { scene: scene() }
    })
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    await loadModels(['polo-2010', 'jetta-hybrid-2013', 'tucson-2021'], load)
    expect(most).toBe(1)
    const scenes = modelStore.getState().scenes
    expect(carVariant('polo-2010', scenes)).toBe('detailed')
    // A model that fails keeps the simple car, and the others still load.
    expect(carVariant('jetta-hybrid-2013', scenes)).toBe('simple')
    expect(carVariant('tucson-2021', scenes)).toBe('detailed')
  })
})

describe('startLoadingModels', () => {
  it('waits until the world is playable (the player has landed) and the browser is idle', async () => {
    const load = vi.fn(async (_url: string) => ({ scene: scene() }))
    startLoadingModels(load)
    await vi.runAllTimersAsync()
    expect(load).not.toHaveBeenCalled()

    gameStore.setState({ grounded: true })
    expect(load).not.toHaveBeenCalled()
    await vi.runAllTimersAsync()
    expect(load).toHaveBeenCalledTimes(5)
    expect(load.mock.calls[0][0]).toContain('models/polo-2010.glb')
  })

  it('starts only once per page', async () => {
    const load = vi.fn(async (_url: string) => ({ scene: scene() }))
    gameStore.setState({ grounded: true })
    startLoadingModels(load)
    startLoadingModels(load)
    await vi.runAllTimersAsync()
    expect(load).toHaveBeenCalledTimes(5)
  })
})
