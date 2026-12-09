// Builds the five low-poly car models as .glb files in public/models/ (run: npm run models).
//
// Every car is made from simple geometry (an extruded side profile, a narrower cabin, glass slabs, wheels, lights,
// trim), sized to the body-style proportions in src/game/vehicles/shapes.ts and painted with the colour from
// `vehicles` in src/content.ts, so the game's physics and paint keep matching. There are no manufacturer
// logos, badges or lettering anywhere: plates are blank and grilles are plain patterns.
//
// Parts are merged per material, so each car is a handful of meshes named after their material
// ("paint", "glass", "trim", ...). Standing on y = 0, facing +z, 1 unit = the player's scale (≈ 1.7 tall).
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Quaternion,
  Shape,
  TorusGeometry,
  Vector3,
} from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { vehicles } from '../src/content.ts'
import { type CarId, type CarShape, carShapes } from '../src/game/vehicles/shapes.ts'

type Vec3 = [number, number, number]
type MaterialName =
  | 'paint'
  | 'glass'
  | 'trim'
  | 'chrome'
  | 'rim'
  | 'rim-face'
  | 'tyre'
  | 'headlight'
  | 'taillight'
  | 'plate'
  | 'plate-band'

/** What makes each car look like itself, on top of its proportions in shapes.ts. */
interface CarStyle {
  /** Horizontal run of the windscreen and of the rear glass. */
  frontRake: number
  rearRake: number
  /** How far the front of the bonnet and the end of the rear deck sit below the belt line. */
  noseDrop: number
  tailDrop: number
  /** Cabin width as a share of the body width. */
  cabinWidth: number
  /** Side windows per side: 2 (hatch, sedan) or 3 (estate, SUV with a quarter light). */
  sideWindows: 2 | 3
  grille: 'polo' | 'jetta' | 'megane' | 'spindle' | 'parametric'
  rearLights: 'corner' | 'wide' | 'pillar' | 'bar'
  roofRails?: 'chrome' | 'trim'
  spoiler?: 'lip' | 'roof'
  /** Black plastic arch and sill cladding (SUV). */
  cladding?: boolean
  /** A charging-port flap on the rear quarter (plug-in hybrid). */
  chargePort?: boolean
  rimColour: string
  /** Rims: plain alloy (default), or gloss black with the spoke faces and lip machined to bright silver. */
  rimStyle?: 'alloy' | 'diamond-cut'
  /** Clear-coated, mirror-like paint: dark paint shows its shape and details through its reflections. */
  glossPaint?: boolean
}

const styles: Record<CarId, CarStyle> = {
  // VW Polo (2010, facelift): small 5-door hatchback, slim grille with horizontal bars, upright tailgate.
  'polo-2010': {
    frontRake: 0.7,
    rearRake: 0.25,
    noseDrop: 0.12,
    tailDrop: 0.06,
    cabinWidth: 0.86,
    sideWindows: 2,
    grille: 'polo',
    rearLights: 'corner',
    spoiler: 'lip',
    rimColour: '#b9bec6',
  },
  // VW Jetta Hybrid (2013): three-box saloon with a separate boot and a chrome-barred grille.
  'jetta-hybrid-2013': {
    frontRake: 0.7,
    rearRake: 0.6,
    noseDrop: 0.12,
    tailDrop: 0.05,
    cabinWidth: 0.86,
    sideWindows: 2,
    grille: 'jetta',
    rearLights: 'wide',
    rimColour: '#c3c8cf',
  },
  // Renault Mégane SW (2010): estate with a long roof, roof rails and tall lamps up the rear pillars.
  'megane-sw-2010': {
    frontRake: 0.7,
    rearRake: 0.15,
    noseDrop: 0.14,
    tailDrop: 0.04,
    cabinWidth: 0.86,
    sideWindows: 3,
    grille: 'megane',
    rearLights: 'pillar',
    roofRails: 'chrome',
    rimColour: '#b9bec6',
  },
  // Lexus CT200h (2012): low compact hybrid hatchback, hourglass ("spindle"-style) grille, roof spoiler.
  'ct200h-2012': {
    frontRake: 0.75,
    rearRake: 0.35,
    noseDrop: 0.14,
    tailDrop: 0.07,
    cabinWidth: 0.84,
    sideWindows: 2,
    grille: 'spindle',
    rearLights: 'wide',
    spoiler: 'roof',
    rimColour: '#9aa0a8',
  },
  // Hyundai Tucson (2021, plug-in hybrid): SUV with a big patterned grille hiding the day lights, a full-width rear
  // light bar, black cladding, roof rails and a charging flap.
  'tucson-2021': {
    frontRake: 0.6,
    rearRake: 0.3,
    noseDrop: 0.1,
    tailDrop: 0.06,
    cabinWidth: 0.88,
    sideWindows: 3,
    grille: 'parametric',
    rearLights: 'bar',
    roofRails: 'trim',
    spoiler: 'roof',
    cladding: true,
    chargePort: true,
    rimColour: '#121316',
    rimStyle: 'diamond-cut',
    glossPaint: true,
  },
}

