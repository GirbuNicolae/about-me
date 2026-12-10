// Where the rooms are, the quick walk up to a building's door, and the fade into the room. Pure data (tested without WebGL);
// Interior.tsx and BuildingEntry.tsx draw it. Each building's own room is in rooms.ts.
import { BUILDING_FRONT_Z, type BusStop, type Level, SIDEWALK_OUTER, type Vec3 } from './layout.ts'

/** Where the room you are in is: far from the road (it is shown only while you are inside), on its own ground. */
export function interiorOrigin(level: Level): Vec3 {
  return [level.road.fromX - 400, 0, 0]
}

/** How long the screen takes to fade to black, or back (s). */
export const FADE_TIME = 0.3

/** Body centre above the feet (as the player's). */
export const BODY_HEIGHT = 0.85
/** Walking speed (m/s) to the door: brisk. */
export const WALK_IN_SPEED = 7
/** The walk never takes longer than this (s): from further away it is quicker. */
export const MAX_WALK_IN = 0.8

/** Where the walk to a stop's building ends: in its doorway (one door per building, so shared by neighbouring stops of one company). */
export function doorPoint(stop: BusStop): Vec3 {
  return [stop.doorX, BODY_HEIGHT, BUILDING_FRONT_Z - 0.8]
}

/** The way from `from` to a building's door: to the foot of its path, then straight up it. */
export function walkInRoute(from: Vec3, stop: BusStop): Vec3[] {
  const door = doorPoint(stop)
  const foot: Vec3 = [door[0], BODY_HEIGHT, Math.min(from[2], -SIDEWALK_OUTER + 0.4)]
  return [[from[0], BODY_HEIGHT, from[2]], foot, door]
}

const legLength = (a: Vec3, b: Vec3) => Math.hypot(b[0] - a[0], b[2] - a[2])
const routeLength = (route: Vec3[]) => route.slice(1).reduce((sum, p, i) => sum + legLength(route[i], p), 0)

/** How long the walk along `route` takes (s). */
export function walkInTime(route: Vec3[]): number {
  return Math.min(routeLength(route) / WALK_IN_SPEED, MAX_WALK_IN)
}

/** Where the walker is `t` seconds into the walk along `route` (an even pace), and its heading. */
export function walkInAt(route: Vec3[], t: number): { position: Vec3; heading: number } {
  const total = walkInTime(route)
  let left = routeLength(route) * (total === 0 ? 1 : Math.min(Math.max(t / total, 0), 1))
  for (let i = 1; i < route.length; i++) {
    const [a, b] = [route[i - 1], route[i]]
    const leg = legLength(a, b)
    if (leg === 0) continue
    const heading = Math.atan2(b[0] - a[0], b[2] - a[2])
    if (left <= leg || i === route.length - 1) {
      const k = Math.min(left / leg, 1)
      return { position: [a[0] + (b[0] - a[0]) * k, BODY_HEIGHT, a[2] + (b[2] - a[2]) * k], heading }
    }
    left -= leg
  }
  return { position: route[route.length - 1], heading: Math.PI }
}
