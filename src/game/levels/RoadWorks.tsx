import interBold from '@fontsource/inter/files/inter-latin-700-normal.woff?url'
import { Text } from '@react-three/drei'
import { Suspense, useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { roadAhead } from '../../content.ts'
import { type Part, partsGeometry } from './buildings.ts'
import { roadWorksParts, WORKS_SIGN } from './roadWorks.ts'
import type { Level } from './layout.ts'

const material = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.8 })

/**
 * Where the journey ends for now: a road-works fence across the road (where the invisible end wall stands), with an
 * "Unknown future" sign, cones, a digger and scaffolding on the closed road beyond, which goes on into the fog. The
 * sign's words are in the HTML too (the timeline).
 */
export function RoadWorks({ level }: { level: Level }) {
  const geometry = useMemo(() => partsGeometry(`road-works:${level.ahead.fromX}`, (): Part[] => roadWorksParts()), [level])
  const [x, y, z] = WORKS_SIGN.position
  return (
    <group position={[level.ahead.fromX, 0, 0]}>
      <mesh geometry={geometry} material={material} castShadow receiveShadow />
      <Suspense fallback={null}>
        <Text
          font={interBold}
          position={[x, y, z + 0.08]}
          fontSize={0.62}
          maxWidth={WORKS_SIGN.width - 0.5}
          textAlign="center"
          anchorX="center"
          anchorY="middle"
          color="#111827"
        >
          {roadAhead.sign}
        </Text>
      </Suspense>
    </group>
  )
}
