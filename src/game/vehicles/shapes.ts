import type { VehicleId } from '../../content.ts'

export type CarId = Exclude<VehicleId, 'walk'>

/** Proportions of a low-poly car. Lengths along the car (z, front = +z); the player is about 1.7 tall. */
export interface CarShape {
  length: number
  width: number
  /** Height of the lower body (bonnet/boot line). */
  bodyHeight: number
  /** Gap under the body. */
  clearance: number
  wheelRadius: number
  /** The glass-and-roof part on top. */
  cabin: { length: number; height: number; /** Centre offset along the car; negative = towards the back. */ offset: number }
}

const hatchback: CarShape = {
  length: 3,
  width: 1.5,
  bodyHeight: 0.5,
  clearance: 0.22,
  wheelRadius: 0.28,
  cabin: { length: 1.65, height: 0.5, offset: -0.4 },
}

/**
 * Body style per car: hatchback, sedan, estate, compact hybrid hatchback, SUV.
 * (Model names, years and colours come from `vehicles` in content.ts.) No logos, by design.
 */
export const carShapes: Record<CarId, CarShape> = {
  'polo-2010': hatchback,
  'jetta-hybrid-2013': {
    length: 3.5,
    width: 1.55,
    bodyHeight: 0.5,
    clearance: 0.22,
    wheelRadius: 0.29,
    // Cabin in the middle, with a boot behind it.
    cabin: { length: 1.6, height: 0.5, offset: -0.15 },
  },
  'megane-sw-2010': {
    length: 3.5,
    width: 1.55,
    bodyHeight: 0.5,
    clearance: 0.22,
    wheelRadius: 0.29,
    // Long roof that runs to the back: an estate.
    cabin: { length: 2.25, height: 0.52, offset: -0.5 },
  },
  'ct200h-2012': {
    ...hatchback,
    length: 3.15,
    // Lower, sleeker roof than the Polo.
    cabin: { length: 1.75, height: 0.44, offset: -0.35 },
  },
  'tucson-2021': {
    length: 3.4,
    width: 1.7,
    bodyHeight: 0.72,
    clearance: 0.34,
    wheelRadius: 0.37,
    cabin: { length: 2.05, height: 0.56, offset: -0.4 },
  },
}

/** Overall height of a car from the ground to its roof. */
export const carHeight = (s: CarShape) => s.clearance + s.bodyHeight + s.cabin.height

/**
 * The wheels' next angle (radians, about the axle) after rolling at `speed` (m/s) for `dt` s: the distance over the
 * radius. Kept within one turn, so it never grows big enough to lose precision.
 */
export function wheelSpin(angle: number, speed: number, radius: number, dt: number): number {
  return (angle + (speed * dt) / radius) % (Math.PI * 2)
}
