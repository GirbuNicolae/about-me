import { describe, expect, it } from 'vitest'
import { type Building, type BuildingKind, journey } from '../../content.ts'
import { BUILDING_FOOTPRINT, buildingGeometry, buildingParts, type BuildingStyle, fitFontSize, frontShift, signSpot } from './buildings.ts'

const style: BuildingStyle = { seed: 'test', flag: ['#0046ae', '#ffd200', '#cc092f'], accent: '#ffd200' }
const kinds: BuildingKind[] = ['home', 'office', 'studio', 'school', 'college', 'university', 'post']
const samples: Building[] = [
  ...kinds.map((kind) => ({ kind })),
  ...[1, 2, 3, 4, 5, 6].flatMap((floors) => [
    { kind: 'office' as const, floors },
    { kind: 'office' as const, floors, glass: true },
  ]),
  ...journey.flatMap((leg) => leg.segments.map((s) => s.building)),
]

describe('bus stop buildings', () => {
  for (const building of samples) {
    describe(JSON.stringify(building), () => {
      const geometry = buildingGeometry(building, style)
      const box = geometry.boundingBox!

      it('stands on the ground and fits its footprint, front on the front edge', () => {
        expect(box.min.y).toBeCloseTo(0, 5)
        expect(box.max.x - box.min.x).toBeLessThanOrEqual(BUILDING_FOOTPRINT.width)
        expect(box.min.x).toBeGreaterThanOrEqual(-BUILDING_FOOTPRINT.width / 2)
        expect(box.max.x).toBeLessThanOrEqual(BUILDING_FOOTPRINT.width / 2)
        expect(box.max.z).toBeCloseTo(BUILDING_FOOTPRINT.depth / 2, 5)
        expect(box.min.z).toBeGreaterThanOrEqual(-BUILDING_FOOTPRINT.depth / 2)
      })

      it('has a name board over the entrance, within its width and in front of or on top of it', () => {
        const spot = signSpot(building)
        const z = spot.position[2] + frontShift(building, style)
        expect(spot.width).toBeLessThanOrEqual(box.max.x - box.min.x)
        expect(Math.abs(spot.position[0]) + spot.width / 2).toBeLessThanOrEqual(BUILDING_FOOTPRINT.width / 2)
        expect(z).toBeLessThanOrEqual(BUILDING_FOOTPRINT.depth / 2)
        expect(z).toBeGreaterThan(-BUILDING_FOOTPRINT.depth / 2)
        expect(spot.position[1] - spot.height / 2).toBeGreaterThan(2)
      })

      it('is one cheap geometry with its colours in it (one draw call, no textures)', () => {
        expect(geometry.getAttribute('position')).toBeDefined()
        expect(geometry.getAttribute('normal')).toBeDefined()
        expect(geometry.getAttribute('color').count).toBe(geometry.getAttribute('position').count)
        expect(geometry.getAttribute('uv')).toBeUndefined()
        expect(geometry.groups).toEqual([])
        expect(geometry.getAttribute('position').count / 3).toBeLessThanOrEqual(400)
      })
    })
  }

  it('grows with the floors, and the same building is built once', () => {
    const height = (floors: number) => buildingGeometry({ kind: 'office', floors }, style).boundingBox!.max.y
    expect(height(5)).toBeGreaterThan(height(3))
    expect(buildingGeometry({ kind: 'school' }, style)).toBe(buildingGeometry({ kind: 'school' }, style))
  })

  it("uses the stop's accent and, at a school, the whole flag", () => {
    const colours = (b: Building) => buildingParts(b, style).map((p) => p.colour)
    for (const kind of kinds) expect(colours({ kind }), kind).toContain(style.accent)
    expect(colours({ kind: 'school' })).toEqual(expect.arrayContaining([...style.flag]))
  })

  it('lines the front up the same way as the merged geometry', () => {
    for (const kind of kinds) {
      const raw = Math.max(...buildingParts({ kind }, style).map((p) => p.position[2] + p.size[2] / 2))
      expect(raw + frontShift({ kind }, style), kind).toBeCloseTo(BUILDING_FOOTPRINT.depth / 2, 5)
    }
  })

  it('fits a name on one line, up to a largest size', () => {
    expect(fitFontSize('Home', 2.6, 0.3)).toBe(0.3)
    expect(fitFontSize('College of Finance and Banking', 3, 0.5)).toBeCloseTo(3 / (30 * 0.6), 5)
  })

  it('keeps the same walls for the same company', () => {
    const walls = (seed: string) => buildingParts({ kind: 'office', floors: 3 }, { ...style, seed })[0].colour
    expect(walls('amdaris')).toBe(walls('amdaris'))
  })
})

describe('a building shared by two stops', () => {
  const style: BuildingStyle = { seed: 'INDRIVO', flag: ['#0046ae', '#ffd200', '#cc092f'], accent: '#ffd200' }
  const shared = { kind: 'office' as const, floors: 3, doors: [-6, 6] }

  it('spans both doors, with an entrance at each and no window over either', () => {
    const parts = buildingParts(shared, style)
    const xs = parts.map((p) => [p.position[0] - p.size[0] / 2, p.position[0] + p.size[0] / 2])
    expect(Math.min(...xs.map(([a]) => a))).toBeLessThan(-6 - 0.8)
    expect(Math.max(...xs.map(([, b]) => b))).toBeGreaterThan(6 + 0.8)
    const entrances = parts.filter((p) => p.colour === '#1e293b')
    expect(entrances.map((p) => p.position[0])).toEqual([-6, 6])
    const groundWindows = parts.filter((p) => p.colour === '#3b5b7a' && p.position[1] < 1.4)
    for (const w of groundWindows) for (const door of [-6, 6]) expect(Math.abs(w.position[0] - door)).toBeGreaterThan(1)
  })

  it('has one name board, in the middle', () => {
    expect(signSpot(shared).position[0]).toBe(0)
  })
})


describe('flags', () => {
  const moldova: BuildingStyle = { seed: 'ASE', flag: ['#0046ae', '#ffd200', '#cc092f'], emblem: true, accent: '#ffd200' }
  const romania: BuildingStyle = { seed: 'IT School', flag: ['#002b7f', '#fcd116', '#ce1126'], accent: '#fcd116' }
  const eagle = (style: BuildingStyle) => buildingParts({ kind: 'university' }, style).filter((p) => p.colour === '#a8743a')

  it("puts Moldova's coat of arms (the eagle) on its flag, and nothing on a plain tricolour", () => {
    expect(eagle(moldova).length).toBeGreaterThan(0)
    expect(eagle(romania)).toEqual([])
  })
})
