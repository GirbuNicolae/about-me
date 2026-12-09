import { afterEach, describe, expect, it } from 'vitest'
import { arriveInside, enterBuilding, gameStore, leaveBuilding, leftBuilding, MOVED_DISTANCE, resetGame, travelTo } from './store.ts'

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

describe('going into a building', () => {
  afterEach(() => resetGame())

  it('walks in, is inside, leaves and is back on the road', () => {
    enterBuilding('planeo')
    expect(gameStore.getState().inside).toEqual({ segmentId: 'planeo', phase: 'entering' })
    // A second request while going in changes nothing.
    enterBuilding('collibra')
    expect(gameStore.getState().inside?.segmentId).toBe('planeo')
    gameStore.setState({ walkIn: [1, 0.85, -3] })
    arriveInside()
    expect(gameStore.getState()).toMatchObject({ inside: { segmentId: 'planeo', phase: 'inside' }, walkIn: null })
    leaveBuilding()
    expect(gameStore.getState().inside?.phase).toBe('leaving')
    // Arriving can't undo leaving.
    arriveInside()
    expect(gameStore.getState().inside?.phase).toBe('leaving')
    leftBuilding()
    expect(gameStore.getState().inside).toBeNull()
  })

  it('leaving does nothing on the road', () => {
    leaveBuilding()
    expect(gameStore.getState().inside).toBeNull()
  })

  it('fast travel goes straight back out', () => {
    enterBuilding('planeo')
    gameStore.setState({ walkIn: [1, 0.85, -3] })
    travelTo('collibra')
    expect(gameStore.getState()).toMatchObject({ inside: null, walkIn: null, travel: { segmentId: 'collibra' } })
  })
})
