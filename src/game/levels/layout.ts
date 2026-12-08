import type { Country, Leg, VehicleId } from '../../content.ts'

export type Vec3 = [number, number, number]

export interface Platform {
  id: string
  kind: 'island' | 'road'
  /** Centre of the box. */
  position: Vec3
  /** Full width (x), height (y), depth (z). */
  size: Vec3
  /** The journey segment an island stands for. */
  segmentId?: string
  /** Its name, shown on the island's sign. */
  label?: string
  /** Islands: the vehicle for this stop of the journey ('walk' = on foot). */
  vehicle?: VehicleId
  /** Islands: the country it is in, and its place in that country (for the flag-colour accents). */
  country?: Country
  indexInCountry?: number
}

/** A border on a bridge between two countries: crossing x enters `country`. */
export interface Border {
  x: number
  country: Country
  previous: Country
}

/**
 * Where the vehicle changes: the point of the journey (on the island of the job where you got it) at which the figure
 * turns into `vehicle`, or back into `previous` when you go the other way. Nothing marks it in the world.
 */
export interface VehicleChange {
  segmentId: string
  /** x where the vehicle changes (across the whole width of the island). */
  x: number
  vehicle: VehicleId
  previous: VehicleId
}

export interface Level {
  platforms: Platform[]
  islands: Platform[]
  vehicleChanges: VehicleChange[]
  borders: Border[]
  spawn: Vec3
  /** x of the far edge of the last island. */
  endX: number
}

export const ISLAND = { width: 10, depth: 10, thickness: 1 }
/** Distance between island centres. */
export const ISLAND_SPACING = 18
export const ROAD = { width: 5, thickness: 0.4, overlap: 0.3 }
/** The vehicle changes this far before the island's centre, so arriving at the centre (fast travel) is past it. */
export const CHANGE_OFFSET = 2.5

/** Distance between the last island of one country and the first of the next: a long border bridge. */
export const BRIDGE_SPACING = 40

/** Top surface y of a platform. */
export const topOf = (p: Platform) => p.position[1] + p.size[1] / 2

const road = (id: string, fromX: number, toX: number): Platform => ({
  id,
  kind: 'road',
  position: [(fromX + toX) / 2, -ROAD.thickness / 2, 0],
  size: [toX - fromX - ISLAND.width + 2 * ROAD.overlap, ROAD.thickness, ROAD.width],
})

/**
 * Lays out the journey along one continuous road (+x): an island per segment, joined by roads, and a long road
 * bridge with the border in the middle between countries. There are no gaps: walls along every edge keep you on
 * the road, so you can't fall. All geometry is derived from the data, so a new job in content.ts adds an island.
 */
export function buildWorld(legs: Leg[], startX = 0): Level {
  const platforms: Platform[] = []
  const islands: Platform[] = []
  const vehicleChanges: VehicleChange[] = []
  const borders: Border[] = []
  let x = startX
  let previous: VehicleId | undefined

  legs.forEach((leg, legIndex) => {
    leg.segments.forEach((segment, i) => {
      const island: Platform = {
        id: `island-${segment.id}`,
        kind: 'island',
        position: [x, -ISLAND.thickness / 2, 0],
        size: [ISLAND.width, ISLAND.thickness, ISLAND.depth],
        segmentId: segment.id,
        label: segment.label,
        vehicle: segment.vehicle,
        country: leg.country,
        indexInCountry: i,
      }
      islands.push(island)
      platforms.push(island)

      if (previous && previous !== segment.vehicle) {
        vehicleChanges.push({ segmentId: segment.id, x: x - CHANGE_OFFSET, vehicle: segment.vehicle, previous })
      }
      previous = segment.vehicle

      const lastInLeg = i === leg.segments.length - 1
      if (lastInLeg && legIndex < legs.length - 1) {
        // Border bridge to the next country.
        const next = x + BRIDGE_SPACING
        platforms.push(road(`bridge-${segment.id}`, x, next))
        borders.push({ x: (x + next) / 2, country: legs[legIndex + 1].country, previous: leg.country })
        x = next
      } else if (!lastInLeg) {
        const next = x + ISLAND_SPACING
        platforms.push(road(`road-${segment.id}`, x, next))
        x = next
      }
    })
  })

  const first = islands[0]
  const last = islands[islands.length - 1]
  return {
    platforms,
    islands,
    vehicleChanges,
    borders,
    spawn: [first.position[0] - ISLAND.width / 4, 1.5, 0],
    endX: last.position[0] + ISLAND.width / 2,
  }
}

