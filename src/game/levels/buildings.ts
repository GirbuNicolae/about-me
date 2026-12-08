// The building behind each bus stop: built from a few coloured boxes and roofs, merged into one geometry with
// vertex colours so a whole building is a single draw call. Decoration only: no text and no logos.
import { BoxGeometry, type BufferGeometry, Color, ConeGeometry, ExtrudeGeometry, Float32BufferAttribute, Shape, Vector2 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Building } from '../../content.ts'
import type { Vec3 } from './layout.ts'

/**
 * The ground a building may cover, centred on its position: x across (along the road), z deep. Its front faces +z
 * (the road) and touches the footprint's front edge.
 */
export const BUILDING_FOOTPRINT = { width: 9, depth: 6 }
/** Height of one storey. */
export const FLOOR_HEIGHT = 1.4

export type Part =
  /** A box, centred on `position`. */
  | { shape: 'box'; size: Vec3; position: Vec3; colour: string }
  /** A gable roof: a triangular prism, ridge along x; `size` is [length, height, span], `position` its base centre. */
  | { shape: 'gable'; size: Vec3; position: Vec3; colour: string }
  /** A four-sided pyramid roof: `size` is [width, height, depth] of its base and tip, `position` its base centre. */
  | { shape: 'pyramid'; size: Vec3; position: Vec3; colour: string }

export interface BuildingStyle {
  /** Picks the wall colour, so the same company keeps the same building along the road. */
  seed: string
  /** The country's flag colours, left to right. */
  flag: readonly [string, string, string]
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

/** A row of windows across a front wall at height `y` (window centre), skipping the middle when there is a door. */
function windowRow(width: number, frontZ: number, y: number, count: number, skipMiddle = false): Part[] {
  const gap = width / count
  return Array.from({ length: count }, (_, i) => -width / 2 + gap * (i + 0.5))
    .filter((x) => !skipMiddle || Math.abs(x) > gap * 0.6)
    .map((x) => box([gap * 0.55, 0.75, 0.08], [x, y, frontZ + 0.04], WINDOW))
}

function home(style: BuildingStyle): Part[] {
  const [w, h, d] = [6, 2.8, 4.4]
  return [
    box([w, h, d], [0, h / 2, 0], '#f3e8d2'),
    { shape: 'gable', size: [w + 0.5, 1.8, d + 0.6], position: [0, h, 0], colour: '#b45309' },
    box([0.6, 1.4, 0.6], [1.7, h + 1.3, -0.7], '#78716c'),
    box([1, 1.9, 0.08], [0, 0.95, d / 2 + 0.04], DOOR),
    box([1.3, 0.12, 0.5], [0, 2.05, d / 2 + 0.25], style.accent),
    ...windowRow(w, d / 2, 1.5, 3, true),
  ]
}

function office(building: Building, style: BuildingStyle): Part[] {
  const floors = Math.max(1, building.floors ?? 2)
  const [w, d] = [8, 4.6]
  const h = floors * FLOOR_HEIGHT + 0.3
  const walls = OFFICE_WALLS[hash(style.seed) % OFFICE_WALLS.length]
  const parts: Part[] = []
  if (building.glass) {
    parts.push(box([w, h, d], [0, h / 2, 0], '#6f97b8'))
    // A light band at every floor.
    for (let f = 1; f <= floors; f++) parts.push(box([w + 0.1, 0.14, d + 0.1], [0, f * FLOOR_HEIGHT, 0], '#e2e8f0'))
  } else {
    parts.push(box([w, h, d], [0, h / 2, 0], walls))
    for (let f = 1; f < floors; f++) parts.push(...windowRow(w, d / 2, f * FLOOR_HEIGHT + 0.75, 4))
    parts.push(...windowRow(w, d / 2, 0.85, 4, true))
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
  const [a, b, c] = style.flag
  return [
    box([w, h, d], [0, h / 2, 0], '#f2c79b'),
    box([w + 0.3, 0.25, d + 0.3], [0, h + 0.12, 0], '#9a3412'),
    ...windowRow(w, d / 2, 0.95, 4, true),
    ...windowRow(w, d / 2, FLOOR_HEIGHT + 0.95, 4),
    // Porch: two pillars and a gable over the door
    box([1.4, 1.9, 0.08], [0, 0.95, d / 2 + 0.04], DOOR),
    ...[-1, 1].map((side) => box([0.2, 2.2, 0.2], [side * 1.1, 1.1, d / 2 + 0.8], '#f8fafc')),
    { shape: 'gable', size: [2.8, 0.8, 1.2], position: [0, 2.2, d / 2 + 0.5], colour: style.accent },
    // Flagpole with the country's flag
    box([0.12, 5, 0.12], [3.3, 2.5, d / 2 + 0.3], '#e5e7eb'),
    ...[a, b, c].map((colour, i) => box([0.3, 0.7, 0.05], [3.3 + 0.21 + i * 0.3, 4.5, d / 2 + 0.3], colour)),
  ]
}

function post(style: BuildingStyle): Part[] {
  const [w, h, d] = [5.6, 3, 4.4]
  return [
    box([w, h, d], [0, h / 2, 0], '#f1f5f9'),
    { shape: 'pyramid', size: [w + 0.6, 1.6, d + 0.6], position: [0, h, 0], colour: '#475569' },
    box([w + 0.04, 0.4, d + 0.04], [0, 2.3, 0], style.accent),
    box([1.2, 1.9, 0.08], [0, 0.95, d / 2 + 0.04], '#1e3a8a'),
    ...windowRow(w, d / 2, 1.3, 3, true),
    // Postbox by the door
    box([0.55, 1.1, 0.45], [2.2, 0.55, d / 2 + 0.6], '#dc2626'),
  ]
}

/** The parts of a building, standing on y = 0, centred on its footprint, front towards +z. */
export function buildingParts(building: Building, style: BuildingStyle): Part[] {
  switch (building.kind) {
    case 'home':
      return home(style)
    case 'office':
      return office(building, style)
    case 'studio':
      return studio(style)
    case 'school':
      return school(style)
    case 'post':
      return post(style)
  }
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