function materials(paint: string, st: CarStyle): Record<MaterialName, MeshStandardMaterial> {
  const m = (name: MaterialName, opts: ConstructorParameters<typeof MeshStandardMaterial>[0]) => {
    const material = new MeshStandardMaterial(opts)
    material.name = name
    return material
  }
  const glossy = (name: MaterialName, opts: ConstructorParameters<typeof MeshPhysicalMaterial>[0]) => {
    const material = new MeshPhysicalMaterial(opts)
    material.name = name
    return material
  }
  const diamondCut = st.rimStyle === 'diamond-cut'
  return {
    paint: st.glossPaint
      ? glossy('paint', { color: paint, metalness: 0.55, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.04 })
      : m('paint', { color: paint, metalness: 0.35, roughness: 0.42 }),
    glass: m('glass', { color: '#1b2430', metalness: 0.5, roughness: 0.15 }),
    trim: m('trim', { color: '#1c1e22', metalness: 0.1, roughness: 0.85 }),
    chrome: m('chrome', { color: '#cfd4db', metalness: 0.9, roughness: 0.25 }),
    rim: diamondCut
      ? glossy('rim', { color: st.rimColour, metalness: 0.4, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 })
      : m('rim', { color: st.rimColour, metalness: 0.8, roughness: 0.35 }),
    // Machined (diamond-cut) aluminium: bright and almost mirror-smooth.
    'rim-face': m('rim-face', { color: '#e4e7eb', metalness: 1, roughness: 0.12 }),
    tyre: m('tyre', { color: '#111111', metalness: 0, roughness: 0.95 }),
    headlight: m('headlight', { color: '#fff7d6', emissive: '#fff3b0', emissiveIntensity: 0.5 }),
    taillight: m('taillight', { color: '#b91c1c', emissive: '#7f1d1d', emissiveIntensity: 0.6 }),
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
    g.deleteAttribute('uv')
    const list = this.byMaterial.get(material) ?? []
    list.push(g)
    this.byMaterial.set(material, list)
  }

  /** The same part on both sides of the car (x and -x). */
  both(material: MaterialName, geometry: BufferGeometry, [x, y, z]: Vec3, rotation: Vec3 = [0, 0, 0]) {
    this.add(material, geometry, [x, y, z], rotation)
    this.add(material, geometry, [-x, y, z], rotation)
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

/** Extrudes a side profile (x = along the car, y = up) across the car, centred on x = 0. */
function extrudeSide(shape: Shape, width: number, bevel: number) {
  const depth = Math.max(width - 2 * bevel, 0.001)
  const g = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 1,
    curveSegments: 10,
  })
  // Shape (x, y, extrude) → world (z, y, -x); then centre across the car.
  g.rotateY(-Math.PI / 2)
  g.translate(depth / 2, 0, 0)
  return g
}

