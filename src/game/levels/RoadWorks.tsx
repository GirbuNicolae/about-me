import interBold from '@fontsource/inter/files/inter-latin-700-normal.woff?url'
import { Text } from '@react-three/drei'
import { Suspense, useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { useStore } from 'zustand'
import { roadAhead } from '../../content.ts'
import { gameStore } from '../store.ts'
import { type Part, partsGeometry } from './buildings.ts'
import { roadblockParts, roadWorksParts, WORKS_SIGN } from './roadWorks.ts'
import type { Level } from './layout.ts'

const material = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.8 })

/** The sign's words are drawn only from this close (m): out of sight there is no text to lay out or draw. */
const SIGN_RANGE = 80

/**
 * Where the road is closed: before the start, a roadblock; and where the journey ends for now, a road-works fence across the road (where the invisible end wall stands), with an
 * "Unknown future" sign, cones, a digger and scaffolding on the closed road beyond, which goes on into the fog. The
 * sign's words are in the HTML too (the timeline).
 */
export function RoadWorks({ level }: { level: Level }) {
  const block = useMemo(() => partsGeometry('roadblock', (): Part[] => roadblockParts()), [])
  const geometry = useMemo(() => partsGeometry(`road-works:${level.ahead.fromX}`, (): Part[] => roadWorksParts()), [level])
  const [x, y, z] = WORKS_SIGN.position
  const near = useStore(gameStore, (s) => s.player[0] > level.ahead.fromX - SIGN_RANGE)
  return (
    <>
      {/* Before the start, the road is closed by a roadblock. */}
      <mesh geometry={block} material={material} position={[level.behind.toX, 0, 0]} receiveShadow />
      <group position={[level.ahead.fromX, 0, 0]}>
        {/* No shadows cast: the site is a lot of small parts, and the shadow pass would draw them all again. */}
        <mesh geometry={geometry} material={material} receiveShadow />
        {near && (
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
        )}
      </group>
    </>
  )
}
