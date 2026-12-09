// Builds the five car models as .glb files in public/models/ (run: npm run models).
//
// Each model follows the real car: its published dimensions (`realCars` in src/game/vehicles/shapes.ts: length,
// width, height, wheelbase, overhangs, tyre size, track) and its side silhouette, traced below in millimetres from
// the front bumper. The body is one smooth lofted shell: a cross-section (sill, flank, shoulder, glasshouse, roof)
// swept along the car, following the silhouette, the belt line, the plan-view rounding of the corners and the wheel
// arches. Each patch of the shell is painted, glazed, black trim or a lamp depending on where it is, so the
// windscreen, side windows, pillars and wrap-around lamps are part of the body. Grilles, lamps, intakes and plates
// on the front and rear are flat shapes on top. Paint comes from `vehicles` in src/content.ts.
//
// No manufacturer logos, badges or lettering anywhere: plates are blank and grilles are plain patterns.
// Parts are merged per material, so each car is a handful of meshes named after their material ("paint", "glass",
// "trim", ...), plus four wheel nodes ("wheel-…") centred on their axles so the game can spin them. The car stands
// on y = 0, faces +z, and is the real car at CAR_SCALE.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  PlaneGeometry,
  ShapeGeometry,
  Float32BufferAttribute,
  Group,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Path,
  Quaternion,
  Shape,
  Vector2,
  Vector3,
} from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { vehicles } from '../src/content.ts'
import { type CarId, type CarShape, carShapes, mm, type RealCar, realCars } from '../src/game/vehicles/shapes.ts'

type Vec3 = [number, number, number]
/** A point in millimetres: [along the car from the front bumper, or across from the centre line; height]. */
type P = [number, number]
type MaterialName =
  | 'paint'
  | 'glass'
  | 'trim'
  | 'chrome'
  | 'rim'
  | 'tyre'
  | 'disc'
  | 'headlight'
  | 'taillight'
  | 'plate'
  | 'plate-band'

/** Where a lamp wraps round the corner of the body, in mm: from the end, height range, outer share of the width. */
interface LampWrap {
  depth: number
  y: [number, number]
  outer: number
}

/** A flat shape on the front or rear face: points for the right half (x ≥ 0, mirrored), or `centre` (drawn as is). */
interface Decal {
  material: MaterialName
  points: P[]
  centre?: boolean
  /** Holes in the shape (same frame), e.g. the slots between grille bars. */
  holes?: P[][]
}

interface CarDesign {
  /** Upper silhouette from the front bumper to the tail: bonnet, windscreen, roof, rear glass, boot or tailgate. */
  top: P[]
  /** Underside: bumpers and sills (the wheel arches are cut out of it automatically). */
  bottom: P[]
  /** Belt line (bottom of the side windows), front and rear. */
  belt: [P, P]
  /** Spans (mm from the front) glazed in the side, the windscreen and the rear window. */
  sideWindows: [number, number][]
  windscreen: [number, number]
  rearWindow: [number, number]
  /** Plan view: how far in from each end the corners are rounded, and how wide each end is (share of the width). */
  ends: { front: number; rear: number; frontWidth: number; rearWidth: number }
  /** Roof width as a share of the body width (tumblehome). */
  roofWidth: number
  /** Chrome (or else black) strip along the bottom of the side windows. */
  chromeBelt: boolean
  headlampWrap: LampWrap
  tailLampWrap: LampWrap
  front: Decal[]
  rear: Decal[]
  /** Black plastic cladding below this height and round the arches (SUV). */
  cladding?: number
  /** The patterned grille of the Tucson. */
  jewelGrille?: boolean
  roofRails?: { material: MaterialName; from: number; to: number }
  sharkFin?: number
  /** A charging flap on the left rear wing: mm from the front, height. */
  chargePort?: P
  rim: { colour: string; spokes: number; twin: boolean }
}

function rect(x0: number, y0: number, x1: number, y1: number): P[] {
  return [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ]
}

/** A plain EU-size plate (520 × 110 mm) with its blue band: no letters. */
const plate = (y: number): Decal[] => [
  { material: 'plate', centre: true, points: rect(-220, y - 55, 260, y + 55) },
  { material: 'plate-band', centre: true, points: rect(-260, y - 55, -220, y + 55) },
]

/** Horizontal slots across a grille opening, leaving bars of the grille's colour between them. */
function slots(x0: number, x1: number, y0: number, y1: number, count: number, bar: number): P[][] {
  const pitch = (y1 - y0) / count
  return Array.from({ length: count }, (_, i) => rect(x0, y0 + i * pitch + bar / 2, x1, y0 + (i + 1) * pitch - bar / 2))
}

