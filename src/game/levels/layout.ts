import { type Building, type Country, type JourneySegment, jobById, type Leg, type VehicleId } from '../../content.ts'

export type Vec3 = [number, number, number]

/**
 * A bus stop: one per journey segment, along the road. The shelter (with the stop's name) stands beside the
 * road, and the stop's building behind it.
 */
export interface BusStop {
  segmentId: string
  label: string
  /** Where along the road (x) the stop is. */
  x: number
  /** The vehicle for this part of the journey ('walk' = on foot). */
  vehicle: VehicleId
  /** The country it is in, and its place in that country (for the flag-colour accents). */
  country: Country
  indexInCountry: number
  /** The building behind the shelter. */
  building: Building
  /** The same for every stop of one company (so its building keeps its colours): the company, else the segment id. */
  company: string
  /** The country's flag colours. */
  flag: readonly [string, string, string]
  /** Whether the flag carries a coat of arms (Moldova's). */
  flagEmblem: boolean
  /** The name over the building's entrance. */
  sign: string
  /** Where along the road (x) its building's entrance is: at the stop, or in the middle of a shared building. */
  doorX: number
}

/**
 * The name over a stop's building: its own sign, else the company, else the stop's label (for a school, its name as
 * people say it: "Academy of Economic Studies").
 */
export function buildingSign(segment: JourneySegment): string {
  if (segment.building.sign) return segment.building.sign
  return (segment.jobId && jobById(segment.jobId)?.company) || segment.label
}

/** A border on the road between two countries: crossing x enters `country`. */
export interface Border {
  x: number
  country: Country
  previous: Country
}

/**
 * Where a car's time on the journey starts: just before the stop of the job where it started (or at the border, for a
 * car you leave a country in). Its parking is there, across the road (see `parkings`).
 */
export interface VehicleChange {
  /** The stop it comes just before, or for a change on the way out of a country (`Leg.leaveIn`), the stop just after. */
  segmentId: string
  x: number
  vehicle: VehicleId
  previous: VehicleId
}

/** The stretch of road in one country (used to tell which country you are in; nothing is drawn for it). */
export interface Verge {
  country: Country
  fromX: number
  toX: number
}

/** The "Ask me" info kiosk beside the first stop: standing at it opens the chat. */
export interface Kiosk {
  x: number
}

export interface Level {
  /** The single straight road, from the start to the finish: x from `road.fromX` to `road.toX`, top at y = 0. */
  road: { fromX: number; toX: number }
  /**
   * Past the finish the road goes on, closed by a road-works fence at `fromX` (= `road.toX`, where the end wall is):
   * seen, never reached.
   */
  ahead: { fromX: number; toX: number }
  /** Before the start the road comes from somewhere too, closed by a roadblock at `toX` (= `road.fromX`): seen, never reached. */
  behind: { fromX: number; toX: number }
  stops: BusStop[]
  verges: Verge[]
  vehicleChanges: VehicleChange[]
  borders: Border[]
  /** Halfway between the first two stops, when there are two. */
  kiosk: Kiosk | null
  spawn: Vec3
}

/** The road: width (z) and thickness; its top surface is y = 0. */
export const ROAD = { width: 6, thickness: 0.4 }
/** Distance between two stops in the same country. */
export const STOP_SPACING = 9
/** Distance between the last stop of one country and the first stop of the next (over the water). */
export const BORDER_SPACING = 14
/** How much road there is before the first stop and after the last. */
export const ROAD_END = 6
/** How much closed road is drawn before the start, behind the roadblock. */
export const ROAD_BEHIND = 40
/** A stop's checkpoint covers this far either side of it along the road. */
export const STOP_REACH = 3
/** What `checkpointAt` returns at the kiosk (not a journey segment: it opens the chat). */
export const ASK_KIOSK_ID = 'ask-me'
/** The kiosk covers this far either side of it: exactly the gap between the first two stops' reaches. */
export const KIOSK_REACH = STOP_SPACING / 2 - STOP_REACH
/** How far above the road a checkpoint still counts (so a small bump doesn't flicker the prompt). */
export const CHECKPOINT_REACH = 3
/** The vehicle changes this far before the stop, so arriving at the stop (fast travel) is past it. */
export const CHANGE_OFFSET = 2.5
/** The shelter stands just behind the far kerb (z < 0); its back is about 0.7 behind this. */
export const SHELTER_Z = -(ROAD.width / 2 + 1.4)
/** The shelter stands this far along the road from its stop (x), so the way to the building's door is clear. */
export const SHELTER_OFFSET_X = -2.6
/** The front of each stop's building, behind the shelter. */
export const BUILDING_FRONT_Z = SHELTER_Z - 1.2
/** The grass along the road reaches this far either side of its centre line. */
export const VERGE_HALF_DEPTH = 14
/** How far the closed road goes on past the finish (it fades into the fog). */
export const ROAD_AHEAD = 70
/** The pavement along each side of the road: from the kerb out to this far from the centre line. */
export const SIDEWALK_OUTER = ROAD.width / 2 + 1.6
/** Where a country's leaving vehicle (`Leg.leaveIn`) is swapped in: this far past its last stop, on the border line. */
export const LEAVE_OFFSET = BORDER_SPACING / 2
/** The grass along the road reaches this far past a country's first and last stops. */
const VERGE_END = 6

