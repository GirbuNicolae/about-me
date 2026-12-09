// The one room every building opens into, and the walk from the road to a building's door. Pure data (tested
// without WebGL); Interior.tsx and BuildingEntry.tsx draw it.
import { BUILDING_FRONT_Z, type BusStop, type Level, type Vec3 } from './layout.ts'

/** Where the room is: far from the road (it is shown only while you are inside), on its own ground. */
export function interiorOrigin(level: Level): Vec3 {
  return [level.road.fromX - 400, 0, 0]
}

/** The room's inside size: x across, y up, z deep. Its back wall is at z = -depth / 2. */
export const ROOM = { width: 10, height: 3.4, depth: 10 }

/** Where the figure stands in the room (feet), relative to the room's centre on the floor. */
export const ROOM_SPOT: Vec3 = [-0.4, 0, -2.2]

/** Body centre above the feet (as the player's physics capsule). */
export const BODY_HEIGHT = 0.85

/**
 * The camera in the room: near the front wall, looking at the desk and the back wall. With motion it drifts slowly
 * from side to side (`time` in seconds); `calm` keeps it still. The stop's card covers the right of a wide screen
 * and the bottom of a narrow one (`aspect` = width / height), so the view moves the room left, or up, out of its way.
 */
export function interiorView(level: Level, time: number, calm: boolean, aspect = 16 / 9): { position: Vec3; lookAt: Vec3 } {
  const [ox, oy, oz] = interiorOrigin(level)
  const drift = calm ? 0 : Math.sin(time * 0.25) * 0.4
  const wide = aspect > 1
  const x = ox + (wide ? 1.8 : 0)
  return {
    position: [x + drift, oy + 2.2, oz + ROOM.depth / 2 - 0.6],
    lookAt: [x + drift * 0.4, oy + (wide ? 1.1 : 0.5), oz - ROOM.depth / 2 + 1],
  }
}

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