/** One country on its own (used by tests). */
export const buildLevel = (leg: Leg, startX = 0) => buildWorld([leg], startX)

/** Horizontal gaps (negative = overlap) and height differences between consecutive platforms along the road. */
export function crossings(level: Level): { gap: number; rise: number }[] {
  const sorted = [...level.platforms].sort((a, b) => a.position[0] - b.position[0])
  return sorted.slice(1).map((p, i) => {
    const prev = sorted[i]
    return {
      gap: p.position[0] - p.size[0] / 2 - (prev.position[0] + prev.size[0] / 2),
      rise: topOf(p) - topOf(prev),
    }
  })
}

/** Where to put the player when they fast-travel to an island: just above its centre. */
export function arrivalPoint(level: Level, segmentId: string): Vec3 | undefined {
  const island = level.islands.find((i) => i.segmentId === segmentId)
  return island && [island.position[0], 1.5, 0]
}

/** How far above an island's surface its checkpoint still counts (so a jump doesn't flicker the prompt). */
export const CHECKPOINT_REACH = 3

/** The checkpoint (segment id) whose island the player is standing on or just above, if any. */
export function checkpointAt(level: Level, [x, y, z]: Vec3): string | null {
  for (const island of level.islands) {
    const [cx, , cz] = island.position
    const [w, , d] = island.size
    const top = topOf(island)
    if (Math.abs(x - cx) <= w / 2 && Math.abs(z - cz) <= d / 2 && y >= top && y <= top + CHECKPOINT_REACH) {
      return island.segmentId ?? null
    }
  }
  return null
}

/**
 * The vehicle at road position x: the vehicle of the last island reached, except before that island's change point,
 * where it is still the previous one. Fast travel lands past it.
 */
export function vehicleAt(level: Level, x: number): VehicleId {
  const reached = level.islands.filter((i) => i.position[0] - ISLAND.width / 2 <= x)
  const island = reached[reached.length - 1] ?? level.islands[0]
  const change = level.vehicleChanges.find((c) => c.segmentId === island.segmentId)
  if (change && x < change.x) return change.previous
  return island.vehicle ?? 'walk'
}

/** Height of the invisible walls along every edge: well above the highest jump, so nothing can go over them. */
export const WALL_HEIGHT = 4
const WALL_HALF_THICKNESS = 0.1

export interface Wall {
  position: Vec3
  halfExtents: Vec3
}

/**
 * The two invisible walls along a road's kerbs. They stop where the road meets the islands, so they never stick
 * out onto them.
 */
export function kerbWalls(road: Platform): Wall[] {
  const [l, h, w] = road.size
  const [x, y, z] = road.position
  return [-1, 1].map((side) => ({
    position: [x, y + h / 2 + WALL_HEIGHT / 2, z + side * (w / 2 - WALL_HALF_THICKNESS)],
    halfExtents: [l / 2 - ROAD.overlap, WALL_HEIGHT / 2, WALL_HALF_THICKNESS],
  }))
}

/**
 * The invisible walls round an island: along its front and back, and across its ends, leaving an opening the
 * width of the road where a road joins it (the first and last islands are closed at their outer end).
 */
export function islandWalls(level: Level): Wall[] {
  const walls: Wall[] = []
  const t = WALL_HALF_THICKNESS
  const y = WALL_HEIGHT / 2
  level.islands.forEach((island, i) => {
    const [cx, , cz] = island.position
    const [w, , d] = island.size
    const base = topOf(island)
    for (const side of [-1, 1]) {
      walls.push({ position: [cx, base + y, cz + side * (d / 2 - t)], halfExtents: [w / 2, y, t] })
    }
    for (const end of [-1, 1]) {
      const ex = cx + end * (w / 2 - t)
      const joined = end === -1 ? i > 0 : i < level.islands.length - 1
      if (!joined) {
        walls.push({ position: [ex, base + y, cz], halfExtents: [t, y, d / 2] })
        continue
      }
      // Either side of the road's opening.
      const half = (d / 2 - ROAD.width / 2) / 2
      for (const side of [-1, 1]) {
        walls.push({ position: [ex, base + y, cz + side * (ROAD.width / 2 + half)], halfExtents: [t, y, half] })
      }
    }
  })
  return walls
}

/** The country at road position x: the one whose border you last crossed. */
export function countryAt(level: Level, x: number): Country {
  const crossed = level.borders.filter((b) => b.x <= x)
  return crossed.length > 0 ? crossed[crossed.length - 1].country : (level.islands[0].country as Country)
}