const designs: Record<CarId, CarDesign> = {
  // VW Polo 5-door (6R, 2009–2014): short bonnet, upright tailgate with a roof spoiler, thick C-pillar, slim
  // horizontal grille joining the headlamps, tail lamps in the upper rear corners.
  'polo-2010': {
    top: [[0, 690], [40, 740], [200, 800], [600, 870], [1120, 950], [1500, 1210], [1850, 1425], [2300, 1462], [2900, 1448], [3400, 1405], [3680, 1330], [3760, 1250], [3880, 1050], [3940, 1000], [3970, 960]],
    bottom: [[0, 300], [80, 230], [300, 180], [600, 150], [3500, 150], [3800, 220], [3970, 330]],
    belt: [[1120, 955], [3600, 1060]],
    sideWindows: [[1250, 2260], [2330, 3180]],
    windscreen: [1120, 1850],
    rearWindow: [3700, 3900],
    ends: { front: 380, rear: 300, frontWidth: 0.8, rearWidth: 0.86 },
    roofWidth: 0.74,
    chromeBelt: false,
    headlampWrap: { depth: 130, y: [600, 700], outer: 0.55 },
    tailLampWrap: { depth: 160, y: [780, 980], outer: 0.62 },
    front: [
      { material: 'headlight', points: [[340, 600], [700, 605], [745, 650], [735, 690], [350, 690]] },
      { material: 'trim', centre: true, points: rect(-340, 605, 340, 685), holes: slots(-325, 325, 610, 680, 3, 14) },
      { material: 'trim', centre: true, points: [[-430, 330], [430, 330], [400, 460], [-400, 460]] },
      ...plate(530),
      { material: 'trim', points: [[540, 360], [660, 360], [660, 420], [560, 420]] },
    ],
    rear: [
      { material: 'taillight', points: [[560, 790], [810, 795], [820, 955], [610, 945]] },
      { material: 'trim', centre: true, points: rect(-560, 330, 560, 400) },
      ...plate(500),
    ],
    rim: { colour: '#c4c9d0', spokes: 5, twin: false },
  },
  // VW Jetta Hybrid (Mk6, 2013): three-box saloon, long boot deck, flat rectangular lamps joined by a three-bar
  // chrome grille, wide horizontal tail lamps that run onto the boot lid.
  'jetta-hybrid-2013': {
    top: [[0, 700], [50, 745], [220, 800], [700, 865], [1300, 945], [1700, 1205], [2050, 1420], [2500, 1453], [2950, 1440], [3300, 1385], [3650, 1180], [3950, 1030], [4300, 1020], [4580, 1000], [4644, 950]],
    bottom: [[0, 300], [100, 220], [350, 170], [700, 150], [4000, 150], [4400, 230], [4644, 350]],
    belt: [[1300, 945], [3900, 1010]],
    sideWindows: [[1420, 2550], [2620, 3480]],
    windscreen: [1300, 2050],
    rearWindow: [3330, 3920],
    ends: { front: 420, rear: 380, frontWidth: 0.82, rearWidth: 0.86 },
    roofWidth: 0.73,
    chromeBelt: true,
    headlampWrap: { depth: 140, y: [610, 700], outer: 0.55 },
    tailLampWrap: { depth: 220, y: [800, 960], outer: 0.5 },
    front: [
      { material: 'headlight', points: [[390, 610], [770, 612], [800, 690], [400, 695]] },
      { material: 'chrome', centre: true, points: rect(-390, 610, 390, 695), holes: slots(-380, 380, 615, 690, 3, 10) },
      { material: 'trim', centre: true, points: [[-470, 320], [470, 320], [440, 450], [-440, 450]] },
      { material: 'trim', points: [[600, 360], [740, 360], [740, 420], [610, 420]] },
      ...plate(530),
    ],
    rear: [
      { material: 'taillight', points: [[380, 805], [830, 800], [860, 910], [390, 915]] },
      { material: 'chrome', centre: true, points: rect(-380, 850, 380, 862) },
      { material: 'trim', centre: true, points: rect(-600, 350, 600, 420) },
      ...plate(700),
    ],
    rim: { colour: '#cfd3d9', spokes: 10, twin: false },
  },
  // Renault Mégane Grandtour (III, 2010): estate with a long, gently falling roof, roof rails, a small upper grille
  // slot over a wide lower intake, swept-back headlamps and tall lamps that climb the rear pillars.
  'megane-sw-2010': {
    top: [[0, 660], [50, 720], [220, 790], [700, 860], [1250, 935], [1650, 1210], [2000, 1440], [2500, 1470], [3300, 1462], [4100, 1420], [4380, 1370], [4460, 1290], [4520, 1080], [4559, 980]],
    bottom: [[0, 300], [100, 220], [350, 170], [700, 150], [3950, 150], [4300, 230], [4559, 340]],
    belt: [[1250, 935], [4250, 1040]],
    sideWindows: [[1370, 2450], [2520, 3300], [3370, 4150]],
    windscreen: [1250, 2000],
    rearWindow: [4400, 4530],
    ends: { front: 420, rear: 300, frontWidth: 0.78, rearWidth: 0.86 },
    roofWidth: 0.74,
    chromeBelt: true,
    headlampWrap: { depth: 180, y: [570, 665], outer: 0.5 },
    tailLampWrap: { depth: 180, y: [760, 1300], outer: 0.7 },
    front: [
      { material: 'headlight', points: [[290, 570], [620, 580], [820, 640], [790, 660], [330, 650]] },
      { material: 'trim', centre: true, points: rect(-270, 600, 270, 640) },
      { material: 'trim', centre: true, points: [[-520, 320], [520, 320], [470, 470], [-470, 470]], holes: slots(-480, 480, 340, 460, 2, 16) },
      ...plate(530),
    ],
    rear: [
      { material: 'taillight', points: [[640, 770], [830, 770], [840, 975], [700, 975]] },
      { material: 'chrome', centre: true, points: rect(-300, 760, 300, 772) },
      { material: 'trim', centre: true, points: rect(-600, 340, 600, 400) },
      ...plate(600),
    ],
    roofRails: { material: 'chrome', from: 2150, to: 4250 },
    rim: { colour: '#bfc4cb', spokes: 5, twin: true },
  },
  // Lexus CT200h (2012, before the 2014 facelift): low compact hybrid hatch with a steep windscreen rake, a high
  // kicked-up rear side window, roof spoiler over a raked tailgate, a trapezoid upper grille above a large lower
  // grille, sharp swept headlamps and L-shaped tail lamps.
  'ct200h-2012': {
    top: [[0, 650], [60, 720], [220, 780], [700, 840], [1250, 905], [1650, 1160], [2000, 1400], [2400, 1430], [3000, 1412], [3480, 1355], [3560, 1330], [3640, 1250], [4050, 1050], [4250, 985], [4320, 900]],
    bottom: [[0, 290], [100, 210], [350, 160], [700, 140], [3700, 140], [4050, 220], [4320, 330]],
    belt: [[1250, 905], [3700, 1050]],
    sideWindows: [[1380, 2380], [2450, 3230]],
    windscreen: [1250, 2000],
    rearWindow: [3600, 4050],
    ends: { front: 450, rear: 320, frontWidth: 0.78, rearWidth: 0.84 },
    roofWidth: 0.72,
    chromeBelt: false,
    headlampWrap: { depth: 200, y: [600, 655], outer: 0.55 },
    tailLampWrap: { depth: 220, y: [760, 1010], outer: 0.6 },
    front: [
      { material: 'headlight', points: [[420, 610], [800, 600], [840, 640], [580, 650], [430, 645]] },
      { material: 'trim', centre: true, points: [[-260, 560], [260, 560], [330, 640], [-330, 640]], holes: slots(-245, 245, 570, 630, 4, 10) },
      { material: 'trim', centre: true, points: [[-420, 310], [420, 310], [330, 520], [-330, 520]], holes: slots(-380, 380, 320, 420, 3, 12) },
      { material: 'headlight', points: [[620, 360], [650, 360], [650, 480], [620, 480]] },
      ...plate(470),
    ],
    rear: [
      { material: 'taillight', points: [[460, 770], [840, 770], [865, 890], [700, 890], [700, 830], [470, 830]] },
      { material: 'trim', centre: true, points: rect(-560, 330, 560, 420) },
      ...plate(610),
    ],
    sharkFin: 3350,
    rim: { colour: '#9ea4ac', spokes: 5, twin: true },
  },
  // Hyundai Tucson plug-in hybrid (NX4, 2021): SUV with a tall nose, a big patterned "jewel" grille whose corners
  // hide the day-running lights, main lamps low in the bumper, a full-width rear light bar over claw-shaped lamps,
  // black cladding, roof rails, a shark fin and a charging flap on the left rear wing.
  'tucson-2021': {
    top: [[0, 930], [60, 990], [250, 1030], [800, 1080], [1350, 1130], [1700, 1390], [2050, 1620], [2600, 1650], [3400, 1632], [3900, 1590], [3990, 1550], [4100, 1470], [4350, 1190], [4460, 1110], [4500, 1050]],
    bottom: [[0, 380], [120, 290], [400, 220], [700, 190], [3900, 190], [4250, 300], [4500, 400]],
    belt: [[1350, 1130], [3950, 1230]],
    sideWindows: [[1470, 2530], [2600, 3350], [3420, 3920]],
    windscreen: [1350, 2050],
    rearWindow: [4000, 4340],
    ends: { front: 380, rear: 300, frontWidth: 0.84, rearWidth: 0.86 },
    roofWidth: 0.78,
    chromeBelt: true,
    headlampWrap: { depth: 160, y: [860, 900], outer: 0.62 },
    tailLampWrap: { depth: 180, y: [880, 1060], outer: 0.6 },
    front: [
      { material: 'trim', centre: true, points: [[-780, 900], [780, 900], [690, 600], [-690, 600]] },
      // Day-running lights hidden in the grille's top corners; the main lamps sit low in the bumper.
      { material: 'headlight', points: [[560, 860], [770, 875], [760, 895], [600, 892]] },
      { material: 'headlight', points: [[640, 520], [820, 530], [810, 600], [660, 590]] },
      { material: 'chrome', centre: true, points: rect(-520, 400, 520, 440) },
      ...plate(500),
    ],
    rear: [
      { material: 'taillight', centre: true, points: rect(-800, 1000, 800, 1020) },
      { material: 'taillight', points: [[600, 880], [840, 880], [840, 1050], [760, 1050]] },
      { material: 'trim', centre: true, points: rect(-700, 400, 700, 520) },
      { material: 'chrome', centre: true, points: rect(-450, 400, 450, 425) },
      ...plate(640),
    ],
    cladding: 470,
    jewelGrille: true,
    roofRails: { material: 'trim', from: 2250, to: 3880 },
    sharkFin: 3800,
    chargePort: [3800, 1050],
    rim: { colour: '#6b7079', spokes: 5, twin: true },
  },
}

