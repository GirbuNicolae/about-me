import type { Leg, VehicleId } from '../../content.ts'
import { JUMP_DISTANCE, JUMP_HEIGHT } from '../physics.ts'

export type Vec3 = [number, number, number]

export interface Platform {
  id: string
  kind: 'island' | 'step' | 'road'
  /** Centre of the box. */
  position: Vec3
  /** Full width (x), height (y), depth (z). */
  size: Vec3
  /** The journey segment an island stands for. */
  segmentId?: string
  /** Its name, shown on the island's sign. */
  label?: string
  /** Islands: the ride for this stop of the journey. */
  vehicle?: VehicleId
}

/** Where the ride changes: a garage pad on the island, swapping `previous` for `vehicle` as you cross it. */
export interface GaragePad {
  segmentId: string
  /** x of the pad's centre (it spans the island's depth). */
  x: number
  vehicle: VehicleId
  previous: VehicleId
}

export interface Level {
  platforms: Platform[]
  islands: Platform[]
  pads: GaragePad[]
  spawn: Vec3
  /** x of the far edge of the last island. */
  endX: number
}

export const ISLAND = { width: 10, depth: 10, thickness: 1 }
export const STEP = { width: 3, depth: 4, thickness: 0.6 }
/** Distance between island centres. */
export const ISLAND_SPACING = 18
/** Every other crossing has a raised stepping stone, so there is some actual platforming. */
export const STEP_RISE = 0.8
export const ROAD = { width: 5, thickness: 0.4, overlap: 0.3 }
export const PAD = { size: 3 }
/** The garage pad sits this far before the island's centre, so arriving at the centre (fast travel) is past it. */
export const PAD_OFFSET = 2.5

/** Top surface y of a platform. */
export const topOf = (p: Platform) => p.position[1] + p.size[1] / 2

/**
 * Lays out one country: an island per journey segment along the road (+x), with a stepping stone
 * between each pair. All geometry is derived from the data, so a new job in content.ts adds an island.
 */
export function buildLevel(leg: Leg, startX = 0): Level {
  const platforms: Platform[] = []
  const islands: Platform[] = []
  const pads: GaragePad[] = []

  leg.segments.forEach((segment, i) => {
    const x = startX + i * ISLAND_SPACING
    const island: Platform = {
      id: `island-${segment.id}`,
      kind: 'island',
      position: [x, -ISLAND.thickness / 2, 0],
      size: [ISLAND.width, ISLAND.thickness, ISLAND.depth],
      segmentId: segment.id,
      label: segment.label,
      vehicle: segment.vehicle,
    }
    islands.push(island)
    platforms.push(island)

    const previous = leg.segments[i - 1]?.vehicle
    if (previous && previous !== segment.vehicle) {
      pads.push({ segmentId: segment.id, x: x - PAD_OFFSET, vehicle: segment.vehicle, previous })
    }

    if (i < leg.segments.length - 1 && segment.vehicle !== 'walk') {
      // Leaving in a car: a flat road to the next island (cars don't jump).
      platforms.push({
        id: `road-${segment.id}`,
        kind: 'road',
        position: [x + ISLAND_SPACING / 2, -ROAD.thickness / 2, 0],
        size: [ISLAND_SPACING - ISLAND.width + 2 * ROAD.overlap, ROAD.thickness, ROAD.width],
      })
    } else if (i < leg.segments.length - 1) {
      const rise = i % 2 === 0 ? STEP_RISE : 0
      platforms.push({
        id: `step-${segment.id}`,
        kind: 'step',
        position: [x + ISLAND_SPACING / 2, rise - STEP.thickness / 2, 0],
        size: [STEP.width, STEP.thickness, STEP.depth],
      })
    }
  })

  const first = islands[0]
  const last = islands[islands.length - 1]
  return {
    platforms,
    islands,
    pads,
    spawn: [first.position[0] - ISLAND.width / 4, 1.5, 0],
    endX: last.position[0] + ISLAND.width / 2,
  }
}

/** Horizontal gaps and height differences between consecutive platforms along the road. */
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

/** Margins keep the level comfortably inside what the controller can do. */
export const isJumpable = ({ gap, rise }: { gap: number; rise: number }) =>
  gap <= JUMP_DISTANCE * 0.6 && rise <= JUMP_HEIGHT * 0.75

/** Where to put a player who fell: above the last island they had reached. */
export function respawnPoint(level: Level, x: number): Vec3 {
  const reached = level.islands.filter((i) => i.position[0] - ISLAND.width / 2 <= x)
  const island = reached[reached.length - 1] ?? level.islands[0]
  return [island.position[0], 1.5, 0]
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
 * The ride at road position x: the vehicle of the last island reached, except before that island's garage pad,
 * where it is still the previous one. Fast travel and respawns land past the pad.
 */
export function vehicleAt(level: Level, x: number): VehicleId {
  const reached = level.islands.filter((i) => i.position[0] - ISLAND.width / 2 <= x)
  const island = reached[reached.length - 1] ?? level.islands[0]
  const pad = level.pads.find((p) => p.segmentId === island.segmentId)
  if (pad && x < pad.x) return pad.previous
  return island.vehicle ?? 'walk'
}

/** Height of the invisible barrier along each kerb of a road. */
export const KERB_WALL = 1.2

/**
 * The two invisible barriers along a road's kerbs (centre + half-extents), which keep cars on the road.
 * They stop where the road meets the islands, so they never stick out onto them.
 */
export function kerbWalls(road: Platform): { position: Vec3; halfExtents: Vec3 }[] {
  const [l, h, w] = road.size
  const [x, y, z] = road.position
  return [-1, 1].map((side) => ({
    position: [x, y + h / 2 + KERB_WALL / 2, z + side * (w / 2 - 0.1)],
    halfExtents: [l / 2 - ROAD.overlap, KERB_WALL / 2, 0.1],
  }))
}
