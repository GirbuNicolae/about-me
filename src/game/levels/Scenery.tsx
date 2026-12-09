import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { partsGeometry } from './buildings.ts'
import type { Level } from './layout.ts'
import { sceneryChunks } from './scenery.ts'

/** One material for all of it: the colours are in the geometry. */
const material = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 })

/**
 * Pavements, trees, bushes and fences along the road (see scenery.ts): one mesh per stretch of road, so a frame draws
 * only the stretches in view. Decoration only: they neither cast nor receive shadows (cheaper on slow GPUs) and hide nothing.
 */
export function Scenery({ level }: { level: Level }) {
  const chunks = useMemo(() => sceneryChunks(level).map((c) => partsGeometry(c.key, () => c.parts)), [level])
  return (
    <>
      {chunks.map((geometry, i) => (
        <mesh key={i} geometry={geometry} material={material} />
      ))}
    </>
  )
}