function materials(paint: string, rim: string): Record<MaterialName, MeshStandardMaterial> {
  const m = (name: MaterialName, opts: ConstructorParameters<typeof MeshStandardMaterial>[0]) => {
    const material = new MeshStandardMaterial(opts)
    material.name = name
    return material
  }
  return {
    paint: m('paint', { color: paint, metalness: 0.45, roughness: 0.32 }),
    glass: m('glass', { color: '#18212b', metalness: 0.6, roughness: 0.08 }),
    trim: m('trim', { color: '#1a1c20', metalness: 0.1, roughness: 0.8 }),
    chrome: m('chrome', { color: '#d4d9e0', metalness: 0.95, roughness: 0.18 }),
    rim: m('rim', { color: rim, metalness: 0.85, roughness: 0.3 }),
    tyre: m('tyre', { color: '#141414', metalness: 0, roughness: 0.92 }),
    disc: m('disc', { color: '#3b3f45', metalness: 0.6, roughness: 0.5 }),
    // Smoked glass over a chrome reflector, with a faint glow (they read against any paint); tail lamps deep red.
    headlight: m('headlight', { color: '#5d6672', emissive: '#fff4d6', emissiveIntensity: 0.1, metalness: 0.9, roughness: 0.06 }),
    taillight: m('taillight', { color: '#8e1018', emissive: '#5a0a0f', emissiveIntensity: 0.5, metalness: 0.2, roughness: 0.15 }),
    plate: m('plate', { color: '#f4f4f2', roughness: 0.6 }),
    'plate-band': m('plate-band', { color: '#1d4ed8', roughness: 0.6 }),
  }
}

