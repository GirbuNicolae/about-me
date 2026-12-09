// The building behind each bus stop: built from a few coloured boxes and roofs, merged into one geometry with
// vertex colours so a whole building is a single draw call. No logos; the name board over the entrance (its text
// drawn by Building.tsx) is placed by `signSpot`.
import { BoxGeometry, type BufferGeometry, Color, ConeGeometry, ExtrudeGeometry, Float32BufferAttribute, IcosahedronGeometry, OctahedronGeometry, Shape, Vector2 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Building as ContentBuilding } from '../../content.ts'
import type { Vec3 } from './layout.ts'

/**
 * The ground a building may cover, centred on its position: x across (along the road), z deep. Its front faces +z
 * (the road) and touches the footprint's front edge.
 */
export const BUILDING_FOOTPRINT = { width: 9, depth: 6 }
/** Buildings are drawn at this scale: small, and all about the same size, so the trip stays short. */
export const BUILDING_SCALE = 0.7
/** The ground a building covers on the road, as drawn (its footprint at BUILDING_SCALE). */
export const BUILDING_SITE = { width: BUILDING_FOOTPRINT.width * BUILDING_SCALE, depth: BUILDING_FOOTPRINT.depth * BUILDING_SCALE }
/** Height of one storey. */
export const FLOOR_HEIGHT = 1.4

/**
 * A building as drawn: the content's building, and for one shared by neighbouring stops (an office only) how much
 * wider it is, to reach behind all of their shelters. It keeps one entrance, in the middle.
 */
export type Building = ContentBuilding & { span?: number }

export type Part =
  /** A box, centred on `position`. */
  | { shape: 'box'; size: Vec3; position: Vec3; colour: string }
  /** A gable roof: a triangular prism, ridge along x; `size` is [length, height, span], `position` its base centre. */
  | { shape: 'gable'; size: Vec3; position: Vec3; colour: string }
  /** A four-sided pyramid roof: `size` is [width, height, depth] of its base and tip, `position` its base centre. */
  | { shape: 'pyramid'; size: Vec3; position: Vec3; colour: string }
  /** A low-poly ball (a tree's crown: 20 faces), stretched to `size`, centred on `position`. */
  | { shape: 'ball'; size: Vec3; position: Vec3; colour: string }
  /** An even cheaper ball (a bush: 8 faces), stretched to `size`, centred on `position`. */
  | { shape: 'gem'; size: Vec3; position: Vec3; colour: string }

export interface BuildingStyle {
  /** Picks the wall colour, so the same company keeps the same building along the road. */
  seed: string
  /** The country's flag colours, left to right. */
  flag: readonly [string, string, string]
  /** The flag carries a coat of arms on its middle band (Moldova's eagle with its shield). */
  emblem?: boolean
  /** The stop's accent colour (one of the flag colours, as on the shelter). */
  accent: string
}

const OFFICE_WALLS = ['#d6d3d1', '#cbd5e1', '#e7d8c9', '#d1d5db', '#e2e8f0']
const WINDOW = '#3b5b7a'
const FRAME = '#475569'
const DOOR = '#5b3a29'

function hash(text: string) {
  let h = 0
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return h
}

const box = (size: Vec3, position: Vec3, colour: string): Part => ({ shape: 'box', size, position, colour })

/** A row of windows across a front wall at height `y` (window centre), leaving room for the doors at x = `doors`. */
function windowRow(width: number, frontZ: number, y: number, count: number, doors: number[] = []): Part[] {
  const gap = width / count
  return Array.from({ length: count }, (_, i) => -width / 2 + gap * (i + 0.5))
    .filter((x) => doors.every((door) => Math.abs(x - door) > Math.max(gap * 0.6, 1.2)))
    .map((x) => box([gap * 0.55, 0.75, 0.08], [x, y, frontZ + 0.04], WINDOW))
}

/**
 * A flag of three vertical bands flying from a pole's top at (x, y, z), left edge at the pole; with `style.emblem`,
 * the coat of arms on the middle band: a golden-brown eagle holding a red and blue shield.
 */
