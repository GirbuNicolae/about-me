import { afterEach, describe, expect, it } from 'vitest'
import { arriveInside, enterBuilding, exitCar, gameStore, getInCar, leaveBuilding, leftBuilding, MOVED_DISTANCE, resetGame, travelTo } from './store.ts'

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
    arriveInside()
    expect(gameStore.getState()).toMatchObject({ inside: { segmentId: 'planeo', phase: 'inside' } })
    leaveBuilding()
    expect(gameStore.getState().inside?.phase).toBe('leaving')
    // Arriving can't undo leaving.
    arriveInside()
    expect(gameStore.getState().inside?.phase).toBe('leaving')
    leftBuilding()
    expect(gameStore.getState().inside).toBeNull()
  })

  it('remembers what you have read in each building when you leave and come back in', () => {
    enterBuilding('amdaris')
    arriveInside()
    gameStore.setState({ seen: { amdaris: ['note:0', 'tech:React'] } })
    leaveBuilding()
    leftBuilding()
    enterBuilding('amdaris')
    expect(gameStore.getState().seen.amdaris).toEqual(['note:0', 'tech:React'])
    resetGame()
    expect(gameStore.getState().seen).toEqual({})
  })

  it('leaving does nothing on the road', () => {
    leaveBuilding()
    expect(gameStore.getState().inside).toBeNull()
  })

  it('fast travel goes straight back out', () => {
    enterBuilding('planeo')
    travelTo('collibra')
    expect(gameStore.getState()).toMatchObject({ inside: null, travel: { segmentId: 'collibra' } })
  })
})

describe('exitCar', () => {
  afterEach(() => resetGame())

  it('leaves the car parked where you are and puts you on foot', () => {
    gameStore.setState({ vehicle: 'polo-2010', player: [42, 0, 1.5] })
    exitCar()
    expect(gameStore.getState()).toMatchObject({ vehicle: 'walk', parked: { 'polo-2010': 42 } })
  })

  it('does nothing on foot or inside a building', () => {
    exitCar()
    expect(gameStore.getState().parked).toEqual({})
    gameStore.setState({ vehicle: 'polo-2010', inside: { segmentId: 'planeo', phase: 'inside' } })
    exitCar()
    expect(gameStore.getState().vehicle).toBe('polo-2010')
  })
})

describe('getInCar', () => {
  afterEach(() => resetGame())

  it('gets into the car you are beside, on foot', () => {
    getInCar()
    expect(gameStore.getState().vehicle).toBe('walk')
    gameStore.setState({ nearCar: 'polo-2010' })
    getInCar()
    expect(gameStore.getState()).toMatchObject({ vehicle: 'polo-2010', nearCar: null })
  })
})
