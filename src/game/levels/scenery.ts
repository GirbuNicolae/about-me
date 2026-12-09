// Trees, bushes and fences along the road: pure data (tested without WebGL), drawn by Scenery.tsx. Placed so they
// never hide anything the player needs: trees only behind the line of building fronts (the camera looks from the
// near side, so they can't stand between it and a stop), low bushes elsewhere, and nothing on the road, the
// pavements, a stop's way to its door, its shelter, the kiosk or a building.
import { BUILDING_SITE as BUILDING_FOOTPRINT, type Part } from './buildings.ts'
import { WORKS_LENGTH } from './roadWorks.ts'
import { BUILDING_FRONT_Z, GRASS_TOP, type Level, parkings, ROAD, SHELTER_OFFSET_X, SIDEWALK_OUTER, STOP_SPACING, VERGE_HALF_DEPTH } from './layout.ts'

export interface Tree {
  x: number
  z: number
  /** A pine (cone) or a leafy tree (round crown). */
  kind: 'pine' | 'round'
  /** Overall height (m). */
  height: number
}

export interface Bush {
  x: number
  z: number
  /** Crown radius (m); bushes are at most twice this tall. */
  size: number
}

/** A straight run of fence along the road (x from `fromX` to `toX`) at `z`. */
export interface FenceRun {
  fromX: number
  toX: number
  z: number
}

/** A park bench on the near pavement, facing the road. */
export interface Bench {
  x: number
}

export interface Scenery {
  trees: Tree[]
  bushes: Bush[]
  fences: FenceRun[]
  benches: Bench[]
}

/** Where the benches stand: at the back of the near pavement, inside the fence (they face the road, towards -z). */
export const BENCH_Z = SIDEWALK_OUTER - 0.35

/** Trees stand this far behind the building fronts, or further. */
export const TREE_LINE_Z = BUILDING_FRONT_Z - 2
/** The tallest a bush gets (m): below the ground-floor windows. */
export const BUSH_MAX_HEIGHT = 0.6
/** Where the low fences run: just outside the near pavement, and along the back of the far side. */
export const NEAR_FENCE_Z = SIDEWALK_OUTER + 0.6
export const BACK_FENCE_Z = -(VERGE_HALF_DEPTH - 0.6)
/** The row of trees behind the buildings, between their backs and the back fence. */
const BACK_ROW_Z = BUILDING_FRONT_Z - BUILDING_FOOTPRINT.depth - 1.2
/** A tree's crown reaches at most this far from its trunk (it fits the gap between two buildings). */
export const TREE_MAX_RADIUS = 1.1

/** A repeatable 0–1 value for a position (so the scenery is the same on every visit). */
function noise(x: number, salt: number) {
  const s = Math.sin(x * 12.9898 + salt * 78.233) * 43758.5453
  return s - Math.floor(s)
}