/**
 * Lays out the journey along one straight road (+x): a bus stop per segment, STOP_SPACING apart within a
 * country and BORDER_SPACING across a border (the border is halfway). All of it is derived from the data, so a new
 * job in content.ts adds a stop.
 */
export function buildWorld(legs: Leg[], startX = 0): Level {
  const stops: BusStop[] = []
  const verges: Verge[] = []
  const vehicleChanges: VehicleChange[] = []
  const borders: Border[] = []
  let x = startX
  let previous: VehicleId | undefined

  legs.forEach((leg, legIndex) => {
    const fromX = x
    leg.segments.forEach((segment, i) => {
      if (i > 0) x += STOP_SPACING
      stops.push({
        segmentId: segment.id,
        label: segment.label,
        x,
        vehicle: segment.vehicle,
        country: leg.country,
        indexInCountry: i,
        building: segment.building,
        company: (segment.jobId && jobById(segment.jobId)?.company) || segment.id,
        flag: leg.flagColours,
        flagEmblem: leg.flagEmblem ?? false,
        sign: buildingSign(segment),
        doorX: x,
      })
      if (previous && previous !== segment.vehicle) {
        vehicleChanges.push({ segmentId: segment.id, x: x - CHANGE_OFFSET, vehicle: segment.vehicle, previous })
      }
      previous = segment.vehicle
    })
    // A vehicle for leaving the country: swapped in past the last stop's reach, before the land ends.
    const next = legs[legIndex + 1]
    if (leg.leaveIn && next && previous !== leg.leaveIn.vehicle) {
      vehicleChanges.push({ segmentId: next.segments[0].id, x: x + LEAVE_OFFSET, vehicle: leg.leaveIn.vehicle, previous: previous! })
      previous = leg.leaveIn.vehicle
    }
    verges.push({ country: leg.country, fromX: fromX - VERGE_END, toX: x + VERGE_END })
    if (next) {
      borders.push({ x: x + BORDER_SPACING / 2, country: next.country, previous: leg.country })
      x += BORDER_SPACING
    }
  })

  // Neighbouring stops of one company share a building, entered in its middle.
  for (const site of groupSites(stops)) for (const stop of site.stops) stop.doorX = site.x

  const first = stops[0].x
  const kiosk = stops.length > 1 && stops[1].x - first === STOP_SPACING ? { x: first + STOP_SPACING / 2 } : null
  const end = stops[stops.length - 1].x + ROAD_END
  // The last country's land goes on with the closed road.
  verges[verges.length - 1].toX = end + ROAD_AHEAD
  // And the first country's land goes back along the closed road before the start.
  const start = first - ROAD_END
  verges[0].fromX = start - ROAD_BEHIND
  return {
    road: { fromX: start, toX: end },
    ahead: { fromX: end, toX: end + ROAD_AHEAD },
    behind: { fromX: start - ROAD_BEHIND, toX: start },
    stops,
    verges,
    vehicleChanges,
    borders,
    kiosk,
    spawn: [first - 2, 0, WALK_Z],
  }
}

/** How high over the road the stop prompt's pointer is: just above a building's entrance canopy, or the kiosk. */
export const PROMPT_HEIGHT = 2.5

/**
 * The point the stop prompt floats over, for what the player is at (`nearby`, as in the game store): just above the
 * stop's building entrance, or above the kiosk. Null when at neither.
 */
export function promptAnchorPoint(level: Level, nearby: string | null): Vec3 | null {
  if (nearby === null) return null
  if (nearby === ASK_KIOSK_ID) return level.kiosk ? [level.kiosk.x, PROMPT_HEIGHT, SHELTER_Z] : null
  const stop = level.stops.find((s) => s.segmentId === nearby)
  return stop ? [stop.doorX, PROMPT_HEIGHT, BUILDING_FRONT_Z] : null
}

