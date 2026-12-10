import type { Part } from './buildings.ts'
import { doorPaths, type Level, parkingSpaces, ROAD, SHELTER_OFFSET_X, SPACE_LENGTH } from './layout.ts'

/** Street lamps stand this far apart along each side, the two sides staggered by half that. */
export const LAMP_SPACING = 12
export const LAMP_HEIGHT = 3.6
/** On the pavement, just behind the kerb; the arm reaches out over the road. */
export const LAMP_Z = ROAD.width / 2 + 0.3
const ARM = 0.9
/** The far side keeps clear of the shelters (beside each stop), the paths to the doors and the kiosk. */
const CLEARANCE = 2.2

export interface Lamp {
  x: number
  /** 1: the near pavement (+z); -1: the far one, by the stops. */
  side: 1 | -1
}

/** Where the street lamps stand: along both sides of the open road, out of the way of shelters, doors, the kiosk and parked cars. */
export function streetLamps(level: Level): Lamp[] {
  const { fromX, toX } = level.road
  const blocked = [
    ...level.stops.map((s) => s.x + SHELTER_OFFSET_X),
    ...doorPaths(level).map((d) => d.x),
    ...(level.kiosk ? [level.kiosk.x] : []),
  ]
  const lamps: Lamp[] = []
  // The near side is all parking: its lamps stand on the lines between spaces, every other one.
  parkingSpaces(level).forEach((x, i) => {
    if (i % 2 === 0) lamps.push({ x: x - SPACE_LENGTH / 2, side: 1 })
  })
  for (let x = fromX + 3 + LAMP_SPACING / 2; x <= toX - 1; x += LAMP_SPACING) {
    if (blocked.every((b) => Math.abs(b - x) > CLEARANCE)) lamps.push({ x, side: -1 })
  }
  return lamps
}

const METAL = '#3f4247'

/** A lamp's post, arm and hood (the bulb under the hood is drawn apart, so it can glow at night). */
export function lampParts({ x, side }: Lamp): Part[] {
  const z = side * LAMP_Z
  const armZ = z - side * (ARM / 2)
  return [
    { shape: 'box', size: [0.12, LAMP_HEIGHT, 0.12], position: [x, LAMP_HEIGHT / 2, z], colour: METAL },
    { shape: 'box', size: [0.08, 0.08, ARM], position: [x, LAMP_HEIGHT - 0.04, armZ], colour: METAL },
    { shape: 'box', size: [0.34, 0.1, 0.5], position: [x, LAMP_HEIGHT - 0.06, z - side * ARM], colour: METAL },
  ]
}

/** Where the bulb hangs (under the hood) and the middle of the pool of light it throws on the road. */
export function lampBulb({ x, side }: Lamp): { bulb: [number, number, number]; pool: [number, number] } {
  const z = side * (LAMP_Z - ARM)
  return { bulb: [x, LAMP_HEIGHT - 0.14, z], pool: [x, z] }
}
