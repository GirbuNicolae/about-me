import { afterEach, describe, expect, it } from 'vitest'
import { gameStore, MOVED_DISTANCE, resetGame } from './store.ts'

describe('gameStore.moved', () => {
  afterEach(() => resetGame())

  it('counts from where the player lands, not from the spawn point in the air', () => {
    gameStore.setState({ player: [0, 5, 0], grounded: false })
    gameStore.setState({ player: [10, 5, 0] })
    expect(gameStore.getState().moved).toBe(false)
    gameStore.setState({ player: [10, 1, 0], grounded: true })
    expect(gameStore.getState().origin).toEqual([10, 0])
    gameStore.setState({ player: [10 + MOVED_DISTANCE / 2, 1, 0] })
    expect(gameStore.getState().moved).toBe(false)
    gameStore.setState({ player: [10 + MOVED_DISTANCE + 0.1, 1, 0] })
    expect(gameStore.getState().moved).toBe(true)
  })

  it('does not count fast travel, and counts from where the player arrives', () => {
    gameStore.setState({ player: [0, 1, 0], grounded: true })
    gameStore.setState({ player: [80, 1, 0] })
    expect(gameStore.getState().moved).toBe(false)
    expect(gameStore.getState().origin).toEqual([80, 0])
    gameStore.setState({ player: [80 + MOVED_DISTANCE + 0.1, 1, 0] })
    expect(gameStore.getState().moved).toBe(true)
  })

  it('is cleared by a reset', () => {
    gameStore.setState({ moved: true })
    resetGame()
    expect(gameStore.getState().moved).toBe(false)
  })
})