/**
 * Where a stop's building stands: centred on the stop along the road, its front at BUILDING_FRONT_Z, on the grass.
 * `depth` is the building's footprint depth (see BUILDING_FOOTPRINT in buildings.ts).
 */
export function buildingPosition(stop: BusStop, depth: number): Vec3 {
  return [stop.x, GRASS_TOP, BUILDING_FRONT_Z - depth / 2]
}

/**
 * One building on the road: one stop's, or one shared by neighbouring stops with the same name (two roles at one
 * company), spanning all of them with a door at each stop and the name once.
 */
export interface BuildingSite {
  stops: BusStop[]
  /** The centre of the building along the road. */
  x: number
}

/** The buildings along the road: neighbouring stops (one STOP_SPACING apart, same country) with the same name share one. */
export const buildingSites = (level: Level): BuildingSite[] => groupSites(level.stops)

function groupSites(stops: BusStop[]): BuildingSite[] {
  const sites: BuildingSite[] = []
  for (const stop of stops) {
    const site = sites[sites.length - 1]
    const prev = site?.stops[site.stops.length - 1]
    if (prev && prev.sign === stop.sign && prev.country === stop.country && stop.x - prev.x === STOP_SPACING) {
      site.stops.push(stop)
      site.x = (site.stops[0].x + stop.x) / 2
    } else {
      sites.push({ stops: [stop], x: stop.x })
    }
  }
  return sites
}

/** A stop's accent colour (the shelter's stripe, the building's canopy): its country's flag colours in turn. */
export const stopAccent = (stop: BusStop) => stop.flag[stop.indexInCountry % 3]

/** Where buildings, trees and benches stand: on the floor, level with the road's top (no raised land). */
export const GRASS_TOP = 0
/** The plain, flat floor everything stands on; the road lies on it, a little above, so the two never share a plane. */
export const FLOOR_Y = -0.03

/** One country on its own (used by tests). */
export const buildLevel = (leg: Leg, startX = 0) => buildWorld([leg], startX)

/**
 * The road as one box: centre and full size. `withClosed` adds the closed stretches before the start and past the
 * finish (drawn, not walked).
 */
export function roadBox(level: Level, withClosed = false): { position: Vec3; size: Vec3 } {
  const fromX = withClosed ? level.behind.fromX : level.road.fromX
  const toX = withClosed ? level.ahead.toX : level.road.toX
  return { position: [(fromX + toX) / 2, -ROAD.thickness / 2, 0], size: [toX - fromX, ROAD.thickness, ROAD.width] }
}

/** The pavements' top: a little above the road's (y = 0). */
export const PAVEMENT_TOP = 0.15
/** The middle of the far pavement: where you stand on foot when you arrive somewhere. */
export const WALK_Z = -(ROAD.width / 2 + SIDEWALK_OUTER) / 2

/** The near side's ground reaches back to here (the pavement, and the parking bays cut into it): just inside the fence. */
export const NEAR_BACK = SIDEWALK_OUTER + 0.5
/** A parking bay across the road (near side) with the car of that part of the journey; a zebra crossing beside it. */
export interface Parking {
  x: number
  car: Exclude<VehicleId, 'walk'>
  /** The zebra crossing that leads to it from the buildings' side. */
  crossingX: number
}
/** Where a parked car stands across the road (z), facing +x. */
export const PARKED_Z = ROAD.width / 2 + 1.1
/** A bay is this long (x) each side of its car. */
export const BAY_HALF_LENGTH = 3
/** The crossing is this far before its parking, and this wide each side of its middle. */
export const CROSSING_OFFSET = 5.2
export const CROSSING_HALF_WIDTH = 1.2
/** Walking this close to a parked car (along the road) gets you in. */
export const GET_IN_REACH = 1.5
/** ...and this close to its line (z). */
const GET_IN_DEPTH = 1.2
/** Getting out, you step onto the near pavement this far behind the car. */
export const GET_OUT_BACK = GET_IN_REACH + 1
/** One parking per car, where its part of the journey starts. */
export const parkings = (level: Level): Parking[] =>
  level.vehicleChanges
    .filter((c): c is VehicleChange & { vehicle: Parking['car'] } => c.vehicle !== 'walk')
    .filter((c, i, all) => all.findIndex((o) => o.vehicle === c.vehicle) === i)
    .map((c) => ({ x: c.x, car: c.vehicle, crossingX: c.x - CROSSING_OFFSET }))

/** Where cars have been left (x, on the near side at PARKED_Z), when not in their own bay. */
export type ParkedCars = Partial<Record<Parking['car'], number>>

