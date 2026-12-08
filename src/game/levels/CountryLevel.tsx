import { CuboidCollider, RigidBody } from '@react-three/rapier'
import type { Level, Platform } from './layout.ts'

export interface LevelTheme {
  grass: string
  rock: string
  step: string
  /** Colours for the island markers (e.g. the country's flag colours). */
  accents: string[]
}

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
      {/* Marker post where the checkpoint will be (step 5) */}
      <mesh position={[0, h / 2 + 1, -d / 2 + 1]} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 2, 6]} />
        <meshStandardMaterial color="#e5e7eb" />
      </mesh>
      <mesh position={[0.6, h / 2 + 1.7, -d / 2 + 1]} castShadow>
        <boxGeometry args={[1.1, 0.6, 0.05]} />
        <meshStandardMaterial color={accent} />
      </mesh>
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
      {level.platforms.map((platform, i) => (
        // Explicit collider = exactly the walkable box. (Auto colliders would also wrap the decorative
        // rock and sign meshes, leaving invisible ledges around the islands.)
        <RigidBody key={platform.id} type="fixed" colliders={false} friction={1}>
          <CuboidCollider
            args={[platform.size[0] / 2, platform.size[1] / 2, platform.size[2] / 2]}
            position={platform.position}
          />
          {platform.kind === 'island' ? (
            <Island platform={platform} accent={theme.accents[i % theme.accents.length]} grass={theme.grass} rock={theme.rock} />
          ) : (
            <Step platform={platform} colour={theme.step} />
          )}
        </RigidBody>
      ))}
    </>
  )
}
