// Where the rooms are, and how quickly you fade into one. Pure data (tested without WebGL);
// Interior.tsx and BuildingEntry.tsx draw it. Each building's own room is in rooms.ts.
import type { Level, Vec3 } from './layout.ts'

/** Where the room you are in is: far from the road (it is shown only while you are inside), on its own ground. */
export function interiorOrigin(level: Level): Vec3 {
  return [level.road.fromX - 400, 0, 0]
}

/** How long the screen takes to fade to black, or back (s). */
export const FADE_TIME = 0.3