/** Collects transformed parts per material, then merges them into one mesh each. */
class Parts {
  private byMaterial = new Map<MaterialName, BufferGeometry[]>()

  add(material: MaterialName, geometry: BufferGeometry, position: Vec3 = [0, 0, 0], rotation: Vec3 = [0, 0, 0]) {
    const matrix = new Matrix4().compose(
      new Vector3(...position),
      new Quaternion().setFromEuler(new Euler(...rotation)),
      new Vector3(1, 1, 1),
    )
    const g = (geometry.index ? geometry.toNonIndexed() : geometry.clone()).applyMatrix4(matrix)
    g.clearGroups()
    // No textures, so no UVs: smaller files.
    if (g.getAttribute('uv')) g.deleteAttribute('uv')
    const list = this.byMaterial.get(material) ?? []
    list.push(g)
    this.byMaterial.set(material, list)
  }

  box(material: MaterialName, size: Vec3, position: Vec3, rotation?: Vec3) {
    this.add(material, new BoxGeometry(...size), position, rotation)
  }

  toGroup(name: string, mats: Record<MaterialName, MeshStandardMaterial>) {
    const group = new Group()
    group.name = name
    for (const [material, geometries] of this.byMaterial) {
      const merged = mergeGeometries(geometries)
      if (!merged) throw new Error(`Could not merge ${material} of ${name}`)
      merged.normalizeNormals()
      const mesh = new Mesh(mergeVertices(merged, 1e-4), mats[material])
      mesh.name = material
      group.add(mesh)
    }
    return group
  }
}

/** A smooth curve through the points that never overshoots them (monotone cubic, Fritsch–Carlson). */
function smooth(points: P[]): (x: number) => number {
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  const n = xs.length
  const d = xs.slice(0, -1).map((x, i) => (ys[i + 1] - ys[i]) / (xs[i + 1] - x))
  const m = xs.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2))
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0
      m[i + 1] = 0
      continue
    }
    const a = m[i] / d[i]
    const b = m[i + 1] / d[i]
    const h = a * a + b * b
    if (h > 9) {
      const t = 3 / Math.sqrt(h)
      m[i] = t * a * d[i]
      m[i + 1] = t * b * d[i]
    }
  }
  return (x) => {
    if (x <= xs[0]) return ys[0]
    if (x >= xs[n - 1]) return ys[n - 1]
    let i = 0
    while (x > xs[i + 1]) i++
    const h = xs[i + 1] - xs[i]
    const t = (x - xs[i]) / h
    const t2 = t * t
    const t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]
  }
}

const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1)
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const within = (z: number, [a, b]: [number, number]) => z >= a && z <= b

/** The strips round the body's cross-section, from the underside to the middle of the roof (one per segment). */
type Strip = 'under' | 'sill' | 'flank' | 'shoulder' | 'belt' | 'side-glass' | 'roof-edge' | 'roof'
const STRIPS: Strip[] = ['under', 'under', 'sill', 'flank', 'flank', 'flank', 'shoulder', 'belt', 'side-glass', 'side-glass', 'roof-edge', 'roof', 'roof', 'roof']