/** A thin flat panel spanning from p1 to p2 in the side view (z, y), pushed `out` away from `centre`. */
function slab(parts: Parts, material: MaterialName, width: number, p1: [number, number], p2: [number, number], centre: [number, number], out: number) {
  const dz = p2[0] - p1[0]
  const dy = p2[1] - p1[1]
  const len = Math.hypot(dz, dy)
  let nz = dy / len
  let ny = -dz / len
  const mz = (p1[0] + p2[0]) / 2
  const my = (p1[1] + p2[1]) / 2
  if (nz * (mz - centre[0]) + ny * (my - centre[1]) < 0) {
    nz = -nz
    ny = -ny
  }
  parts.box(material, [width, 0.012, len], [0, my + ny * out, mz + nz * out], [Math.atan2(-dy, dz), 0, 0])
}

function buildCar(id: CarId) {
  const s: CarShape = carShapes[id]
  const st = styles[id]
  const parts = new Parts()
  const mats = materials(vehicles[id].colourHex, st)
  const L2 = s.length / 2
  const W2 = s.width / 2
  const H0 = s.clearance
  const belt = s.clearance + s.bodyHeight
  const top = belt + s.cabin.height
  const wr = s.wheelRadius
  const wheelX = W2 - 0.12
  const wheelZ = L2 - wr - 0.25
  const bevel = 0.03

  // Cabin footprint in the side view: base (on the belt line) and roof ends.
  const roofFront = s.cabin.offset + s.cabin.length / 2 - st.frontRake / 2
  const roofRear = s.cabin.offset - s.cabin.length / 2 + st.rearRake / 2
  const baseFront = Math.min(s.cabin.offset + s.cabin.length / 2 + st.frontRake / 2, L2 - 0.45)
  const baseRear = Math.max(s.cabin.offset - s.cabin.length / 2 - st.rearRake / 2, -L2 + 0.06)
  const noseTop = belt - st.noseDrop
  const tailTop = belt - st.tailDrop

  // --- Lower body: side profile with wheel-arch cut-outs ---
  const body = new Shape()
  const archR = wr + 0.07
  const archDz = Math.sqrt(Math.max(archR ** 2 - (H0 - wr) ** 2, 0.0001))
  const archA = Math.atan2(H0 - wr, archDz)
  body.moveTo(-L2 + 0.08, H0)
  for (const cz of [-wheelZ, wheelZ]) {
    body.lineTo(cz - archDz, H0)
    body.absarc(cz, wr, archR, Math.PI - archA, archA, true)
  }
  body.lineTo(L2 - 0.1, H0)
  body.lineTo(L2, H0 + 0.1)
  body.lineTo(L2, noseTop - 0.08)
  body.lineTo(L2 - 0.1, noseTop)
  body.lineTo(baseFront, belt)
  body.lineTo(-L2 + 0.1, belt)
  body.lineTo(-L2 + 0.02, tailTop)
  body.lineTo(-L2, tailTop - 0.06)
  body.lineTo(-L2, H0 + 0.1)
  body.closePath()
  parts.add('paint', extrudeSide(body, s.width, bevel))

  // --- Cabin (paint: pillars and roof), narrower than the body ---
  const cabinW = s.width * st.cabinWidth
  const cabinTop = top - bevel
  const cabin = new Shape()
  cabin.moveTo(baseRear, belt - 0.02)
  cabin.lineTo(baseFront, belt - 0.02)
  cabin.lineTo(roofFront, cabinTop - 0.03)
  cabin.lineTo(roofFront - 0.12, cabinTop)
  cabin.lineTo(roofRear + 0.12, cabinTop)
  cabin.lineTo(roofRear, cabinTop - 0.03)
  cabin.closePath()
  parts.add('paint', extrudeSide(cabin, cabinW, 0.02))
  const cabinOuter = cabinW / 2 + 0.02

  // --- Glass ---
  const centre: [number, number] = [(baseFront + baseRear) / 2, belt]
  const glassW = cabinW - 0.1
  slab(parts, 'glass', glassW, [baseFront - 0.06, belt + 0.03], [roofFront + 0.02, cabinTop - 0.05], centre, 0.03)
  slab(parts, 'glass', glassW, [baseRear + 0.04, belt + 0.06], [roofRear - 0.02, cabinTop - 0.05], centre, 0.03)

  // Side windows: the cabin side minus a frame, split by pillars.
  const winLow = belt + 0.06
  const winHigh = cabinTop - 0.07
  const along = (zBase: number, zRoof: number, y: number) => zBase + ((zRoof - zBase) * (y - belt)) / (cabinTop - belt)
  const frontEdge = (y: number) => along(baseFront, roofFront, y) - 0.1
  const rearEdge = (y: number) => along(baseRear, roofRear, y) + 0.1
  const pillar = 0.07
  const span = frontEdge(winHigh) - rearEdge(winHigh)
  // Split points measured from the front along the roof line; the estate/SUV adds a quarter light.
  const splits = st.sideWindows === 3 ? [0.4, 0.78] : [0.5]
  const cuts = splits.map((f) => frontEdge(winHigh) - span * f)
  const edges = [frontEdge, ...cuts.map((c) => () => c), rearEdge]
  for (let i = 0; i < edges.length - 1; i++) {
    const front = edges[i]
    const rear = edges[i + 1]
    const inset = (side: 'front' | 'rear') => (i === 0 && side === 'front') || (i === edges.length - 2 && side === 'rear') ? 0 : pillar / 2
    const pane = new Shape()
    pane.moveTo(rear(winLow) + inset('rear'), winLow)
    pane.lineTo(front(winLow) - inset('front'), winLow)
    pane.lineTo(front(winHigh) - inset('front'), winHigh)
    pane.lineTo(rear(winHigh) + inset('rear'), winHigh)
    pane.closePath()
    const g = new ExtrudeGeometry(pane, { depth: 0.01, bevelEnabled: false })
    g.rotateY(-Math.PI / 2)
    parts.add('glass', g, [cabinOuter + 0.012, 0, 0])
    parts.add('glass', g, [-cabinOuter, 0, 0])
  }

  // Door shut lines on the lower body.
  const doorFront = baseFront - 0.08
  for (const z of [doorFront, cuts[0], st.sideWindows === 3 ? cuts[1] : rearEdge(winLow) + 0.05]) {
    parts.both('trim', new BoxGeometry(0.006, s.bodyHeight * 0.72, 0.012), [W2 + 0.002, H0 + s.bodyHeight * 0.48, z])
  }
  // Door handles.
  for (const z of [cuts[0] + 0.12, (st.sideWindows === 3 ? cuts[1] : rearEdge(winLow)) + 0.18]) {
    parts.both('chrome', new BoxGeometry(0.02, 0.03, 0.12), [W2 + 0.006, belt - 0.1, z])
  }
  // Mirrors.
  parts.both('paint', new BoxGeometry(0.13, 0.09, 0.15), [cabinOuter + 0.06, belt + 0.08, baseFront - 0.14])

  // --- Wheels: tyre, rim with five dark slots, hub. Each wheel is its own node ("wheel-…"), centred on its axle,
  // so the game can spin it; the left and right wheels share their geometry (slots on the outer face). ---
  const wheelOf = (side: number) => {
    const w = new Parts()
    w.add('tyre', new CylinderGeometry(wr, wr, 0.24, 18), [0, 0, 0], [0, 0, Math.PI / 2])
    w.add('rim', new CylinderGeometry(wr * 0.64, wr * 0.64, 0.25, 18), [0, 0, 0], [0, 0, Math.PI / 2])
    if (st.rimStyle === 'diamond-cut') {
      // Five twin spokes and the outer lip, machined to silver on the outer face of the gloss-black wheel; the
      // pockets between the spokes stay black. A box's length (z) runs out from the hub after turning it by -a.
      const face = side * 0.128
      for (let k = 0; k < 5; k++) {
        for (const twin of [-0.11, 0.11]) {
          const a = (k / 5) * Math.PI * 2 + twin
          const r = wr * 0.36
          w.box('rim-face', [0.008, wr * 0.09, wr * 0.42], [face, Math.sin(a) * r, Math.cos(a) * r], [-a, 0, 0])
        }
      }
      w.add('rim-face', new TorusGeometry(wr * 0.6, wr * 0.035, 4, 24), [face, 0, 0], [0, Math.PI / 2, 0])
      w.add('rim', new CylinderGeometry(wr * 0.14, wr * 0.14, 0.262, 10), [0, 0, 0], [0, 0, Math.PI / 2])
      w.add('rim-face', new TorusGeometry(wr * 0.14, wr * 0.025, 4, 12), [face + side * 0.003, 0, 0], [0, Math.PI / 2, 0])
      return w
    }
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2
      w.box('trim', [0.008, wr * 0.13, wr * 0.26], [side * 0.127, Math.sin(a) * wr * 0.38, Math.cos(a) * wr * 0.38], [a, 0, 0])
    }
    w.add('trim', new CylinderGeometry(wr * 0.14, wr * 0.14, 0.26, 10), [0, 0, 0], [0, 0, Math.PI / 2])
    return w
  }
  const wheels = [-1, 1].flatMap((side) => {
    const template = wheelOf(side).toGroup('wheel', mats)
    return [-1, 1].map((end) => {
      const wheel = template.clone(true)
      wheel.name = `wheel-${side < 0 ? 'right' : 'left'}-${end < 0 ? 'rear' : 'front'}`
      wheel.position.set(side * wheelX, wr, end * wheelZ)
      return wheel
    })
  })

  // --- Front ---
  const front = L2 + bevel + 0.01
  const lampY = noseTop - 0.14
  const plate = (z: number, y: number, dir: number) => {
    parts.box('plate', [0.46, 0.11, 0.02], [0, y, z])
    parts.box('plate-band', [0.05, 0.11, 0.022], [-0.205, y, z + dir * 0.001])
  }
  plate(front + 0.01, H0 + 0.2, 1)

  switch (st.grille) {
    case 'polo':
      parts.both('headlight', new BoxGeometry(0.36, 0.11, 0.04), [W2 - 0.3, lampY, front])
      parts.box('trim', [0.5, 0.09, 0.04], [0, lampY + 0.01, front])
      parts.box('chrome', [0.5, 0.012, 0.045], [0, lampY + 0.03, front])
      parts.box('trim', [0.8, 0.12, 0.04], [0, H0 + 0.34, front])
      break
    case 'jetta':
      parts.both('headlight', new BoxGeometry(0.36, 0.12, 0.04), [W2 - 0.3, lampY, front])
      parts.box('trim', [0.56, 0.12, 0.04], [0, lampY, front])
      for (const dy of [-0.035, 0, 0.035]) parts.box('chrome', [0.56, 0.012, 0.045], [0, lampY + dy, front])
      parts.box('trim', [0.85, 0.1, 0.04], [0, H0 + 0.34, front])
      break
    case 'megane':
      parts.both('headlight', new BoxGeometry(0.4, 0.13, 0.04), [W2 - 0.3, lampY + 0.01, front])
      parts.box('trim', [0.36, 0.05, 0.04], [0, lampY + 0.03, front])
      parts.box('trim', [0.9, 0.15, 0.04], [0, H0 + 0.33, front])
      break
    case 'spindle': {
      parts.both('headlight', new BoxGeometry(0.34, 0.08, 0.04), [W2 - 0.28, lampY + 0.03, front])
      // Hourglass grille: wide at the top and bottom, pinched in the middle.
      const g = new Shape()
      const yTop = lampY + 0.05
      const yMid = lampY - 0.07
      const yLow = H0 + 0.27
      g.moveTo(-0.24, yTop)
      g.lineTo(0.24, yTop)
      g.lineTo(0.15, yMid)
      g.lineTo(0.34, yLow)
      g.lineTo(-0.34, yLow)
      g.lineTo(-0.15, yMid)
      g.closePath()
      const grille = new ExtrudeGeometry(g, { depth: 0.04, bevelEnabled: false })
      parts.add('trim', grille, [0, 0, front - 0.02])
      parts.box('chrome', [0.5, 0.012, 0.042], [0, yTop + 0.006, front])
      break
    }
    case 'parametric': {
      // Tall patterned grille across the whole nose; slim day-light strips hidden in its top corners;
      // the main lamps sit low in the bumper.
      const gw = s.width - 0.36
      const gTop = noseTop - 0.05
      const gLow = H0 + 0.3
      parts.box('trim', [gw, gTop - gLow, 0.04], [0, (gTop + gLow) / 2, front])
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 7; col++) {
          const x = -gw / 2 + 0.1 + col * ((gw - 0.2) / 6)
          const y = gLow + 0.07 + row * ((gTop - gLow - 0.14) / 2)
          parts.box('chrome', [0.05, 0.05, 0.045], [x, y, front + 0.002], [0, 0, Math.PI / 4])
        }
      }
      parts.both('headlight', new BoxGeometry(0.16, 0.03, 0.05), [gw / 2 - 0.1, gTop - 0.03, front + 0.003])
      parts.both('headlight', new BoxGeometry(0.2, 0.08, 0.04), [W2 - 0.22, H0 + 0.2, front])
      break
    }
  }

  // --- Rear ---
  const rear = -L2 - bevel - 0.01
  const tailY = tailTop - 0.14
  plate(rear - 0.01, H0 + 0.24, -1)
  switch (st.rearLights) {
    case 'corner':
      parts.both('taillight', new BoxGeometry(0.22, 0.16, 0.04), [W2 - 0.18, tailY, rear])
      break
    case 'wide':
      parts.both('taillight', new BoxGeometry(0.4, 0.1, 0.04), [W2 - 0.28, tailY, rear])
      break
    case 'pillar':
      // Tall lamps that climb the rear pillars of the estate.
      parts.both('taillight', new BoxGeometry(0.16, 0.12, 0.04), [W2 - 0.16, tailY, rear])
      parts.both('taillight', new BoxGeometry(0.1, 0.28, 0.04), [cabinW / 2 - 0.04, belt + 0.1, baseRear - 0.005])
      break
    case 'bar':
      parts.box('taillight', [s.width - 0.3, 0.035, 0.04], [0, tailY + 0.07, rear])
      parts.both('taillight', new BoxGeometry(0.12, 0.2, 0.04), [W2 - 0.12, tailY, rear])
      break
  }
  parts.box('trim', [s.width - 0.3, 0.08, 0.04], [0, H0 + 0.1, rear])

  // --- Extras ---
  if (st.roofRails) {
    const railLen = roofFront - roofRear - 0.3
    const railZ = (roofFront + roofRear) / 2
    for (const x of [cabinW / 2 - 0.1, -(cabinW / 2 - 0.1)]) {
      parts.box(st.roofRails, [0.04, 0.03, railLen], [x, top + 0.045, railZ])
      for (const end of [-1, 1]) parts.box(st.roofRails, [0.04, 0.05, 0.06], [x, top + 0.01, railZ + (end * railLen) / 2])
    }
  }
  if (st.spoiler === 'lip') parts.box('paint', [cabinW - 0.16, 0.03, 0.14], [0, top - 0.01, roofRear + 0.02])
  if (st.spoiler === 'roof') parts.box('paint', [cabinW - 0.08, 0.04, 0.22], [0, top - 0.005, roofRear - 0.02], [0.12, 0, 0])
  if (st.cladding) {
    for (const end of [-1, 1]) {
      parts.both('trim', new TorusGeometry(archR + 0.02, 0.05, 4, 14, Math.PI), [W2 - 0.02, wr, end * wheelZ], [0, Math.PI / 2, 0])
    }
    parts.both('trim', new BoxGeometry(0.04, 0.12, wheelZ * 2 - archR * 2 - 0.08), [W2, H0 + 0.07, 0])
    parts.box('trim', [s.width - 0.1, 0.14, 0.05], [0, H0 + 0.08, front])
    parts.box('chrome', [s.width - 0.7, 0.03, 0.052], [0, H0 + 0.05, front])
  }
  if (st.chargePort) {
    // A small flap outline on the rear-left quarter panel (plug-in hybrid). No lettering.
    parts.box('trim', [0.006, 0.14, 0.14], [W2 + 0.003, belt - 0.14, -wheelZ - 0.06])
    parts.box('paint', [0.006, 0.12, 0.12], [W2 + 0.006, belt - 0.14, -wheelZ - 0.06])
  }

  const car = parts.toGroup(id, mats)
  car.add(...wheels)
  return car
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