/** Builds the scenery for a level: in each country's land, and along the closed road ahead. */
export function buildScenery(level: Level): Scenery {
  const trees: Tree[] = []
  const bushes: Bush[] = []
  const fences: FenceRun[] = []
  const benches: Bench[] = []
  const tree = (x: number, z: number) =>
    trees.push({ x, z, kind: noise(x, z) < 0.5 ? 'pine' : 'round', height: 3.2 + noise(z, x) * 1.8 })

  for (const verge of level.verges) {
    const stops = level.stops.filter((s) => s.country === verge.country).sort((a, b) => a.x - b.x)
    // Between neighbouring buildings (the gap between their footprints), one tree.
    for (let i = 0; i + 1 < stops.length; i++) {
      if (stops[i + 1].x - stops[i].x !== STOP_SPACING) continue
      // Neighbours with the same name share one building (see buildingSites): no gap between them.
      if (stops[i + 1].sign === stops[i].sign) continue
      const x = (stops[i].x + stops[i + 1].x) / 2
      if (noise(x, 2) < 0.5) tree(x, TREE_LINE_Z - 0.6)
    }
    // A row behind the buildings, and the open land before the first stop and after the last.
    const first = stops[0].x
    const last = stops[stops.length - 1].x
    // Sparse: a minimal scene.
    for (let x = verge.fromX + 2; x <= verge.toX - 2; x += 11) {
      tree(x + noise(x, 1) - 0.5, BACK_ROW_Z)
      const open = x < first - BUILDING_FOOTPRINT.width / 2 - 1 || x > last + BUILDING_FOOTPRINT.width / 2 + 1
      const works = x + 1.5 > level.ahead.fromX - 1 && x + 1.5 < level.ahead.fromX + WORKS_LENGTH
      if (open && !works) tree(x + 1.5, TREE_LINE_Z - 1 - noise(x, 3) * 2)
    }
    // A few low bushes on the near side, beyond the fence, and one beside each building's door (on the side away
    // from the shelter, clear of the way in).
    for (let x = verge.fromX + 3; x <= verge.toX - 1.5; x += 10 + noise(x, 4) * 6) {
      bushes.push({ x, z: NEAR_FENCE_Z + 1 + noise(x, 5) * 2.5, size: 0.3 + noise(x, 6) * 0.15 })
    }
    for (const stop of stops) bushes.push({ x: stop.x - Math.sign(SHELTER_OFFSET_X) * 2.8, z: BUILDING_FRONT_Z + 0.5, size: 0.3 })
    // A couple of benches in each country, by the near pavement, between stops.
    for (let i = 0; i + 1 < stops.length; i += 2) benches.push({ x: (stops[i].x + stops[i + 1].x) / 2 })
    fences.push({ fromX: verge.fromX + 0.5, toX: verge.toX - 0.5, z: NEAR_FENCE_Z })
    fences.push({ fromX: verge.fromX + 0.5, toX: verge.toX - 0.5, z: BACK_FENCE_Z })
  }
  // Benches keep clear of the parking bays and the crossings: moved along a little if they would be in the way.
  const spots = parkings(level)
  const clear = (x: number) => spots.every((p) => Math.abs(x - p.x) > 4.5 && Math.abs(x - p.crossingX) > 2.5)
  const free = benches
    .map((b) => ({ x: [b.x, b.x - 3, b.x + 3, b.x - 6, b.x + 6].find(clear) }))
    .filter((b): b is Bench => b.x !== undefined)
  return { trees, bushes, fences, benches: free }
}

/** The scenery is drawn in stretches this long (m): one draw call each, and stretches out of view aren't drawn. */
export const CHUNK_LENGTH = 24

// Soft, pale colours: the scene is minimal and quiet.
const LEAVES = ['#a9c29a', '#b5cba5', '#9db78f']
const BUSH = ['#a3bd95', '#b0c8a1']
const TRUNK = '#9b8573'
const WOOD = '#c2ab92'
const PAVING = '#e6e3de'

/** A park bench facing the road: seat, back and two pairs of legs. */
function benchParts({ x }: Bench): Part[] {
  const z = BENCH_Z
  return [
    { shape: 'box', size: [1.6, 0.08, 0.45], position: [x, GRASS_TOP + 0.45, z], colour: WOOD },
    { shape: 'box', size: [1.6, 0.38, 0.07], position: [x, GRASS_TOP + 0.72, z + 0.22], colour: WOOD },
    ...[-0.65, 0.65].map((dx): Part => ({ shape: 'box', size: [0.08, 0.45, 0.4], position: [x + dx, GRASS_TOP + 0.225, z], colour: '#8f8a84' })),
  ]
}

/** How wide a tree's crown is (radius), for its height and kind; never more than TREE_MAX_RADIUS. */
export const crownRadius = (tree: Tree) => Math.min(TREE_MAX_RADIUS, tree.height * (tree.kind === 'pine' ? 0.22 : 0.24))