function buildCar(id: CarId) {
  const real: RealCar = realCars[id]
  const shape: CarShape = carShapes[id]
  const design = designs[id]
  const mats = materials(vehicles[id].colourHex, design.rim.colour)
  const parts = new Parts()
  const L = real.length
  const halfW = real.width / 2
  const tyreR = real.tyre.diameter / 2
  const axles = [real.frontOverhang, real.frontOverhang + real.wheelbase]
  const archR = tyreR + 30
  const zOf = (fromFront: number) => mm(L / 2 - fromFront)

  // ---- The body's profile functions (all in mm) ----
  const top = smooth(design.top)
  const baseBottom = smooth(design.bottom)
  const [[bz0, by0], [bz1, by1]] = design.belt
  const belt = (z: number) => lerp(by0, by1, clamp01((z - bz0) / (bz1 - bz0)))
  /** The underside, with the wheel arches cut in. */
  const bottom = (z: number) => {
    let y = baseBottom(z)
    for (const a of axles) {
      const dz = Math.abs(z - a)
      if (dz < archR) y = Math.max(y, tyreR + Math.sqrt(archR * archR - dz * dz))
    }
    return y
  }
  /** Half-width in plan view: rounded at the corners, a little flared over the wheels. */
  const halfWidth = (z: number) => {
    const { front, rear, frontWidth, rearWidth } = design.ends
    const f = z < front ? 1 - (1 - frontWidth) * (1 - z / front) ** 2 : 1
    const r = z > L - rear ? 1 - (1 - rearWidth) * (1 - (L - z) / rear) ** 2 : 1
    const flare = Math.max(...axles.map((a) => Math.exp(-(((z - a) / 450) ** 2)))) * 12
    return halfW * Math.min(f, r) - 12 + flare
  }

  // ---- Stations along the car: denser at the ends and round the arches ----
  const stations: number[] = []
  for (let z = 0; z < L; ) {
    stations.push(z)
    const nearEnd = z < 260 || z > L - 260
    const nearArch = axles.some((a) => Math.abs(z - a) < archR + 40)
    z += nearEnd ? 35 : nearArch ? 45 : 90
  }
  stations.push(L)

  /** One side's cross-section at z, as [x, y] from the bottom centre to the roof centre (see STRIPS). */
  const section = (z: number): P[] => {
    const W = halfWidth(z)
    const yb = bottom(z)
    const yt = top(z)
    const ys = Math.min(belt(z), yt)
    const g = yt - ys // glasshouse height here (0 over the bonnet and boot)
    const h = ys - yb
    const k = clamp01(g / 150)
    const sideTopX = lerp(0.93 * W, design.roofWidth * W, k)
    const crown = g > 0 ? 25 : 30
    return [
      [0, yb],
      [0.45 * W, yb],
      [0.88 * W, yb + 0.02 * h],
      [0.975 * W, yb + 0.1 * h],
      [W, yb + 0.35 * h],
      [W, yb + 0.62 * h],
      [0.985 * W, ys - 0.12 * h],
      [0.955 * W, ys - 0.02 * h],
      [0.93 * W, ys + Math.min(g, 15)],
      [lerp(0.93 * W, sideTopX, 0.5), ys + 0.5 * Math.max(g - 15, 0) + 15 * k],
      [sideTopX, ys + 0.92 * g + crown * 0.3 * (1 - k)],
      [0.84 * sideTopX, yt + crown * 0.6],
      [0.55 * sideTopX, yt + crown * 0.9],
      [0.28 * sideTopX, yt + crown],
      [0, yt + crown],
    ]
  }

  /** What a patch of the shell is, from where it is. */
  const classify = (strip: Strip, z: number, x: number, y: number): MaterialName => {
    const W = halfWidth(z)
    const { headlampWrap: hl, tailLampWrap: tl } = design
    if (strip !== 'under' && z < hl.depth && y >= hl.y[0] && y <= hl.y[1] && x / W >= hl.outer) return 'headlight'
    if (strip !== 'under' && L - z < tl.depth && y >= tl.y[0] && y <= tl.y[1] && x / W >= tl.outer) return 'taillight'
    if (strip === 'under') return 'trim'
    if (design.cladding && (strip === 'sill' || strip === 'flank')) {
      const nearArch = axles.some((a) => Math.hypot(z - a, y - tyreR) < archR + 70)
      if (y < design.cladding || nearArch) return 'trim'
    }
    const glassHeight = top(z) - belt(z)
    const inWindow = design.sideWindows.some((span) => within(z, span))
    const betweenWindows = design.sideWindows.some((span, i) => i > 0 && within(z, [design.sideWindows[i - 1][1], span[0]]))
    if (strip === 'belt' && inWindow && glassHeight > 80) return design.chromeBelt ? 'chrome' : 'trim'
    if (strip === 'side-glass') {
      if (glassHeight < 60) return 'paint'
      if (inWindow) return 'glass'
      if (betweenWindows) return 'trim' // blacked-out B (and C) pillars
      return 'paint'
    }
    if (strip === 'roof' && (within(z, design.windscreen) || within(z, design.rearWindow))) return 'glass'
    return 'paint'
  }

  // ---- The lofted shell ----
  // Each ring: the right side from the bottom centre up to the roof centre, then the left side back down (the two
  // centre points are shared). Segment j of the ring belongs to strip STRIPS[j] on the right, mirrored on the left.
  const rings = stations.map((z) => {
    const right = section(z)
    const left = right.slice(1, -1).reverse().map(([x, y]): P => [-x, y])
    return [...right, ...left]
  })
  const n = STRIPS.length + 1 // points per side, centres included
  const ringSize = rings[0].length // 2n - 2
  const toWorld = (z: number, x: number, y: number): Vec3 => [mm(x), mm(y), zOf(z)]
  const positions: number[] = []
  stations.forEach((z, i) => rings[i].forEach(([x, y]) => positions.push(...toWorld(z, x, y))))
  const index: number[] = []
  const triMaterial: MaterialName[] = []
  for (let i = 0; i < stations.length - 1; i++) {
    const zMid = (stations[i] + stations[i + 1]) / 2
    for (let j = 0; j < ringSize; j++) {
      const jn = (j + 1) % ringSize
      const strip = STRIPS[j <= n - 2 ? j : ringSize - 1 - j]
      const [px, py] = rings[i][j]
      const [qx, qy] = rings[i][jn]
      const material = classify(strip, zMid, Math.abs(px + qx) / 2, (py + qy) / 2)
      const a = i * ringSize + j
      const b = (i + 1) * ringSize + j
      const c = (i + 1) * ringSize + jn
      const d = i * ringSize + jn
      // Wound so the outside faces out: along the car (backwards) first, then round the ring.
      index.push(a, b, c, a, c, d)
      triMaterial.push(material, material)
    }
  }
  const shell = new BufferGeometry()
  shell.setAttribute('position', new Float32BufferAttribute(positions, 3))
  shell.setIndex(index)
  shell.computeVertexNormals()
  splitByMaterial(shell, triMaterial, parts)

  // End caps (the front faces +z, the rear -z): a fan from the middle of each end's outline.
  for (const [i, facing] of [[0, 1], [stations.length - 1, -1]] as const) {
    const z = stations[i]
    const ring = rings[i]
    const ys = ring.map(([, y]) => y)
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2
    const cap: number[] = []
    for (let j = 0; j < ring.length; j++) {
      const p = ring[j]
      const q = ring[(j + 1) % ring.length]
      const tri = [toWorld(z, 0, cy), toWorld(z, p[0], p[1]), toWorld(z, q[0], q[1])]
      if (facing < 0) tri.reverse()
      cap.push(...tri.flat())
    }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(cap, 3))
    g.computeVertexNormals()
    parts.add('paint', g)
  }

  // ---- Front and rear faces: grilles, lamps, intakes, plates ----
  const decal = (d: Decal, end: 'front' | 'rear', layer: number) => {
    const gap = 0.002 + layer * 0.0012
    const z = end === 'front' ? zOf(0) + gap : zOf(L) - gap
    // Kept within the end face, which is narrower than the body where the corners are rounded.
    const limit = halfWidth(end === 'front' ? 0 : L) * 0.97
    for (const side of d.centre ? [1] : [1, -1]) {
      const toV = ([x, y]: P) => new Vector2(mm(Math.max(-limit, Math.min(limit, x))) * side, mm(y))
      const outline = new Shape(d.points.map(toV))
      for (const hole of d.holes ?? []) outline.holes.push(new Path(hole.map(toV)))
      // Flat, facing out of that end. Turning a rear shape round puts its left on the right, as seen from behind.
      parts.add(d.material, new ShapeGeometry(outline, 4), [0, 0, z], [0, end === 'front' ? 0 : Math.PI, 0])
    }
  }
  design.front.forEach((d, i) => decal(d, 'front', i))
  design.rear.forEach((d, i) => decal(d, 'rear', i))
  if (design.jewelGrille) jewelGrille(parts, zOf(0) + 0.006)

  // ---- Mirrors, door handles, extras ----
  const surfaceX = (z: number) => halfWidth(z) * 0.99
  const mirrorZ = design.windscreen[0] + 170
  const mirrorY = belt(mirrorZ) + 20
  // Housing in plan view (out from the window line × along the car, forward = -v here): a teardrop, deeper at the
  // outer end and tapering in to the door, 190 mm out and 95 mm tall; stood up and seated on the door at the belt.
  const plan: P[] = [[0, -25], [70, -45], [160, -55], [192, -30], [195, 25], [175, 40], [60, 30], [0, 20]]
  const housingShape = new Shape(plan.map(([u, v]) => new Vector2(mm(u), mm(v))))
  const housing = new ExtrudeGeometry(housingShape, { depth: mm(95), bevelEnabled: true, bevelSize: mm(10), bevelThickness: mm(10), bevelSegments: 2, curveSegments: 4 })
  housing.rotateX(-Math.PI / 2) // the extrusion now runs up, and the plan's v runs along -z (backwards)
  for (const side of [1, -1]) {
    const x0 = side * mm(halfWidth(mirrorZ) * 0.93)
    const z0 = zOf(mirrorZ)
    // Arm on the top of the door, then the housing, then its glass on the back face.
    parts.box('trim', [mm(80), mm(35), mm(90)], [x0 + side * mm(30), mm(mirrorY - 5), z0])
    parts.add('paint', side > 0 ? housing : mirrored(housing), [x0, mm(mirrorY + 10), z0])
    const glass = new PlaneGeometry(mm(150), mm(80))
    parts.add('glass', glass, [x0 + side * mm(105), mm(mirrorY + 57), z0 - mm(52)], [0, Math.PI, 0])
    for (const [i, span] of design.sideWindows.slice(0, 2).entries()) {
      const z = span[1] - (i === 0 ? 260 : 220)
      parts.box('chrome', [mm(14), mm(26), mm(150)], [side * (mm(surfaceX(z)) + 0.004), mm(belt(z) - 85), zOf(z)])
    }
  }
  if (design.roofRails) {
    const { material, from, to } = design.roofRails
    const railX = (z: number) => mm(halfWidth(z) * design.roofWidth * 0.82)
    for (const side of [1, -1]) {
      for (let z = from; z < to; z += 250) {
        const z2 = Math.min(z + 250, to)
        const y1 = top(z) + 55
        const y2 = top(z2) + 55
        const len = Math.hypot(z2 - z, y2 - y1)
        parts.box(material, [mm(30), mm(28), mm(len + 4)], [side * railX(z), mm((y1 + y2) / 2), zOf((z + z2) / 2)], [Math.atan2(y2 - y1, z2 - z), 0, 0])
      }
      for (const z of [from, to]) parts.box(material, [mm(36), mm(60), mm(90)], [side * railX(z), mm(top(z) + 30), zOf(z)])
    }
  }
  if (design.sharkFin) {
    const z = design.sharkFin
    const fin = new Shape([new Vector2(0, 0), new Vector2(mm(170), 0), new Vector2(mm(20), mm(65))])
    const g = new ExtrudeGeometry(fin, { depth: mm(45), bevelEnabled: false })
    g.rotateY(Math.PI / 2) // its length runs back along the car
    parts.add('paint', g, [-mm(22), mm(top(z) + 20), zOf(z) + mm(60)])
  }
  if (design.chargePort) {
    const [z, y] = design.chargePort
    const x = -mm(surfaceX(z)) - 0.002
    parts.box('trim', [mm(8), mm(150), mm(150)], [x, mm(y), zOf(z)])
    parts.box('paint', [mm(8), mm(130), mm(130)], [x - 0.003, mm(y), zOf(z)])
  }

  // Dark wheel wells, so the arches don't show daylight through the car.
  for (const a of axles) {
    const g = new CylinderGeometry(mm(archR), mm(archR), mm(real.width - 2 * real.tyre.width - 160), 20, 1, false, 0, Math.PI)
    parts.add('trim', g, [0, mm(tyreR), zOf(a)], [0, 0, Math.PI / 2])
  }

  const car = parts.toGroup(id, mats)
  car.add(...wheels(real, shape, design, mats))
  return car
}