function flagParts(style: BuildingStyle, x: number, y: number, z: number): Part[] {
  const [band, height] = [0.36, 0.85]
  const parts = style.flag.map((colour, i) => box([band, height, 0.05], [x + 0.05 + band * (i + 0.5), y, z], colour))
  if (style.emblem) {
    const [cx, f] = [x + 0.05 + band * 1.5, z + 0.035]
    const EAGLE = '#a8743a'
    parts.push(
      box([0.08, 0.34, 0.02], [cx, y, f], EAGLE),
      ...[-1, 1].map((side) => box([0.1, 0.22, 0.02], [cx + side * 0.09, y + 0.05, f], EAGLE)),
      box([0.05, 0.06, 0.02], [cx, y + 0.2, f], EAGLE),
      box([0.12, 0.08, 0.02], [cx, y - 0.01, f + 0.01], style.flag[2]),
      box([0.12, 0.08, 0.02], [cx, y - 0.09, f + 0.01], style.flag[0]),
    )
  }
  return parts
}

function home(style: BuildingStyle): Part[] {
  const [w, h, d] = [6, 2.8, 4.4]
  return [
    box([w, h, d], [0, h / 2, 0], '#f3e8d2'),
    { shape: 'gable', size: [w + 0.5, 1.8, d + 0.6], position: [0, h, 0], colour: '#b45309' },
    box([0.6, 1.4, 0.6], [1.7, h + 1.3, -0.7], '#78716c'),
    box([1, 1.9, 0.08], [0, 0.95, d / 2 + 0.04], DOOR),
    box([1.3, 0.12, 0.5], [0, 2.05, d / 2 + 0.25], style.accent),
    ...windowRow(w, d / 2, 1.5, 3, [0]),
  ]
}

function office(building: Building, style: BuildingStyle): Part[] {
  const floors = Math.max(1, building.floors ?? 2)
  const [w, d] = [8 + (building.span ?? 0), 4.6]
  const columns = Math.round(w / 2)
  const h = floors * FLOOR_HEIGHT + 0.3
  const walls = OFFICE_WALLS[hash(style.seed) % OFFICE_WALLS.length]
  const parts: Part[] = []
  if (building.glass) {
    parts.push(box([w, h, d], [0, h / 2, 0], '#6f97b8'))
    // A light band at every floor.
    for (let f = 1; f <= floors; f++) parts.push(box([w + 0.1, 0.14, d + 0.1], [0, f * FLOOR_HEIGHT, 0], '#e2e8f0'))
  } else {
    parts.push(box([w, h, d], [0, h / 2, 0], walls))
    for (let f = 1; f < floors; f++) parts.push(...windowRow(w, d / 2, f * FLOOR_HEIGHT + 0.75, columns))
    parts.push(...windowRow(w, d / 2, 0.85, columns, [0]))
  }
  parts.push(
    // Roof edge, entrance and a canopy in the stop's colour
    box([w + 0.3, 0.25, d + 0.3], [0, h + 0.12, 0], FRAME),
    box([1.6, 1.9, 0.08], [0, 0.95, d / 2 + 0.06], '#1e293b'),
    box([2.4, 0.14, 0.9], [0, 2.1, d / 2 + 0.45], style.accent),
  )
  return parts
}

function studio(style: BuildingStyle): Part[] {
  const [w, h, d] = [8.6, 3.2, 4.4]
  const bulbs = Array.from({ length: 9 }, (_, i) => box([0.18, 0.18, 0.18], [-2.4 + i * 0.6, 2.32, d / 2 + 1.15], '#fde68a'))
  return [
    box([w, h, d], [0, h / 2, 0], '#1f2937'),
    box([w + 0.2, 0.2, d + 0.2], [0, h + 0.1, 0], '#111827'),
    // Marquee over the door, lined with light bulbs
    box([5.4, 0.35, 1.3], [0, 2.55, d / 2 + 0.6], style.accent),
    ...bulbs,
    box([2, 2, 0.08], [0, 1, d / 2 + 0.04], '#7f1d1d'),
    ...[-1, 1].map((side) => box([1.6, 1.1, 0.08], [side * 3, 1.5, d / 2 + 0.04], '#f59e0b')),
  ]
}

function school(style: BuildingStyle): Part[] {
  const [w, d] = [8, 4.6]
  const h = 2 * FLOOR_HEIGHT + 0.5
  return [
    box([w, h, d], [0, h / 2, 0], '#f2c79b'),
    box([w + 0.3, 0.25, d + 0.3], [0, h + 0.12, 0], '#9a3412'),
    ...windowRow(w, d / 2, 0.95, 4, [0]),
    ...windowRow(w, d / 2, FLOOR_HEIGHT + 0.95, 4),
    // Porch: two pillars and a gable over the door
    box([1.4, 1.9, 0.08], [0, 0.95, d / 2 + 0.04], DOOR),
    ...[-1, 1].map((side) => box([0.2, 2.2, 0.2], [side * 1.1, 1.1, d / 2 + 0.8], '#f8fafc')),
    { shape: 'gable', size: [2.8, 0.8, 1.2], position: [0, 2.2, d / 2 + 0.5], colour: style.accent },
    // Flagpole with the country's flag
    box([0.12, 5, 0.12], [3.3, 2.5, d / 2 + 0.3], '#e5e7eb'),
    ...flagParts(style, 3.3, 4.5, d / 2 + 0.3),
  ]
}

