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
