import interBold from '@fontsource/inter/files/inter-latin-700-normal.woff?url'
import { Text } from '@react-three/drei'
import { Suspense, useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { boardText, BUILDING_FOOTPRINT, buildingGeometry, frontShift, type SignSpot, signSpot } from './buildings.ts'
import { type BusStop, buildingPosition, stopAccent } from './layout.ts'

/** One material for every building: the colours are in the geometry. */
const material = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 })

/**
 * The name on the building's board (the board itself is part of the building's geometry). The same name is in the
 * HTML around the game (stop prompt, timeline, inside card), so the canvas stays decorative.
 */
function NameText({ spot, text }: { spot: SignSpot; text: string }) {
  const { position, width, height } = spot
  const fitted = boardText(text, width, height)
  return (
    <Suspense fallback={null}>
      <Text
        font={interBold}
        position={[position[0], position[1], position[2] + 0.06]}
        fontSize={fitted.fontSize}
        textAlign="center"
        anchorX="center"
        anchorY="middle"
        color="#ffffff"
      >
        {fitted.text}
      </Text>
    </Suspense>
  )
}

/** The building behind a bus stop: one mesh (one draw call) with its name board, and the name on it. */
export function Building({ stop }: { stop: BusStop }) {
  const style = useMemo(() => ({ seed: stop.company, flag: stop.flag, accent: stopAccent(stop) }), [stop])
  const geometry = useMemo(() => buildingGeometry(stop.building, style), [stop.building, style])
  const shift = useMemo(() => frontShift(stop.building, style), [stop.building, style])
  const spot = signSpot(stop.building)
  return (
    <group position={buildingPosition(stop, BUILDING_FOOTPRINT.depth)}>
      <mesh geometry={geometry} material={material} castShadow receiveShadow />
      <group position={[0, 0, shift]}>
        <NameText spot={spot} text={stop.sign} />
      </group>
    </group>
  )
}