function college(style: BuildingStyle): Part[] {
  const [w, d] = [8.4, 4.6]
  const h = 2 * FLOOR_HEIGHT + 0.6
  return [
    box([w, h, d], [0, h / 2, 0], '#a9583e'),
    // White stone trim: base, a band between the floors and the cornice
    box([w + 0.1, 0.3, d + 0.1], [0, 0.15, 0], '#f1ede4'),
    box([w + 0.1, 0.12, d + 0.1], [0, FLOOR_HEIGHT + 0.1, 0], '#f1ede4'),
    box([w + 0.3, 0.3, d + 0.3], [0, h + 0.15, 0], '#f1ede4'),
    ...windowRow(w, d / 2, 0.95, 4, [0]),
    ...windowRow(w, d / 2, FLOOR_HEIGHT + 0.85, 4),
    // Clock tower at one end of the roof (the name board takes the rest)
    box([1.8, 1.6, 1.8], [2.9, h + 1.1, 0.6], '#a9583e'),
    { shape: 'pyramid', size: [2.1, 1.1, 2.1], position: [2.9, h + 1.9, 0.6], colour: '#334155' },
    box([1, 1, 0.06], [2.9, h + 1.1, 1.53], '#f8fafc'),
    box([0.08, 0.4, 0.04], [2.9, h + 1.25, 1.58], '#111827'),
    box([0.3, 0.08, 0.04], [3.02, h + 1.1, 1.58], '#111827'),
    // A flagpole on the tower
    box([0.08, 2, 0.08], [2.9, h + 2.9, 0.6], '#e5e7eb'),
    ...flagParts(style, 2.9, h + 3.45, 0.6),
    box([1.4, 1.9, 0.08], [0, 0.95, d / 2 + 0.04], DOOR),
    box([2.2, 0.14, 0.8], [0, 2.05, d / 2 + 0.4], style.accent),
  ]
}

