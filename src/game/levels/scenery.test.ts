import { describe, expect, it } from 'vitest'
import { journey } from '../../content.ts'
import { BUILDING_SITE as BUILDING_FOOTPRINT, partsGeometry } from './buildings.ts'
import { BUILDING_FRONT_Z, buildingSites, buildWorld, ROAD, SHELTER_OFFSET_X, SHELTER_Z, SIDEWALK_OUTER, VERGE_HALF_DEPTH } from './layout.ts'
import { WORKS_LENGTH } from './roadWorks.ts'
import { BENCH_Z, BUSH_MAX_HEIGHT, buildScenery, CHUNK_LENGTH, crownRadius, NEAR_FENCE_Z, sceneryChunks, TREE_LINE_Z, treeParts } from './scenery.ts'

const level = buildWorld(journey)
const { trees, bushes, fences, benches } = buildScenery(level)
const footprintBack = BUILDING_FRONT_Z - BUILDING_FOOTPRINT.depth
const vergeAt = (x: number) => level.verges.find((v) => x >= v.fromX && x <= v.toX)

describe('scenery along the road', () => {
  it('has trees, bushes and fences in every country', () => {
    for (const verge of level.verges) {
      expect(trees.some((t) => t.x >= verge.fromX && t.x <= verge.toX), verge.country).toBe(true)
      expect(bushes.some((b) => b.x >= verge.fromX && b.x <= verge.toX), verge.country).toBe(true)
      expect(fences.filter((f) => f.fromX >= verge.fromX && f.toX <= verge.toX), verge.country).toHaveLength(2)
    }
  })

  it('puts trees only behind the building fronts, so they never stand between the camera and anything', () => {
    for (const t of trees) {
      expect(t.z, `${t.x}`).toBeLessThanOrEqual(TREE_LINE_Z)
      expect(t.z + crownRadius(t), `${t.x}`).toBeLessThan(BUILDING_FRONT_Z)
    }
  })

  it('keeps trees out of the buildings and on the land', () => {
    for (const t of trees) {
      const r = crownRadius(t)
      const verge = vergeAt(t.x)
      expect(verge, `${t.x}`).toBeDefined()
      expect(Math.abs(t.z) + r).toBeLessThanOrEqual(VERGE_HALF_DEPTH)
      // A shared building spans its stops (see buildingSites).
      for (const { stops } of buildingSites(level)) {
        const [from, to] = [stops[0].x, stops[stops.length - 1].x]
        const overlapsX = t.x > from - BUILDING_FOOTPRINT.width / 2 - r && t.x < to + BUILDING_FOOTPRINT.width / 2 + r
        const overlapsZ = t.z + r > footprintBack && t.z - r < BUILDING_FRONT_Z
        expect(overlapsX && overlapsZ, `tree at ${t.x}, ${t.z} and ${stops[0].segmentId}`).toBe(false)
      }
    }
  })

  it('grows every crown on its trunk: the trunk reaches into the leaves', () => {
    for (const t of trees) {
      const [trunk, ...crown] = treeParts(t)
      const trunkTop = trunk.position[1] + trunk.size[1] / 2
      const crownBottom = Math.min(...crown.map((p) => p.position[1] - (p.shape === 'pyramid' ? 0 : p.size[1] / 2)))
      expect(trunkTop, `${t.kind} tree at ${t.x}`).toBeGreaterThan(crownBottom)
    }
  })

  it('keeps trees off the road works site', () => {
    const site = trees.filter((t) => t.x > level.ahead.fromX - 1 && t.x < level.ahead.fromX + WORKS_LENGTH && t.z > footprintBack - 1)
    expect(site).toEqual([])
  })

  it('keeps bushes low and off the road, the pavements, the shelters, the kiosk and the way to each door', () => {
    for (const b of bushes) {
      const where = `bush at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`
      expect(b.size * 1.3, where).toBeLessThanOrEqual(BUSH_MAX_HEIGHT + 0.01)
      expect(Math.abs(b.z) - b.size * 1.2, where).toBeGreaterThanOrEqual(SIDEWALK_OUTER)
      expect(b.z, where).toBeGreaterThan(-VERGE_HALF_DEPTH)
      expect(vergeAt(b.x), where).toBeDefined()
      if (b.z < 0) {
        // In front of the buildings: never past their fronts, never on the way in, never at a shelter.
        expect(b.z - b.size * 1.2, where).toBeGreaterThanOrEqual(BUILDING_FRONT_Z - 0.01)
        for (const stop of level.stops) {
          expect(Math.abs(b.x - stop.x), `${where}, door of ${stop.segmentId}`).toBeGreaterThan(1.5)
          expect(Math.abs(b.x - (stop.x + SHELTER_OFFSET_X)), `${where}, shelter of ${stop.segmentId}`).toBeGreaterThan(2.2)
        }
        if (level.kiosk) expect(Math.abs(b.x - level.kiosk.x), where).toBeGreaterThan(1.2)
      }
    }
  })

  it('runs the low fences outside the pavements, never across the road', () => {
    for (const f of fences) {
      expect(Math.abs(f.z)).toBeGreaterThan(SIDEWALK_OUTER)
      expect(f.toX).toBeGreaterThan(f.fromX)
    }
    expect(fences.some((f) => f.z === NEAR_FENCE_Z)).toBe(true)
    expect(Math.abs(SHELTER_Z)).toBeLessThan(SIDEWALK_OUTER)
    expect(ROAD.width / 2).toBeLessThan(SIDEWALK_OUTER)
  })

  it('is drawn in short stretches, each cheap (one draw call each)', () => {
    const chunks = sceneryChunks(level)
    expect(chunks.length).toBeGreaterThan(5)
    const triangles = chunks.map((c) => partsGeometry(c.key, () => c.parts).getAttribute('position').count / 3)
    for (const [i, t] of triangles.entries()) expect(t, chunks[i].key).toBeLessThanOrEqual(900)
    // The stretches in one view (about 150 m of road) stay well inside the scene's triangle budget.
    const inView = Math.ceil(150 / CHUNK_LENGTH)
    for (let i = 0; i + inView <= triangles.length; i++) {
      expect(triangles.slice(i, i + inView).reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(4000)
    }
  })

  it('is the same on every visit', () => {
    expect(buildScenery(level)).toEqual(buildScenery(level))
  })
})

describe('benches', () => {
  it('puts a couple in each country, on the near pavement, off the road and inside the fence', () => {
    for (const verge of level.verges) {
      expect(benches.filter((b) => b.x > verge.fromX && b.x < verge.toX).length, verge.country).toBeGreaterThan(0)
    }
    expect(BENCH_Z - 0.25).toBeGreaterThan(ROAD.width / 2)
    expect(BENCH_Z + 0.3).toBeLessThan(NEAR_FENCE_Z)
  })
})
