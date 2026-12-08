import interBold from '@fontsource/inter/files/inter-latin-700-normal.woff?url'
import { Text } from '@react-three/drei'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { Suspense } from 'react'
import type { Level, Platform } from './layout.ts'

export interface LevelTheme {
  grass: string
  rock: string
  step: string
  /** Colours for the island markers (e.g. the country's flag colours). */
  accents: string[]
}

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

/** Renders a generated level as fixed physics bodies with simple low-poly meshes. */
export function CountryLevel({ level, theme }: { level: Level; theme: LevelTheme }) {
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
          {platform.kind === 'island' ? (
            <Island platform={platform} accent={theme.accents[level.islands.indexOf(platform) % theme.accents.length]} grass={theme.grass} rock={theme.rock} />
          ) : (
            <Step platform={platform} colour={theme.step} />
          )}
        </RigidBody>
      ))}
    </>
  )
}
