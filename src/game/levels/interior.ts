// Where the rooms are, and the walk from the road to a building's door. Pure data (tested without WebGL);
// Interior.tsx and BuildingEntry.tsx draw it. Each building's own room is in rooms.ts.
import { BUILDING_FRONT_Z, type BusStop, type Level, type Vec3 } from './layout.ts'

/** Where the room you are in is: far from the road (it is shown only while you are inside), on its own ground. */
export function interiorOrigin(level: Level): Vec3 {
  return [level.road.fromX - 400, 0, 0]
}

/** Body centre above the feet (as the player's physics capsule). */
export const BODY_HEIGHT = 0.85

/** Walking speed (m/s) from the road to the door: slower than playing, so it reads as a stroll. */
export const WALK_IN_SPEED = 4
/** How long the screen takes to fade to black, or back (s). */
export const FADE_TIME = 0.35

/** Where the walk to a stop's building ends: in its doorway (one door per building, so shared by neighbouring stops of one company). */
export function doorPoint(stop: BusStop): Vec3 {
  return [stop.doorX, BODY_HEIGHT, BUILDING_FRONT_Z - 0.8]
}

/** How long the walk from `from` to `to` takes (s). */
export function walkInTime(from: Vec3, to: Vec3): number {
  return Math.hypot(to[0] - from[0], to[2] - from[2]) / WALK_IN_SPEED
}

/** Where the walker is `t` seconds into the walk from `from` to `to` (straight, at an even pace), and its heading. */
export function walkInAt(from: Vec3, to: Vec3, t: number): { position: Vec3; heading: number } {
  const total = walkInTime(from, to)
  const k = total === 0 ? 1 : Math.min(Math.max(t / total, 0), 1)
  return {
    position: [from[0] + (to[0] - from[0]) * k, BODY_HEIGHT, from[2] + (to[2] - from[2]) * k],
    heading: Math.atan2(to[0] - from[0], to[2] - from[2]),
  }
}
