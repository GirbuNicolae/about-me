import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { useStore } from 'zustand'
import { gameStore } from '../store.ts'
import { CarModel } from '../vehicles/CarModel.tsx'
import { type Part, partsGeometry } from './buildings.ts'
import { type Level, NEAR_BACK, PARKED_Z, PAVEMENT_TOP, parkedCars, parkingSpaces, ROAD, SPACE_LENGTH } from './layout.ts'

const ASPHALT = '#a19e98'
const PAINT = '#f8fafc'
const solid = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 })

/** The row of parking spaces along the whole near side: asphalt with a white line between each space, as one mesh. */
function markingParts(level: Level): Part[] {
  const kerb = ROAD.width / 2
  const depth = NEAR_BACK - kerb
  const spaces = parkingSpaces(level)
  if (spaces.length === 0) return []
  const from = spaces[0] - SPACE_LENGTH / 2
  const to = spaces[spaces.length - 1] + SPACE_LENGTH / 2
  return [
    { shape: 'box', size: [to - from, 0.17, depth], position: [(from + to) / 2, 0.085, kerb + depth / 2], colour: ASPHALT },
    ...[...spaces.map((x) => x - SPACE_LENGTH / 2), to].map(
      (x): Part => ({ shape: 'box', size: [0.12, 0.02, depth - 0.2], position: [x, 0.18, kerb + depth / 2], colour: PAINT }),
    ),
  ]
}

/**
 * Across the road from the buildings: a row of parking spaces, with each car of the journey waiting (lights off) in
 * one until you get in. A car you get out of parks in the nearest free space; the car you are driving is not parked.
 */
export function Parkings({ level }: { level: Level }) {
  const driving = useStore(gameStore, (s) => s.vehicle)
  const moved = useStore(gameStore, (s) => s.parked)
  const cars = useMemo(() => parkedCars(level, moved), [level, moved])
  const markings = useMemo(() => partsGeometry(`parkings:${level.road.fromX}:${level.road.toX}`, () => markingParts(level)), [level])
  return (
    <>
      <mesh geometry={markings} material={solid} receiveShadow />
      {cars
        .filter((p) => p.car !== driving)
        .map((p) => (
          <group key={p.car} position={[p.x, PAVEMENT_TOP + 0.02, PARKED_Z]} rotation={[0, Math.PI / 2, 0]}>
            <CarModel id={p.car} lights={false} />
          </group>
        ))}
    </>
  )
}