/** A copy reflected in x (the other side of the car), wound back so it still faces out. */
function mirrored(g: BufferGeometry) {
  const flat = (g.index ? g.toNonIndexed() : g.clone()).scale(-1, 1, 1)
  const pos = flat.getAttribute('position')
  for (let i = 0; i < pos.count; i += 3) {
    for (let c = 0; c < 3; c++) {
      const t = pos.getComponent(i + 1, c)
      pos.setComponent(i + 1, c, pos.getComponent(i + 2, c))
      pos.setComponent(i + 2, c, t)
    }
  }
  flat.computeVertexNormals()
  return flat
}

/** The Tucson's patterned grille: staggered rows of small chrome diamonds, smaller towards the edges. */
function jewelGrille(parts: Parts, z: number) {
  for (let row = 0; row < 5; row++) {
    const y = 640 + row * 55
    const halfSpan = lerp(650, 740, row / 4)
    for (let x = -halfSpan + 40; x <= halfSpan - 40; x += 80) {
      const size = 34 - Math.abs(x) / 60
      parts.add('chrome', new PlaneGeometry(mm(size), mm(size)), [mm(x + (row % 2) * 40 - 20), mm(y), z], [0, 0, Math.PI / 4])
    }
  }
}

/** Splits an indexed, smooth-shaded mesh into per-material pieces (keeping its normals). */
function splitByMaterial(g: BufferGeometry, triMaterial: MaterialName[], parts: Parts) {
  const pos = g.getAttribute('position')
  const nor = g.getAttribute('normal')
  const idx = g.index!
  const buckets = new Map<MaterialName, { p: number[]; n: number[] }>()
  for (let t = 0; t < triMaterial.length; t++) {
    const bucket = buckets.get(triMaterial[t]) ?? { p: [], n: [] }
    for (let k = 0; k < 3; k++) {
      const v = idx.getX(t * 3 + k)
      bucket.p.push(pos.getX(v), pos.getY(v), pos.getZ(v))
      bucket.n.push(nor.getX(v), nor.getY(v), nor.getZ(v))
    }
    buckets.set(triMaterial[t], bucket)
  }
  for (const [material, { p, n }] of buckets) {
    const piece = new BufferGeometry()
    piece.setAttribute('position', new Float32BufferAttribute(p, 3))
    piece.setAttribute('normal', new Float32BufferAttribute(n, 3))
    parts.add(material, piece)
  }
}

