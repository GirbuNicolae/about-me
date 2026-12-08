import interBold from '@fontsource/inter/files/inter-latin-700-normal.woff?url'
import { Text } from '@react-three/drei'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { Suspense } from 'react'
import { checkpoints, type Country, journey, vehicles } from '../../content.ts'
import { welcomeText } from '../../components/rideText.ts'
import { type Border, type GaragePad, kerbWalls, type Level, PAD, type Platform } from './layout.ts'

const GRASS = '#6fae4f'
const ROCK = '#8a7a66'
const STEP = '#a8a29e'

const flagColours = (country: Country | undefined) =>
  journey.find((leg) => leg.country === country)?.flagColours ?? ['#64748b', '#94a3b8', '#cbd5e1']

const finishId = checkpoints.find((c) => c.kind === 'contact')?.id

const SIGN_WIDTH = 8

function Island({ platform, accent, grass, rock }: { platform: Platform; accent: string; grass: string; rock: string }) {
  const [w, h, d] = platform.size
  return (
    <group position={platform.position}>
      <mesh receiveShadow castShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={grass} flatShading />
      </mesh>
      {/* Rocky underside so islands read as floating */}
      <mesh position={[0, -h / 2 - 1.2, 0]} rotation={[Math.PI, 0, 0]} castShadow>
        <coneGeometry args={[w * 0.55, 2.4, 6]} />
        <meshStandardMaterial color={rock} flatShading />
      </mesh>
      {/* Checkpoint sign at the back of the island: two posts, a board with the name, a stripe in the flag colour */}
      <group position={[0, h / 2, -d / 2 + 1]}>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * (SIGN_WIDTH / 2 - 0.4), 1.1, -0.1]} castShadow>
            <cylinderGeometry args={[0.1, 0.1, 2.2, 6]} />
            <meshStandardMaterial color="#e5e7eb" />
          </mesh>
        ))}
        <mesh position={[0, 2.3, 0]} castShadow>
          <boxGeometry args={[SIGN_WIDTH, 1.3, 0.12]} />
          <meshStandardMaterial color="#1f2937" />
        </mesh>
        <mesh position={[0, 1.58, 0.02]}>
          <boxGeometry args={[SIGN_WIDTH, 0.14, 0.12]} />
          <meshStandardMaterial color={accent} />
        </mesh>
        {platform.label && (
          // The font is bundled with the site (troika would otherwise fetch one from a CDN).
          <Suspense fallback={null}>
            <Text
              font={interBold}
              position={[0, 2.3, 0.07]}
              fontSize={0.5}
              maxWidth={SIGN_WIDTH - 0.6}
              textAlign="center"
              anchorX="center"
              anchorY="middle"
              color="#ffffff"
            >
              {platform.label}
            </Text>
          </Suspense>
        )}
      </group>
    </group>
  )
}

function Step({ platform, colour }: { platform: Platform; colour: string }) {
  return (
    <mesh position={platform.position} receiveShadow castShadow>
      <boxGeometry args={platform.size} />
      <meshStandardMaterial color={colour} flatShading />
    </mesh>
  )
}

function Road({ platform }: { platform: Platform }) {
  const [l, h, w] = platform.size
  const dashes = Math.floor(l / 2)
  return (
    <group position={platform.position}>
      <mesh receiveShadow castShadow>
        <boxGeometry args={[l, h, w]} />
        <meshStandardMaterial color="#3f4652" flatShading />
      </mesh>
      {/* Centre line */}
      {Array.from({ length: dashes }, (_, i) => (
        <mesh key={i} position={[-l / 2 + 1 + i * 2, h / 2 + 0.01, 0]}>
          <boxGeometry args={[1, 0.02, 0.15]} />
          <meshStandardMaterial color="#f8fafc" />
        </mesh>
      ))}
      {/* Kerbs */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0, h / 2 + 0.06, side * (w / 2 - 0.1)]}>
          <boxGeometry args={[l, 0.12, 0.2]} />
          <meshStandardMaterial color="#e5e7eb" />
        </mesh>
      ))}
    </group>
  )
}

/** A garage pad where the ride changes: a flat bay striped in the new car's colour, with "GARAGE" painted on. */
function Pad({ pad }: { pad: GaragePad }) {
  const colour = vehicles[pad.vehicle].colourHex
  return (
    <group position={[pad.x, 0.02, 0]}>
      <mesh receiveShadow>
        <boxGeometry args={[PAD.size, 0.04, PAD.size]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (PAD.size / 2 - 0.1), 0.03, 0]}>
          <boxGeometry args={[0.2, 0.04, PAD.size]} />
          <meshStandardMaterial color={colour} />
        </mesh>
      ))}
      <Suspense fallback={null}>
        <Text
          font={interBold}
          position={[0, 0.05, PAD.size / 2 - 0.45]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.42}
          anchorX="center"
          anchorY="middle"
          color="#facc15"
        >
          GARAGE
        </Text>
      </Suspense>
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

/** The border on a bridge: a big "Welcome to …" board beside the road, with the new country's flag. */
function BorderGate({ border }: { border: Border }) {
  const colours = flagColours(border.country)
  return (
    <group position={[border.x, 0, -3.6]}>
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

/** Chequered flags at the front corners of the finish island. */
function FinishFlags({ platform }: { platform: Platform }) {
  const [w, , d] = platform.size
  return (
    <group position={[platform.position[0], 0, 0]}>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * (w / 2 - 0.6), 0, d / 2 - 0.6]}>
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

/** Renders the generated world as fixed physics bodies with simple low-poly meshes. */
export function CountryLevel({ level }: { level: Level }) {
  return (
    <>
      {level.platforms.map((platform) => (
        // Explicit collider = exactly the walkable box. (Auto colliders would also wrap the decorative
        // rock and sign meshes, leaving invisible ledges around the islands.)
        <RigidBody key={platform.id} type="fixed" colliders={false} friction={1}>
          <CuboidCollider
            args={[platform.size[0] / 2, platform.size[1] / 2, platform.size[2] / 2]}
            position={platform.position}
          />
          {platform.kind === 'road' &&
            // Invisible barriers along the kerbs keep cars on the road.
            kerbWalls(platform).map((wall, i) => (
              <CuboidCollider key={i} args={wall.halfExtents} position={wall.position} />
            ))}
          {platform.kind === 'island' ? (
            <Island
              platform={platform}
              accent={flagColours(platform.country)[(platform.indexInCountry ?? 0) % 3]}
              grass={GRASS}
              rock={ROCK}
            />
          ) : platform.kind === 'road' ? (
            <Road platform={platform} />
          ) : (
            <Step platform={platform} colour={STEP} />
          )}
        </RigidBody>
      ))}
      {level.pads.map((pad) => (
        <Pad key={pad.segmentId} pad={pad} />
      ))}
      {level.borders.map((border) => (
        <BorderGate key={border.x} border={border} />
      ))}
      {level.islands
        .filter((island) => island.segmentId === finishId)
        .map((island) => (
          <FinishFlags key={island.id} platform={island} />
        ))}
    </>
  )
}
