// Pure maths for driving: cars speed up and slow down smoothly and turn towards where they're going.

export const DRIVE_SPEED = 16
/** Speeding up (units/s²). */
export const DRIVE_ACCEL = 20
/** Slowing down when no key is held (units/s²). */
export const DRIVE_BRAKE = 32
/** How fast the body turns to face its heading (1/s). */
export const TURN_RATE = 10

export interface Flat {
  x: number
  z: number
}

/** The car's next ground velocity: moves the current one towards `dir * DRIVE_SPEED` by at most accel × dt. */
export function driveVelocity(current: Flat, dir: Flat, dt: number): Flat {
  const target = { x: dir.x * DRIVE_SPEED, z: dir.z * DRIVE_SPEED }
  const dx = target.x - current.x
  const dz = target.z - current.z
  const gap = Math.hypot(dx, dz)
  const rate = dir.x === 0 && dir.z === 0 ? DRIVE_BRAKE : DRIVE_ACCEL
  const step = rate * dt
  if (gap <= step) return target
  return { x: current.x + (dx / gap) * step, z: current.z + (dz / gap) * step }
}

/** Turns an angle towards `target` along the shorter way round, exponentially (frame-rate independent). */
export function turnToward(current: number, target: number, rate: number, dt: number): number {
  const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current))
  return current + diff * (1 - Math.exp(-rate * dt))
}

/** Half the road's width (z): the centre of each lane is this far from the centre line. Right-hand traffic. */
export const LANE = 1.5
/** How quickly a car slides across into its lane (1/s). */
const LANE_PULL = 4
/** The fastest a car moves sideways while changing lane (units/s). */
const LANE_SPEED = 5

/** Which way a car faces along the road: +1 towards the finish (+x), -1 back. */
export type Heading = 1 | -1

/**
 * A car on the road: it only goes along it (the x of `inputX`, -1..1), never sideways. Facing +x it keeps to the
 * right-hand lane (z = +LANE, the near side), facing -x to the other one; it eases across when it turns round, and
 * keeps its lane while stopped.
 */
export function laneDrive(current: Flat, inputX: number, z: number, heading: Heading, dt: number): { velocity: Flat; heading: Heading } {
  const along = Math.max(-1, Math.min(1, inputX))
  const next: Heading = along > 0 ? 1 : along < 0 ? -1 : heading
  const { x } = driveVelocity(current, { x: along, z: 0 }, dt)
  const vz = Math.max(-LANE_SPEED, Math.min(LANE_SPEED, (next * LANE - z) * LANE_PULL))
  return { velocity: { x, z: vz }, heading: next }
}
