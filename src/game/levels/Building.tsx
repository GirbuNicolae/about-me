import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { BUILDING_FOOTPRINT, buildingGeometry } from './buildings.ts'
import { type BusStop, buildingPosition, stopAccent } from './layout.ts'

/** One material for every building: the colours are in the geometry. */
const material = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 })

/** The building behind a bus stop: one mesh, one draw call. Decoration only (no text, no logos). */
export function Building({ stop }: { stop: BusStop }) {
  const geometry = useMemo(
    () => buildingGeometry(stop.building, { seed: stop.company, flag: stop.flag, accent: stopAccent(stop) }),
    [stop],
  )
  return (
    <mesh
      geometry={geometry}
      material={material}
      position={buildingPosition(stop, BUILDING_FOOTPRINT.depth)}
      castShadow
      receiveShadow
    />
  )
}
