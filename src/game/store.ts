import { createStore } from 'zustand/vanilla'
import { type Country, journey, type VehicleId } from '../content.ts'
import type { Vec3 } from './levels/layout.ts'
import type { Quality } from './quality.ts'

export interface GameState {
  player: Vec3
  grounded: boolean
  /** The checkpoint (journey segment id) the player is standing at, if any. */
  nearby: string | null
  /** The checkpoint whose panel is open. While set, the player doesn't move. */
  openSegment: string | null
  /** The current vehicle ('walk' = on foot). */
  vehicle: VehicleId
  /** The country the player is in. */
  country: Country
  /** A pending fast-travel request; `seq` changes on every request, so travelling to the same place twice works. */
  travel: { segmentId: string; seq: number } | null
  /** The touch joystick's direction (0 when it isn't pushed). */
  stick: { x: number; z: number }
  /** Rendering quality, lowered by the PerformanceMonitor on slow devices. */
  quality: Quality
  /** Where (x, z) the player first landed, and whether they have set off from there (fast travel counts). */
  origin: [number, number] | null
  moved: boolean
}

const initialState: GameState = {
  player: [0, 0, 0],
  grounded: false,
  nearby: null,
  openSegment: null,
  vehicle: 'walk',
  country: journey[0].country,
  travel: null,
  stick: { x: 0, z: 0 },
  quality: 'high',
  origin: null,
  moved: false,
}

/** Game state shared between the 3D world and the HTML around it (prompt, panels, fast travel). */
export const gameStore = createStore<GameState>(() => initialState)

/** How far (m) from where the player first landed counts as having set off. */
export const MOVED_DISTANCE = 1.5

/**
 * A jump this long (m) between two updates is a fast travel, not a move: even driving (16 m/s) on a very slow frame
 * (0.5 s) covers less, and stops are further apart than this.
 */
const TELEPORT_JUMP = 10

// Notes where the player first lands, then when they have moved MOVED_DISTANCE from there. Fast travel does not count
// (it starts again from where the player arrives): the visitor has not learnt to move yet.
gameStore.subscribe((s, prev) => {
  if (s.moved) return
  const anchor = () => gameStore.setState({ origin: [s.player[0], s.player[2]] })
  if (!s.origin) {
    if (s.grounded) anchor()
    return
  }
  if (Math.hypot(s.player[0] - prev.player[0], s.player[2] - prev.player[2]) > TELEPORT_JUMP) return anchor()
  if (Math.hypot(s.player[0] - s.origin[0], s.player[2] - s.origin[1]) > MOVED_DISTANCE) gameStore.setState({ moved: true })
})

export const openCheckpoint = (segmentId: string) => gameStore.setState({ openSegment: segmentId })
export const closeCheckpoint = () => gameStore.setState({ openSegment: null })
export const travelTo = (segmentId: string) =>
  gameStore.setState((s) => ({ travel: { segmentId, seq: (s.travel?.seq ?? 0) + 1 } }))
/** Back to a fresh game (the world was unmounted, e.g. the player left Home). */
export const resetGame = () => gameStore.setState(initialState, true)

export interface RenderInfo {
  calls: number
  triangles: number
}
/** Written by RenderStats in the world (not React state: it changes every frame). */
export const renderInfo: RenderInfo = { calls: 0, triangles: 0 }

declare global {
  interface Window {
    /** Read-only hook for end-to-end tests. */
    __aboutMeGame?: {
      player: () => Vec3
      grounded: () => boolean
      nearby: () => string | null
      vehicle: () => VehicleId
      country: () => Country
      quality: () => Quality
      /** Draw calls and triangles of the last rendered frame. */
      renderInfo: () => RenderInfo
      /** Cars whose detailed model has arrived (set by modelLoader). */
      modelsReady?: () => string[]
    }
  }
}

if (typeof window !== 'undefined') {
  window.__aboutMeGame = {
    player: () => gameStore.getState().player,
    grounded: () => gameStore.getState().grounded,
    nearby: () => gameStore.getState().nearby,
    vehicle: () => gameStore.getState().vehicle,
    country: () => gameStore.getState().country,
    quality: () => gameStore.getState().quality,
    renderInfo: () => renderInfo,
  }
}
