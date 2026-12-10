import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { checkpoints } from '../../content.ts'
import { BorderLine } from './BorderLine.tsx'
import { Building } from './Building.tsx'
import { partsGeometry, shelterParts } from './buildings.ts'
import { Kiosk } from './Kiosk.tsx'
import { Lamps } from './Lamps.tsx'
import { Parkings } from './Parkings.tsx'
import { RoadWorks } from './RoadWorks.tsx'
import { Scenery } from './Scenery.tsx'
import {
  type BusStop,
  buildingSites,
  BUILDING_FRONT_Z,
  DOOR_PATH_HALF_WIDTH,
  doorPaths,
  type Level,
  type Vec3,
  PAVEMENT_TOP,
  ROAD,
  SIDEWALK_OUTER,
  roadBox,
  SHELTER_OFFSET_X,
  SHELTER_Z,
  stopAccent,
} from './layout.ts'

const ASPHALT = '#a19e98'
/** The shelter is drawn at this scale: small beside the building, whose name is the stop's main sign. */
const SHELTER_SCALE = 0.35

const finishId = checkpoints.find((c) => c.kind === 'contact')?.id

/**
 * The one straight road, start to finish. Its top is y = 0; the grass sits a little lower, so the two surfaces
 * never share a plane (no flickering where they meet).
 */
function Road({ level }: { level: Level }) {
  // Drawn on past the finish, where it is closed (you can't go past the road works).
  const { position, size } = roadBox(level, true)
  const [l, h, w] = size
  // The centre line: every dash merged into one mesh (one draw call).
  const line = useMemo(
    () =>
      partsGeometry(`centre-line:${l}`, () =>
        Array.from({ length: Math.floor(l / 3) }, (_, i) => ({
          shape: 'box' as const,
          size: [1.4, 0.02, 0.15] as Vec3,
          position: [-l / 2 + 1.5 + i * 3, h / 2 + 0.01, 0] as Vec3,
          colour: '#f8fafc',
        })),
      ),
    [l, h],
  )
  return (
    <group position={position}>
      <mesh receiveShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial color={ASPHALT} flatShading />
      </mesh>
      <mesh geometry={line} material={solid} />
      {/* Kerbs */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0, h / 2 + 0.06, side * (w / 2 - 0.1)]} castShadow>
          <boxGeometry args={[l, 0.12, 0.2]} />
          <meshStandardMaterial color="#e5e7eb" />
        </mesh>
      ))}
    </group>
  )
}

/** One material for the merged shelters and bays: the colours are in the geometry. */
const solid = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 })

/** A bus stop: a small shelter behind the far kerb (its name is on the building; no markings on the road). */
function Stop({ stop }: { stop: BusStop }) {
  const accent = stopAccent(stop)
  const shelter = useMemo(() => partsGeometry(`shelter:${accent}`, () => shelterParts(accent)), [accent])
  return (
    <group position={[stop.x, 0, 0]}>
      {/* Beside the stop, so the path from the bay to the building's door stays clear */}
      <group position={[SHELTER_OFFSET_X, 0, SHELTER_Z]} scale={SHELTER_SCALE}>
        <mesh geometry={shelter} material={solid} castShadow />
        <mesh position={[0, 1.2, -0.4]}>
          <boxGeometry args={[4.6, 2.2, 0.08]} />
          <meshStandardMaterial color="#93c5fd" transparent opacity={0.55} />
        </mesh>
      </group>
    </group>
  )
}

/** A paved path from the back of the far pavement up to each building's door, with a kerb down each side. One mesh. */
function DoorPaths({ level }: { level: Level }) {
  const paths = useMemo(
    () =>
      partsGeometry(`door-paths:${level.stops.map((s) => s.doorX).join(',')}`, () => {
        const near = -SIDEWALK_OUTER + 0.1
        const length = near - BUILDING_FRONT_Z
        const z = (near + BUILDING_FRONT_Z) / 2
        return doorPaths(level).flatMap((door) => [
          {
            shape: 'box' as const,
            size: [DOOR_PATH_HALF_WIDTH * 2, 0.04, length] as Vec3,
            position: [door.x, PAVEMENT_TOP + 0.02, z] as Vec3,
            colour: '#d3c7b4',
          },
          ...[-1, 1].map((side) => ({
            shape: 'box' as const,
            size: [0.12, 0.08, length] as Vec3,
            position: [door.x + side * (DOOR_PATH_HALF_WIDTH + 0.06), PAVEMENT_TOP + 0.04, z] as Vec3,
            colour: '#b8ad9c',
          })),
        ])
      }),
    [level],
  )
  return <mesh geometry={paths} material={solid} receiveShadow />
}

/** Chequered flags either side of the finish stop, on the near verge. */
function FinishFlags({ stop }: { stop: BusStop }) {
  return (
    <group position={[stop.x, 0, ROAD.width / 2 + 0.8]}>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 3.5, 0, 0]}>
          <mesh position={[0, 1.4, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.07, 2.8, 6]} />
            <meshStandardMaterial color="#e5e7eb" />
          </mesh>
          {Array.from({ length: 6 }, (_, i) => (
            <mesh key={i} position={[0.2 + (i % 3) * 0.3, 2.45 - Math.floor(i / 3) * 0.3, 0]}>
              <boxGeometry args={[0.3, 0.3, 0.04]} />
              <meshStandardMaterial color={((i % 3) + Math.floor(i / 3)) % 2 === 0 ? '#111111' : '#ffffff'} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

/** Renders the journey: one road, the land along it, the stops, borders and finish. */
export function JourneyLevel({ level }: { level: Level }) {
  const sites = useMemo(() => buildingSites(level), [level])
  return (
    <>
      <Road level={level} />
      {level.stops.map((stop) => (
        <Stop key={stop.segmentId} stop={stop} />
      ))}
      {sites.map((site) => (
        <Building key={site.stops[0].segmentId} site={site} />
      ))}
      {level.borders.map((border) => (
        <BorderLine key={border.x} border={border} />
      ))}
      {level.kiosk && <Kiosk kiosk={level.kiosk} />}
      <Scenery level={level} />
      <Lamps level={level} />
      <Parkings level={level} />
      <DoorPaths level={level} />
      <RoadWorks level={level} />
      {level.stops
        .filter((stop) => stop.segmentId === finishId)
        .map((stop) => (
          <FinishFlags key={stop.segmentId} stop={stop} />
        ))}
    </>
  )
}
