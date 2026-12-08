import interBold from '@fontsource/inter/files/inter-latin-700-normal.woff?url'
import { Text } from '@react-three/drei'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { Suspense } from 'react'
import { checkpoints, type Country, journey } from '../../content.ts'
import { welcomeText } from '../../components/countryText.ts'
import { Building } from './Building.tsx'
import { Kiosk } from './Kiosk.tsx'
import {
  type Border,
  type BusStop,
  GRASS_TOP,
  type Level,
  ROAD,
  roadBox,
  roadWalls,
  SHELTER_Z,
  stopAccent,
  type Verge,
  VERGE_HALF_DEPTH,
} from './layout.ts'

const GRASS = '#6fae4f'
const EARTH = '#8a7a66'
const ASPHALT = '#3f4652'
const SIGN_WIDTH = 7

const flagColours = (country: Country | undefined) =>
  journey.find((leg) => leg.country === country)?.flagColours ?? ['#64748b', '#94a3b8', '#cbd5e1']

const finishId = checkpoints.find((c) => c.kind === 'contact')?.id

/**
 * The one straight road, start to finish. Its top is y = 0; the grass sits a little lower, so the two surfaces
 * never share a plane (no flickering where they meet).
 */
function Road({ level }: { level: Level }) {
  const { position, size } = roadBox(level)
  const [l, h, w] = size
  const dashes = Math.floor(l / 3)
  return (
    <group position={position}>
      <mesh receiveShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial color={ASPHALT} flatShading />
      </mesh>
      {/* Centre line */}
      {Array.from({ length: dashes }, (_, i) => (
        <mesh key={i} position={[-l / 2 + 1.5 + i * 3, h / 2 + 0.01, 0]}>
          <boxGeometry args={[1.4, 0.02, 0.15]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
      ))}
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

/** A country's land along the road: grass on top, earth below, floating over the water. */
function VergeLand({ verge }: { verge: Verge }) {
  const length = verge.toX - verge.fromX
  return (
    <group position={[(verge.fromX + verge.toX) / 2, 0, 0]}>
      <mesh position={[0, GRASS_TOP - 0.25, 0]} receiveShadow>
        <boxGeometry args={[length, 0.5, VERGE_HALF_DEPTH * 2]} />
        <meshStandardMaterial color={GRASS} flatShading />
      </mesh>
      <mesh position={[0, -1.6, 0]}>
        <boxGeometry args={[length - 1, 2.1, VERGE_HALF_DEPTH * 2 - 1]} />
        <meshStandardMaterial color={EARTH} flatShading />
      </mesh>
    </group>
  )
}

/** A bus stop: a yellow bay on the road and a shelter behind the far kerb, with the stop's name on its roof. */
function Stop({ stop }: { stop: BusStop }) {
  const accent = stopAccent(stop)
  return (
    <group position={[stop.x, 0, 0]}>
      {/* Bus bay: a yellow box marked along the far kerb */}
      {[-1, 1].map((end) => (
        <mesh key={end} position={[end * 3, 0.012, -ROAD.width / 2 + 0.9]}>
          <boxGeometry args={[0.15, 0.02, 1.4]} />
          <meshStandardMaterial color="#facc15" />
        </mesh>
      ))}
      <mesh position={[0, 0.012, -ROAD.width / 2 + 1.55]}>
        <boxGeometry args={[6.15, 0.02, 0.15]} />
        <meshStandardMaterial color="#facc15" />
      </mesh>
      {/* Shelter: posts, back panel, roof */}
      <group position={[0, 0, SHELTER_Z]}>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 2.2, 1.2, 0.4]} castShadow>
            <boxGeometry args={[0.12, 2.4, 0.12]} />
            <meshStandardMaterial color="#cbd5e1" />
          </mesh>
        ))}
        <mesh position={[0, 1.2, -0.4]} castShadow>
          <boxGeometry args={[4.6, 2.2, 0.08]} />
          <meshStandardMaterial color="#93c5fd" transparent opacity={0.55} />
        </mesh>
        <mesh position={[0, 2.45, 0]} castShadow>
          <boxGeometry args={[4.9, 0.14, 1.3]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        {/* Bench */}
        <mesh position={[0, 0.45, -0.15]} castShadow>
          <boxGeometry args={[3, 0.1, 0.4]} />
          <meshStandardMaterial color="#a16207" />
        </mesh>
        {/* Name board on the roof, with a stripe in the country's colours */}
        <group position={[0, 3.25, 0]}>
          <mesh castShadow>
            <boxGeometry args={[SIGN_WIDTH, 1.2, 0.12]} />
            <meshStandardMaterial color="#1f2937" />
          </mesh>
          <mesh position={[0, -0.66, 0.02]}>
            <boxGeometry args={[SIGN_WIDTH, 0.12, 0.12]} />
            <meshStandardMaterial color={accent} />
          </mesh>
          {/* The font is bundled with the site (troika would otherwise fetch one from a CDN). */}
          <Suspense fallback={null}>
            <Text
              font={interBold}
              position={[0, 0, 0.07]}
              fontSize={0.48}
              maxWidth={SIGN_WIDTH - 0.6}
              textAlign="center"
              anchorX="center"
              anchorY="middle"
              color="#ffffff"
            >
              {stop.label}
            </Text>
          </Suspense>
        </group>
      </group>
    </group>
  )
}