function university(style: BuildingStyle): Part[] {
  const [w, h, d] = [8.6, 3.6, 4]
  const front = d / 2
  return [
    box([w, h, d], [0, h / 2, 0], '#e7e0d2'),
    box([w + 0.3, 0.3, d + 0.3], [0, h + 0.15, 0], '#cfc6b4'),
    // Portico: steps, six columns, an architrave and a pediment in front of the door
    box([6.4, 0.15, 1.8], [0, 0.075, front + 0.9], '#d6d3d1'),
    box([6, 0.15, 1.5], [0, 0.225, front + 0.75], '#e7e5e4'),
    ...[-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((x) => box([0.32, 2.6, 0.32], [x, 0.3 + 1.3, front + 1.1], '#f8fafc')),
    box([6, 0.7, 1.4], [0, 3.25, front + 0.7], '#f1ede4'),
    { shape: 'gable', size: [6.2, 0.9, 1.5], position: [0, 3.6, front + 0.7], colour: '#f1ede4' },
    box([1.5, 2.2, 0.08], [0, 1.4, front + 0.04], DOOR),
    ...[-1, 1].map((side) => box([1, 1.5, 0.08], [side * 3.7, 1.8, front + 0.04], WINDOW)),
    box([6.2, 0.12, 0.1], [0, 2.86, front + 1.43], style.accent),
    // Flag on the roof
    box([0.1, 2, 0.1], [3.3, h + 1.3, 0], '#e5e7eb'),
    ...flagParts(style, 3.3, h + 1.85, 0),
  ]
}

function post(style: BuildingStyle): Part[] {
  const [w, h, d] = [5.6, 3, 4.4]
  return [
    box([w, h, d], [0, h / 2, 0], '#f1f5f9'),
    { shape: 'pyramid', size: [w + 0.6, 1.6, d + 0.6], position: [0, h, 0], colour: '#475569' },
    box([w + 0.04, 0.4, d + 0.04], [0, 2.3, 0], style.accent),
    box([1.2, 1.9, 0.08], [0, 0.95, d / 2 + 0.04], '#1e3a8a'),
    ...windowRow(w, d / 2, 1.3, 3, [0]),
    // Postbox by the door
    box([0.55, 1.1, 0.45], [2.2, 0.55, d / 2 + 0.6], '#dc2626'),
  ]
}

/** The name board itself (dark, with a stripe in the stop's colour, on legs on a roof); its text is drawn on top. */
function signParts(building: Building, style: BuildingStyle): Part[] {
  const { position: [x, y, z], width, height, legs } = signSpot(building)
  return [
    box([width, height, 0.1], [x, y, z], '#111827'),
    box([width, 0.08, 0.1], [x, y - height / 2 - 0.04, z + 0.01], style.accent),
    ...(legs === undefined ? [] : [-1, 1].map((side) => box([0.12, legs, 0.12], [x + side * (width / 2 - 0.4), y - height / 2 - legs / 2, z - 0.05], FRAME))),
  ]
}

/** The parts of a building, standing on y = 0, centred on its footprint, front towards +z, with its name board. */
export function buildingParts(building: Building, style: BuildingStyle): Part[] {
  return [...bodyParts(building, style), ...signParts(building, style)]
}

function bodyParts(building: Building, style: BuildingStyle): Part[] {
  switch (building.kind) {
    case 'home':
      return home(style)
    case 'office':
      return office(building, style)
    case 'studio':
      return studio(style)
    case 'school':
      return school(style)
    case 'college':
      return college(style)
    case 'university':
      return university(style)
    case 'post':
      return post(style)
  }
}

/** Where a building's name board goes, in the same coordinates as `buildingParts`: its centre and size. */
export interface SignSpot {
  position: Vec3
  width: number
  height: number
  /** On the roof, standing on two legs this tall (otherwise flat on the front wall). */
  legs?: number
}

/** The name board: on the front wall over the door where there is room, else standing on the roof. */
export function signSpot(building: Building): SignSpot {
  switch (building.kind) {
    case 'home':
      return { position: [0, 2.48, 2.2 + 0.07], width: 2.6, height: 0.5 }
    case 'studio':
      return { position: [0, 2.95, 2.2 + 0.07], width: 5.4, height: 0.42 }
    case 'post':
      return { position: [0, 2.3, 2.2 + 0.1], width: 3.6, height: 0.36 }
    case 'university':
      return { position: [0, 3.26, 2 + 1.47], width: 5.7, height: 0.56 }
    case 'college':
      return { position: [-1.3, 2 * FLOOR_HEIGHT + 0.6 + 0.3 + 0.3 + 0.5, 1.6], width: 5.4, height: 1, legs: 0.3 }
    case 'office':
      // Between the ground floor and the first floor's windows, over the canopy (a tall tower's roof is out of view).
      return { position: [0, 2.85, 2.3 + 0.07], width: 5.6, height: 0.5 }
    case 'school':
      return { position: [0, 2 * FLOOR_HEIGHT + 0.5 + 0.25 + 0.3 + 0.5, 1.6], width: 6.4, height: 1, legs: 0.3 }
  }
}

/** How far the building is moved back so its front lines up with its footprint's (see `buildingGeometry`). */
export function frontShift(building: Building, style: BuildingStyle): number {
  const front = Math.max(...buildingParts(building, style).map((p) => p.position[2] + p.size[2] / 2))
  return BUILDING_FOOTPRINT.depth / 2 - front
}

function partGeometry(part: Part): BufferGeometry {
  const [sx, sy, sz] = part.size
  let g: BufferGeometry
  if (part.shape === 'box') {
    g = new BoxGeometry(sx, sy, sz).toNonIndexed()
    g.translate(...part.position)
  } else if (part.shape === 'gable') {
    // Triangle across the span (z), pushed out along the length (x).
    const outline = new Shape([new Vector2(-sz / 2, 0), new Vector2(sz / 2, 0), new Vector2(0, sy)])
    g = new ExtrudeGeometry(outline, { depth: sx, bevelEnabled: false }).toNonIndexed()
    g.translate(0, 0, -sx / 2)
    g.rotateY(Math.PI / 2)
    g.translate(...part.position)
  } else if (part.shape === 'ball' || part.shape === 'gem') {
    // (Already non-indexed, like every polyhedron.)
    g = part.shape === 'ball' ? new IcosahedronGeometry(0.5, 0) : new OctahedronGeometry(0.5, 0)
    g.scale(sx, sy, sz)
    g.translate(...part.position)
  } else {
    // A 4-sided cone turned so its edges line up with the walls, then stretched to the base's depth.
    g = new ConeGeometry(sx / Math.SQRT2, sy, 4).toNonIndexed()
    g.rotateY(Math.PI / 4)
    g.scale(1, 1, sz / sx)
    g.translate(part.position[0], part.position[1] + sy / 2, part.position[2])
  }
  g.deleteAttribute('uv')
  const colour = new Color(part.colour)
  const count = g.getAttribute('position').count
  g.setAttribute('color', new Float32BufferAttribute(Array.from({ length: count }, () => [colour.r, colour.g, colour.b]).flat(), 3))
  return g
}

const cache = new Map<string, BufferGeometry>()

/** Parts merged into one geometry with vertex colours (one draw call), cached under `key`. */
export function partsGeometry(key: string, parts: () => Part[]): BufferGeometry {
  const cached = cache.get(key)
  if (cached) return cached
  const pieces = parts().map(partGeometry)
  const merged = mergeGeometries(pieces)
  for (const p of pieces) p.dispose()
  merged.computeBoundingBox()
  merged.computeBoundingSphere()
  cache.set(key, merged)
  return merged
}

/**
 * A bus shelter's solid parts (posts, roof with a trim in the stop's colour, bench) and a bus-stop pole with a round
 * plate beside it, around the shelter's centre on the ground; the glass back is drawn separately. No name: the
 * building behind carries it.
 */
export function shelterParts(accent: string): Part[] {
  return [
    ...[-1, 1].map((side) => box([0.12, 2.4, 0.12], [side * 2.2, 1.2, 0.4], '#cbd5e1')),
    box([4.9, 0.14, 1.3], [0, 2.45, 0], '#334155'),
    box([4.9, 0.12, 0.08], [0, 2.32, 0.66], accent),
    box([3, 0.1, 0.4], [0, 0.45, -0.15], '#a16207'),
    // The pole, by the kerb end of the shelter, with its yellow plate and a green "H" bar
    box([0.1, 3, 0.1], [2.9, 1.5, 0.6], '#94a3b8'),
    box([0.9, 0.9, 0.06], [2.9, 3.1, 0.6], '#facc15'),
    box([0.5, 0.12, 0.07], [2.9, 3.1, 0.6], '#15803d'),
  ]
}

/** The yellow bus bay on the road at a stop: its two ends and the line along the far kerb, around the stop's x. */
export function bayParts(kerbZ: number): Part[] {
  return [
    ...[-1, 1].map((end) => box([0.15, 0.02, 1.4], [end * 3, 0.012, kerbZ + 0.9], '#facc15')),
    box([6.15, 0.02, 0.15], [0, 0.012, kerbZ + 1.55], '#facc15'),
  ]
}

/** The whole building as one geometry with vertex colours (cached: the same building is built once). */
export function buildingGeometry(building: Building, style: BuildingStyle): BufferGeometry {
  const key = JSON.stringify([building, style])
  const cached = cache.get(key)
  if (cached) return cached
  const parts = buildingParts(building, style).map(partGeometry)
  const merged = mergeGeometries(parts)
  for (const p of parts) p.dispose()
  // Line the front (porches, canopies) up with the front of the footprint, so every building keeps the same
  // distance from its shelter.
  merged.computeBoundingBox()
  merged.translate(0, 0, BUILDING_FOOTPRINT.depth / 2 - merged.boundingBox!.max.z)
  merged.computeBoundingBox()
  merged.computeBoundingSphere()
  cache.set(key, merged)
  return merged
}

/** Inter Bold's average letter width, in ems: enough to fit a name on one line. */
const LETTER_WIDTH = 0.6

/** A font size that fits `text` on one line in `width`, at most `max`. */
export function fitFontSize(text: string, width: number, max: number): number {
  return Math.min(max, width / Math.max(text.length * LETTER_WIDTH, 1))
}

/**
 * The text for a name board of `width` × `height`: on one line, or on two (split at the space nearest the middle)
 * when that makes it bigger. Returns the text (with a line break) and its font size.
 */
export function boardText(text: string, width: number, height: number): { text: string; fontSize: number } {
  const room = width - 0.4
  const one = fitFontSize(text, room, height * 0.62)
  const spaces = [...text.matchAll(/ /g)].map((m) => m.index)
  if (spaces.length === 0) return { text, fontSize: one }
  const split = spaces.reduce((best, i) => (Math.abs(i - text.length / 2) < Math.abs(best - text.length / 2) ? i : best))
  const lines = [text.slice(0, split), text.slice(split + 1)]
  const two = fitFontSize(lines[0].length > lines[1].length ? lines[0] : lines[1], room, height * 0.36)
  return two > one * 1.15 ? { text: lines.join('\n'), fontSize: two } : { text, fontSize: one }
}
