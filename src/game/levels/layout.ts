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
export const ROAD_END = 12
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

/** Where buildings and trees stand: on the floor, level with the road's top (no raised land). */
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

/** The near side's ground reaches back to here (the row of parking spaces): just inside the fence. */
export const NEAR_BACK = SIDEWALK_OUTER + 0.5
/** A car of the journey and where it waits at first: the parking space nearest where its part of the journey starts. */
export interface Parking {
  x: number
  car: Exclude<VehicleId, 'walk'>
}
/** Where a parked car stands across the road (z), facing +x. */
export const PARKED_Z = ROAD.width / 2 + 1.1
/** Across the road from the buildings, the whole near side is one row of parking spaces, each this long (x). */
export const SPACE_LENGTH = 5
/** Walking this close to a parked car (along the road) lets you get in. */
export const GET_IN_REACH = 1.5
/** ...and this close to its line (z). */
const GET_IN_DEPTH = 1.2

/** The middle (x) of every parking space, along the open road. */
export function parkingSpaces(level: Level): number[] {
  const from = level.road.fromX + 1
  const to = level.road.toX - 1
  const n = Math.floor((to - from) / SPACE_LENGTH)
  const start = (from + to) / 2 - (n * SPACE_LENGTH) / 2
  return Array.from({ length: n }, (_, i) => start + SPACE_LENGTH * (i + 0.5))
}

/** The free space nearest x (none of `taken` stands in it). */
export function freeSpaceNear(level: Level, taken: number[], x: number): number {
  const free = parkingSpaces(level).filter((s) => taken.every((t) => Math.abs(t - s) > SPACE_LENGTH / 2))
  return free.reduce((best, s) => (Math.abs(s - x) < Math.abs(best - x) ? s : best), free[0] ?? x)
}

/** One car per change in the journey, each in its own space, nearest where its part of the journey starts. */
export function parkings(level: Level): Parking[] {
  const out: Parking[] = []
  for (const c of level.vehicleChanges) {
    if (c.vehicle === 'walk' || out.some((p) => p.car === c.vehicle)) continue
    out.push({ car: c.vehicle, x: freeSpaceNear(level, out.map((p) => p.x), c.x) })
  }
  return out
}

/** Where cars have been left (x, on the near side at PARKED_Z), when not in their first space. */
export type ParkedCars = Partial<Record<Parking['car'], number>>

/** Every car's x where it stands: where you left it, else its first space. */
export const parkedCars = (level: Level, moved: ParkedCars): { car: Parking['car']; x: number }[] =>
  parkings(level).map((p) => ({ car: p.car, x: moved[p.car] ?? p.x }))

/** Where a car you get out of at x parks: the nearest space no other car stands in. */
export function parkingFor(level: Level, moved: ParkedCars, car: Parking['car'], x: number): number {
  const others = parkedCars(level, moved).filter((c) => c.car !== car).map((c) => c.x)
  return freeSpaceNear(level, others, x)
}

/** Where the small "Enter / E" hint floats over a parked car you are beside. */
export function carHintPoint(level: Level, moved: ParkedCars, car: Parking['car']): Vec3 | null {
  const at = parkedCars(level, moved).find((c) => c.car === car)
  return at ? [at.x, 1.9, PARKED_Z] : null
}

/** The parked car you are beside (on foot, on the near side), if any: E/Enter gets you in. */
export function carAt(level: Level, moved: ParkedCars, [x, , z]: Vec3): { car: Parking['car']; x: number } | null {
  if (Math.abs(z - PARKED_Z) > GET_IN_DEPTH) return null
  return parkedCars(level, moved).find((c) => Math.abs(x - c.x) <= GET_IN_REACH) ?? null
}

/** A building's door, with its path to the pavement (the street lamps keep clear of it). */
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

/** The paved path from the back of the far pavement up to each building's door is this wide each side of the door (x). */
export const DOOR_PATH_HALF_WIDTH = 0.8
/** You are on a path (and go in) once your centre is this far back: at the back of the pavement, not walking along it. */
const ON_PATH_Z = -SIDEWALK_OUTER + 0.5

/**
 * The stop whose building's path you have stepped onto, if any: walking onto it takes you in. A shared building has
 * one door; you go in to the stop of it you last reached (else its first).
 */
export function doorPathAt(level: Level, [x, , z]: Vec3): string | null {
  if (z > ON_PATH_Z) return null
  const site = groupSites(level.stops).find((s) => Math.abs(x - s.stops[0].doorX) <= DOOR_PATH_HALF_WIDTH)
  if (!site) return null
  const reached = stepAt(level, x)
  return (site.stops.find((s) => s.segmentId === reached) ?? site.stops[0]).segmentId
}

/** Where to put the player when they fast-travel to a stop: on foot, at the front of the pavement, off its door's path. */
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