/** A vertical tricolour flag panel. */
function Tricolour({ colours, width, height }: { colours: readonly string[]; width: number; height: number }) {
  return (
    <>
      {colours.map((colour, i) => (
        <mesh key={i} position={[(i - 1) * (width / 3), 0, 0]}>
          <boxGeometry args={[width / 3, height, 0.06]} />
          <meshStandardMaterial color={colour} />
        </mesh>
      ))}
    </>
  )
}

/** The border: a big "Welcome to …" board beside the road, over the water, with the new country's flag. */
function BorderGate({ border }: { border: Border }) {
  const colours = flagColours(border.country)
  return (
    <group position={[border.x, 0, -(ROAD.width / 2 + 0.6)]}>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 4.2, 1.8, -0.1]} castShadow>
          <cylinderGeometry args={[0.12, 0.12, 3.6, 6]} />
          <meshStandardMaterial color="#e5e7eb" />
        </mesh>
      ))}
      <mesh position={[0, 3.2, 0]} castShadow>
        <boxGeometry args={[9, 1.6, 0.14]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>
      <group position={[-3.3, 3.2, 0.09]}>
        {/* A light frame, so a black stripe (Belgium) still stands out on the dark board */}
        <mesh position={[0, 0, -0.02]}>
          <boxGeometry args={[1.7, 1.2, 0.04]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
        <Tricolour colours={colours} width={1.5} height={1} />
      </group>
      <Suspense fallback={null}>
        <Text
          font={interBold}
          position={[0.8, 3.2, 0.09]}
          fontSize={0.62}
          anchorX="center"
          anchorY="middle"
          color="#ffffff"
        >
          {welcomeText(border.country)}
        </Text>
      </Suspense>
    </group>
  )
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

/** Renders the journey: one road with its walls (physics), the land along it, the stops, borders and finish. */
export function JourneyLevel({ level }: { level: Level }) {
  const road = roadBox(level)
  return (
    <>
      <RigidBody type="fixed" colliders={false} friction={1}>
        {/* Exactly the road surface; invisible walls along both kerbs and across the ends keep everyone on it. */}
        <CuboidCollider args={[road.size[0] / 2, road.size[1] / 2, road.size[2] / 2]} position={road.position} />
        {roadWalls(level).map((wall, i) => (
          <CuboidCollider key={i} args={wall.halfExtents} position={wall.position} />
        ))}
      </RigidBody>
      <Road level={level} />
      {level.verges.map((verge) => (
        <VergeLand key={verge.country} verge={verge} />
      ))}
      {level.stops.map((stop) => (
        <Stop key={stop.segmentId} stop={stop} />
      ))}
      {level.stops.map((stop) => (
        <Building key={stop.segmentId} stop={stop} />
      ))}
      {level.kiosk && <Kiosk kiosk={level.kiosk} />}
      {level.borders.map((border) => (
        <BorderGate key={border.x} border={border} />
      ))}
      {level.stops
        .filter((stop) => stop.segmentId === finishId)
        .map((stop) => (
          <FinishFlags key={stop.segmentId} stop={stop} />
        ))}
    </>
  )
}