/**
 * Four wheels, each its own node centred on its axle ("wheel-left-front", ...): a tyre with rounded shoulders, an
 * alloy rim with open spokes (single or twin), and a brake disc behind it.
 */
function wheels(real: RealCar, shape: CarShape, design: CarDesign, mats: Record<MaterialName, MeshStandardMaterial>) {
  const r = shape.wheelRadius
  const tw = mm(real.tyre.width)
  const rimR = r * 0.66
  const wheelOf = (side: number) => {
    const w = new Parts()
    // Tyre: a rounded cross-section turned round the axle (the lathe's axis is y; turned to x).
    const profile = [
      [rimR, -tw / 2 + 0.01],
      [r - 0.03, -tw / 2],
      [r - 0.008, -tw / 2 + 0.012],
      [r, -tw / 2 + 0.03],
      [r, tw / 2 - 0.03],
      [r - 0.008, tw / 2 - 0.012],
      [r - 0.03, tw / 2],
      [rimR, tw / 2 - 0.01],
    ].map(([x, y]) => new Vector2(x, y))
    w.add('tyre', new LatheGeometry(profile, 24), [0, 0, 0], [0, 0, Math.PI / 2])
    // Rim face: a disc with windows between the spokes, just inside the tyre's outer wall.
    const face = new Shape()
    face.absarc(0, 0, rimR, 0, Math.PI * 2, false)
    const { spokes, twin } = design.rim
    const hub = rimR * 0.3
    const lip = rimR * 0.88
    const gap = (Math.PI * 2) / spokes
    const spoke = twin ? 0.3 : 0.22
    for (let s = 0; s < spokes; s++) {
      const a0 = s * gap + spoke / 2
      const a1 = (s + 1) * gap - spoke / 2
      const hole = new Path()
      hole.absarc(0, 0, lip, a0, a1, false)
      hole.absarc(0, 0, hub, a1, a0, true)
      face.holes.push(hole)
      if (twin) {
        // A slot splits each spoke in two.
        const mid = (s + 1) * gap
        const slot = new Path()
        slot.absarc(0, 0, lip, mid - 0.035, mid + 0.035, false)
        slot.absarc(0, 0, rimR * 0.5, mid + 0.02, mid - 0.02, true)
        face.holes.push(slot)
      }
    }
    const rim = new ShapeGeometry(face, 5)
    // The shape faces +z; turn it to face out of the car on this side.
    rim.rotateY((side * Math.PI) / 2)
    w.add('rim', rim, [side * (tw / 2 - mm(25)), 0, 0])
    // Barrel and centre cap.
    w.add('rim', new CylinderGeometry(rimR, rimR, tw - 0.03, 20, 1, true), [0, 0, 0], [0, 0, Math.PI / 2])
    w.add('rim', new CylinderGeometry(hub * 0.6, hub * 0.6, mm(30), 12), [side * (tw / 2 - mm(30)), 0, 0], [0, 0, Math.PI / 2])
    // Brake disc behind the spokes.
    w.add('disc', new CylinderGeometry(rimR * 0.85, rimR * 0.85, mm(25), 18), [side * (tw / 2 - mm(90)), 0, 0], [0, 0, Math.PI / 2])
    return w
  }
  return [-1, 1].flatMap((side) => {
    const template = wheelOf(side).toGroup('wheel', mats)
    return (
      [
        [shape.axles.rear, 'rear'],
        [shape.axles.front, 'front'],
      ] as const
    ).map(([z, end]) => {
      const wheel = template.clone(true)
      wheel.name = `wheel-${side < 0 ? 'right' : 'left'}-${end}`
      wheel.position.set(side * shape.wheelX, shape.wheelRadius, z)
      return wheel
    })
  })
}

// GLTFExporter writes binary output through FileReader, which Node does not have.
if (!('FileReader' in globalThis)) {
  class NodeFileReader {
    result: ArrayBuffer | null = null
    onloadend: (() => void) | null = null
    readAsArrayBuffer(blob: Blob) {
      void blob.arrayBuffer().then((buffer) => {
        this.result = buffer
        this.onloadend?.()
      })
    }
  }
  Object.assign(globalThis, { FileReader: NodeFileReader })
}

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'models')
mkdirSync(outDir, { recursive: true })
const exporter = new GLTFExporter()
for (const id of Object.keys(carShapes) as CarId[]) {
  const glb = (await exporter.parseAsync(buildCar(id), { binary: true })) as ArrayBuffer
  writeFileSync(join(outDir, `${id}.glb`), Buffer.from(glb))
  console.log(`${id}.glb  ${(glb.byteLength / 1024).toFixed(1)} KB`)
}
