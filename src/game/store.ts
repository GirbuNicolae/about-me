import { createStore } from 'zustand/vanilla'
import { type Country, journey, type VehicleId } from '../content.ts'
import type { ParkedCars, Parking, Vec3 } from './levels/layout.ts'
import type { Quality } from './quality.ts'
import { soundEngine } from '../lib/sound.ts'

/**
 * Going into a stop's building (stepping onto its path, or Go in): walking up to the door and fading ('entering'),
 * in the room ('inside'), or on the way back out ('leaving'). With reduced motion it goes straight from one to the next.
 */
export type InsidePhase = 'entering' | 'inside' | 'leaving'

export interface GameState {
  player: Vec3
  grounded: boolean
  /** The checkpoint (journey segment id) the player is standing at, if any. */
  nearby: string | null
  /** The stop whose building the player is going into, is in, or is leaving. While set, the player doesn't move. */
  inside: { segmentId: string; phase: InsidePhase } | null
  /** Where the figure walking in is (up the path to the door), while it walks. */
  walkIn: Vec3 | null
  /** Where you are in the room (world coordinates, feet), while inside a building. */
  roomPos: Vec3 | null
  /** The thing to read you are standing at in the room: its heading, its text, its short label, and where its pill floats (world). */
  nearItem: { id: string; name: string; note: string; label: string; top: Vec3 } | null
  /**
   * The things to read (their ids) you have stood at, per building (segment id): their floating markers go, leaving a
   * dimmer ring on the floor. Kept when you leave and come back in (until the game resets).
   */
  seen: Record<string, string[]>
  /** The current vehicle ('walk' = on foot). */
  vehicle: VehicleId
  /** Cars left somewhere other than their own bay (their x). */
  parked: ParkedCars
  /** The parked car you are standing beside, on foot (E/Enter gets in). */
  nearCar: Parking['car'] | null
  /** The journey step (segment id) the player has reached: what the figure wears. */
  step: string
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
  inside: null,
  walkIn: null,
  roomPos: null,
  nearItem: null,
  seen: {},
  vehicle: 'walk',
  parked: {},
  nearCar: null,
  step: journey[0].segments[0].id,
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

/** Go into a stop's building (the screen fades first). */
export const enterBuilding = (segmentId: string) => {
  if (!gameStore.getState().inside) gameStore.setState({ inside: { segmentId, phase: 'entering' } })
}
/** Faded out: now in the room. */
export const arriveInside = () =>
  gameStore.setState((s) => (s.inside?.phase === 'entering' ? { inside: { ...s.inside, phase: 'inside' }, walkIn: null } : {}))
/** Head back out (from the door or the room). */
export const leaveBuilding = () =>
  gameStore.setState((s) => (s.inside && s.inside.phase !== 'leaving' ? { inside: { ...s.inside, phase: 'leaving' } } : {}))
/** Back on the road. */
export const leftBuilding = () => gameStore.setState({ inside: null, walkIn: null, roomPos: null, nearItem: null })
/** Fast travel; from inside a building, straight back out to the road first. */
export const travelTo = (segmentId: string) =>
  gameStore.setState((s) => ({ travel: { segmentId, seq: (s.travel?.seq ?? 0) + 1 }, inside: null, walkIn: null, roomPos: null, nearItem: null }))
/** Get into the parked car you are beside (Walker puts you at its wheel). */
export const getInCar = () =>
  gameStore.setState((s) => (s.vehicle === 'walk' && s.nearCar && !s.inside ? { vehicle: s.nearCar, nearCar: null } : {}))
/** Get out of the car, wherever you are: it stays parked there (Walker puts you on the pavement beside it). */
export const exitCar = () =>
  gameStore.setState((s) =>
    s.vehicle === 'walk' || s.inside ? {} : { vehicle: 'walk', parked: { ...s.parked, [s.vehicle]: s.player[0] } },
  )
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
      /** The building the player is in or going into, and how far along. */
      inside: () => GameState['inside']
      /** Where you are in the room, and the item you are at, while inside. */
      roomPos: () => Vec3 | null
      nearItem: () => string | null
      vehicle: () => VehicleId
      /** The parked car you are beside, on foot. */
      nearCar: () => string | null
      country: () => Country
      quality: () => Quality
      /** Draw calls and triangles of the last rendered frame. */
      renderInfo: () => RenderInfo
      /** Cars whose detailed model has arrived (set by modelLoader). */
      modelsReady?: () => string[]
      /** The recorded effects decoded so far (sound on), with their lengths in seconds. */
      soundsLoaded: () => Record<string, number>
    }
  }
}

if (typeof window !== 'undefined') {
  window.__aboutMeGame = {
    player: () => gameStore.getState().player,
    grounded: () => gameStore.getState().grounded,
    nearby: () => gameStore.getState().nearby,
    inside: () => gameStore.getState().inside,
    roomPos: () => gameStore.getState().roomPos,
    nearItem: () => gameStore.getState().nearItem?.name ?? null,
    vehicle: () => gameStore.getState().vehicle,
    nearCar: () => gameStore.getState().nearCar,
    country: () => gameStore.getState().country,
    quality: () => gameStore.getState().quality,
    renderInfo: () => renderInfo,
    soundsLoaded: () => soundEngine()?.loaded() ?? {},
  }
}