export function treeParts(tree: Tree): Part[] {
  const { x, z, height: h } = tree
  const r = crownRadius(tree)
  const leaves = LEAVES[Math.floor(noise(x, z + 7) * LEAVES.length)]
  const trunk = (height: number): Part => ({ shape: 'box', size: [0.24, height, 0.24], position: [x, GRASS_TOP + height / 2, z], colour: TRUNK })
  if (tree.kind === 'pine') {
    return [
      trunk(h * 0.4),
      { shape: 'pyramid', size: [r * 2, h * 0.45, r * 2], position: [x, GRASS_TOP + h * 0.3, z], colour: leaves },
      { shape: 'pyramid', size: [r * 1.4, h * 0.4, r * 1.4], position: [x, GRASS_TOP + h * 0.6, z], colour: leaves },
    ]
  }
  // The trunk goes up into the middle of the crown, so the crown never floats above it.
  const crownCentre = h - r * 0.9
  return [trunk(crownCentre), { shape: 'ball', size: [r * 2, r * 1.8, r * 2], position: [x, GRASS_TOP + crownCentre, z], colour: leaves }]
}

function bushParts(bush: Bush): Part[] {
  const { x, z, size } = bush
  const height = Math.min(BUSH_MAX_HEIGHT, size * 1.3)
  const colour = BUSH[Math.floor(noise(z, x) * BUSH.length)]
  return [{ shape: 'gem', size: [size * 2.4, height, size * 2.2], position: [x, GRASS_TOP + height / 2, z], colour }]
}

/** A stretch of fence: posts every 4 m, and two rails. */
function fenceParts(fromX: number, toX: number, z: number): Part[] {
  const parts: Part[] = []
  for (let x = Math.ceil(fromX / 4) * 4; x <= toX; x += 4) {
    parts.push({ shape: 'box', size: [0.1, 0.8, 0.1], position: [x, GRASS_TOP + 0.4, z], colour: WOOD })
  }
  for (const y of [0.32, 0.64]) {
    parts.push({ shape: 'box', size: [toX - fromX, 0.08, 0.05], position: [(fromX + toX) / 2, GRASS_TOP + y, z], colour: WOOD })
  }
  return parts
}

/** The pavement along both sides of the road, from the kerb to SIDEWALK_OUTER, its top a little above the road's. */
function sidewalkParts(fromX: number, toX: number): Part[] {
  const width = SIDEWALK_OUTER - ROAD.width / 2
  return [-1, 1].map((side) => ({
    shape: 'box' as const,
    size: [toX - fromX, 0.15, width] as [number, number, number],
    position: [(fromX + toX) / 2, GRASS_TOP + 0.075, side * (ROAD.width / 2 + width / 2)] as [number, number, number],
    colour: PAVING,
  }))
}

/**
 * Everything along the road (pavements, trees, bushes, fences) cut into stretches of CHUNK_LENGTH, each a list of
 * parts to merge into one geometry. `key` names the world and the stretch (for the geometry cache).
 */
export function sceneryChunks(level: Level, scenery = buildScenery(level)): { key: string; parts: Part[] }[] {
  const chunks = new Map<number, Part[]>()
  const chunkOf = (x: number) => Math.floor(x / CHUNK_LENGTH)
  const add = (x: number, parts: Part[]) => {
    const i = chunkOf(x)
    chunks.set(i, [...(chunks.get(i) ?? []), ...parts])
  }
  /** Cuts [fromX, toX] at the stretch boundaries. */
  const pieces = (fromX: number, toX: number) => {
    const out: [number, number][] = []
    for (let a = fromX; a < toX; ) {
      const b = Math.min(toX, (chunkOf(a) + 1) * CHUNK_LENGTH)
      if (b - a > 0.01) out.push([a, b])
      a = b
    }
    return out
  }
  for (const verge of level.verges) for (const [a, b] of pieces(verge.fromX, verge.toX)) add(a, sidewalkParts(a, b))
  for (const tree of scenery.trees) add(tree.x, treeParts(tree))
  for (const bush of scenery.bushes) add(bush.x, bushParts(bush))
  for (const bench of scenery.benches) add(bench.x, benchParts(bench))
  for (const fence of scenery.fences) for (const [a, b] of pieces(fence.fromX, fence.toX)) add(a, fenceParts(a, b, fence.z))
  // The key names the world too: the geometry cache is shared, and another layout must not reuse these stretches.
  const world = `${level.road.fromX}:${level.ahead.toX}:${level.stops.length}`
  return [...chunks.entries()].sort(([a], [b]) => a - b).map(([i, parts]) => ({ key: `scenery:${world}:${i}`, parts }))
}
