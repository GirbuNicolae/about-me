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
  /** Where the axles are along the car (z), and how far each wheel's centre is from the middle (x). */
  axles: { front: number; rear: number }
  wheelX: number
  /** The glass-and-roof part on top. */
  cabin: { length: number; height: number; /** Centre offset along the car; negative = towards the back. */ offset: number }
}

/**
 * The real cars' published dimensions, in millimetres. Overall length, width (without mirrors) and height, the
 * wheelbase and front overhang, tyre diameter and width (from the tyre size), track (between the tyres' centres),
 * ground clearance, the belt line (where the side windows start) and where the roof runs (from the front bumper).
 */
export interface RealCar {
  length: number
  width: number
  height: number
  wheelbase: number
  frontOverhang: number
  tyre: { diameter: number; width: number }
  track: number
  clearance: number
  belt: number
  roof: { from: number; to: number }
}

export const realCars: Record<CarId, RealCar> = {
  // VW Polo 5-door (6R, 2009–2014): 185/60 R15.
  'polo-2010': {
    length: 3970, width: 1682, height: 1462, wheelbase: 2470, frontOverhang: 805,
    tyre: { diameter: 603, width: 185 }, track: 1460, clearance: 150, belt: 1000, roof: { from: 1850, to: 3650 },
  },
  // VW Jetta Hybrid (Mk6, 2013): 205/55 R16.
  'jetta-hybrid-2013': {
    length: 4644, width: 1778, height: 1453, wheelbase: 2651, frontOverhang: 900,
    tyre: { diameter: 631, width: 205 }, track: 1540, clearance: 150, belt: 975, roof: { from: 2050, to: 3300 },
  },
  // Renault Mégane Grandtour / estate (III, 2010): 205/55 R16. Height of the roof, without the rails.
  'megane-sw-2010': {
    length: 4559, width: 1804, height: 1470, wheelbase: 2703, frontOverhang: 880,
    tyre: { diameter: 631, width: 205 }, track: 1550, clearance: 150, belt: 980, roof: { from: 2000, to: 4400 },
  },
  // Lexus CT200h (2012): 215/45 R17.
  'ct200h-2012': {
    length: 4320, width: 1765, height: 1430, wheelbase: 2600, frontOverhang: 905,
    tyre: { diameter: 625, width: 215 }, track: 1530, clearance: 140, belt: 960, roof: { from: 2000, to: 3550 },
  },
  // Hyundai Tucson plug-in hybrid (NX4, 2021): 235/60 R18.
  'tucson-2021': {
    length: 4500, width: 1865, height: 1650, wheelbase: 2680, frontOverhang: 925,
    tyre: { diameter: 739, width: 235 }, track: 1615, clearance: 180, belt: 1170, roof: { from: 2050, to: 3950 },
  },
}

/**
 * The game's cars are the real ones at 76% scale, so they fit the roads and keep the player in proportion; every
 * ratio (length to height, wheelbase, wheel size) is the real car's. Model names, years and colours come from
 * `vehicles` in content.ts. No logos, by design.
 */
export const CAR_SCALE = 0.76

/** Millimetres on the real car → game units. */
export const mm = (value: number) => (value * CAR_SCALE) / 1000

function toShape(r: RealCar): CarShape {
  const length = mm(r.length)
  const z = (fromFront: number) => length / 2 - mm(fromFront)
  const roofLength = mm(r.roof.to - r.roof.from)
  return {
    length,
    width: mm(r.width),
    bodyHeight: mm(r.belt - r.clearance),
    clearance: mm(r.clearance),
    wheelRadius: mm(r.tyre.diameter / 2),
    axles: { front: z(r.frontOverhang), rear: z(r.frontOverhang + r.wheelbase) },
    wheelX: mm(r.track / 2),
    cabin: { length: roofLength, height: mm(r.height - r.belt), offset: z((r.roof.from + r.roof.to) / 2) },
  }
}

/** Body style per car (hatchback, sedan, estate, compact hybrid hatchback, SUV), from the real dimensions. */
export const carShapes = Object.fromEntries(
  (Object.keys(realCars) as CarId[]).map((id) => [id, toShape(realCars[id])]),
) as Record<CarId, CarShape>

/** Overall height of a car from the ground to its roof. */
export const carHeight = (s: CarShape) => s.clearance + s.bodyHeight + s.cabin.height

/**
 * The wheels' next angle (radians, about the axle) after rolling at `speed` (m/s) for `dt` s: the distance over the
 * radius. Kept within one turn, so it never grows big enough to lose precision.
 */
export function wheelSpin(angle: number, speed: number, radius: number, dt: number): number {
  return (angle + (speed * dt) / radius) % (Math.PI * 2)
}