/** Every car's x where it stands: where you left it, else its bay. */
export const parkedCars = (level: Level, moved: ParkedCars): { car: Parking['car']; x: number }[] =>
  parkings(level).map((p) => ({ car: p.car, x: moved[p.car] ?? p.x }))

/** The parked car you have walked up to (on foot, beside it on the near side), if any: walking there gets you in. */
export function carAt(level: Level, moved: ParkedCars, [x, , z]: Vec3): { car: Parking['car']; x: number } | null {
  if (Math.abs(z - PARKED_Z) > GET_IN_DEPTH) return null
  return parkedCars(level, moved).find((c) => Math.abs(x - c.x) <= GET_IN_REACH) ?? null
}

/** A building's door (the street lamps keep clear of it). */
export interface DoorPath {
  /** The door's x (the middle of a shared building). */
  x: number
  /** The stop whose building it is (a shared building: its first stop). */
  segmentId: string
}

/** One path per building (shared buildings have one door). */
export const doorPaths = (level: Level): DoorPath[] =>
  groupSites(level.stops).map((site) => ({ x: site.stops[0].doorX, segmentId: site.stops[0].segmentId }))

/**
 * What the player is at, on the road or its far pavement: a stop (within STOP_REACH, its segment id) or the kiosk (within
 * KIOSK_REACH, ASK_KIOSK_ID), if any.
 */
export function checkpointAt(level: Level, [x, y, z]: Vec3): string | null {
  if (Math.abs(z) > SIDEWALK_OUTER || y < 0 || y > CHECKPOINT_REACH) return null
  const stop = level.stops.find((s) => Math.abs(x - s.x) <= STOP_REACH)
  if (stop) return stop.segmentId
  return level.kiosk && Math.abs(x - level.kiosk.x) < KIOSK_REACH ? ASK_KIOSK_ID : null
}

/** The lit mat on the far pavement in front of each stop's building: stepping onto it takes you in. Its middle (z). */
export const DOOR_MAT_Z = -(SIDEWALK_OUTER - 0.35)
/** It reaches this far either side of the stop (x), and this deep (z). */
export const DOOR_MAT_HALF_WIDTH = 0.7
export const DOOR_MAT_DEPTH = 0.7
/** You are on the mat once your centre is this far back on the pavement (walking along it, at WALK_Z, you are not). */
const ON_MAT_Z = DOOR_MAT_Z + DOOR_MAT_DEPTH / 2 - 0.1

/** The stop whose door mat you are standing on, if any. */
export function doorMatAt(level: Level, [x, , z]: Vec3): string | null {
  if (z > ON_MAT_Z) return null
  return level.stops.find((s) => Math.abs(x - s.x) <= DOOR_MAT_HALF_WIDTH)?.segmentId ?? null
}

/** Where to put the player when they fast-travel to a stop: on foot, at the front of the pavement, off its door mat. */
export function arrivalPoint(level: Level, segmentId: string): Vec3 | undefined {
  const stop = level.stops.find((s) => s.segmentId === segmentId)
  return stop && [stop.x, 0, -(ROAD.width / 2 + 0.3)]
}

/** The vehicle at road position x: set by the last change point passed (so going back undoes it). */
export function vehicleAt(level: Level, x: number): VehicleId {
  const changes = level.vehicleChanges.filter((c) => c.x <= x)
  if (changes.length > 0) return changes[changes.length - 1].vehicle
  return level.stops[0].vehicle
}

/**
 * The journey step at road position x: the last stop reached (within STOP_REACH of it, or past it), else the first.
 * The figure wears that step's outfit.
 */
export function stepAt(level: Level, x: number): string {
  const reached = level.stops.filter((s) => s.x - STOP_REACH <= x)
  return (reached.length > 0 ? reached[reached.length - 1] : level.stops[0]).segmentId
}

/** The country at road position x: the one whose border you last crossed. */
export function countryAt(level: Level, x: number): Country {
  const crossed = level.borders.filter((b) => b.x <= x)
  return crossed.length > 0 ? crossed[crossed.length - 1].country : level.stops[0].country
}

/** How far along the road (0 to 1, between the first and last stop) x is, with the stops evenly spaced. */
export function journeyFraction(level: Level, x: number): number {
  const xs = level.stops.map((s) => s.x)
  const last = xs.length - 1
  if (last <= 0 || x <= xs[0]) return 0
  if (x >= xs[last]) return 1
  const i = xs.findIndex((sx, k) => x >= sx && x < xs[k + 1])
  return (i + (x - xs[i]) / (xs[i + 1] - xs[i])) / last
}
