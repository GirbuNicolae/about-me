import interBold from '@fontsource/inter/files/inter-latin-700-normal.woff?url'
import { Text } from '@react-three/drei'
import { Suspense } from 'react'
import { type Kiosk as KioskSpot, SHELTER_Z } from './layout.ts'

const BOARD = '#1d4ed8'

/**
 * The "Ask me" info kiosk beside the first stop, behind the far kerb: a booth with a glowing screen and a sign.
 * Standing in front of it, E/Enter (or the Ask button) opens the chat; the prompt says so in HTML too.
 */
export function Kiosk({ kiosk }: { kiosk: KioskSpot }) {
  return (
    <group position={[kiosk.x, 0, SHELTER_Z]}>
      <mesh position={[0, 1.1, 0]} castShadow>
        <boxGeometry args={[1.3, 2.2, 0.5]} />
        <meshStandardMaterial color="#1e293b" flatShading />
      </mesh>
      <mesh position={[0, 1.45, 0.26]}>
        <boxGeometry args={[1, 0.75, 0.04]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.6} />
      </mesh>
      <group position={[0, 2.75, 0]}>
        <mesh castShadow>
          <boxGeometry args={[2.2, 0.75, 0.12]} />
          <meshStandardMaterial color={BOARD} />
        </mesh>
        <Suspense fallback={null}>
          <Text font={interBold} position={[0, 0, 0.07]} fontSize={0.42} anchorX="center" anchorY="middle" color="#ffffff">
            Ask me
          </Text>
        </Suspense>
      </group>
    </group>
  )
}
