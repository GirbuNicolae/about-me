import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { useStore } from 'zustand'
import { gameStore } from '../store.ts'
import { CarModel } from '../vehicles/CarModel.tsx'
import { type Part, partsGeometry } from './buildings.ts'
import { BAY_HALF_LENGTH, CROSSING_HALF_WIDTH, type Level, NEAR_BACK, PARKED_Z, PAVEMENT_TOP, parkedCars, parkings, ROAD } from './layout.ts'

const ASPHALT = '#a19e98'
const PAINT = '#f8fafc'
const solid = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 })

/** The bays (asphalt cut into the near pavement, with white lines) and the zebra crossings, as one mesh. */
function markingParts(level: Level): Part[] {
  const kerb = ROAD.width / 2
  const depth = NEAR_BACK - kerb
  return parkings(level).flatMap((p): Part[] => [
    { shape: 'box', size: [BAY_HALF_LENGTH * 2, 0.17, depth], position: [p.x, 0.085, kerb + depth / 2], colour: ASPHALT },
    ...[-1, 1].map((end): Part => ({ shape: 'box', size: [0.12, 0.02, depth - 0.2], position: [p.x + end * BAY_HALF_LENGTH, 0.18, kerb + depth / 2], colour: PAINT })),
    // Zebra: stripes along the road, side by side across it
    ...Array.from({ length: 6 }, (_, i): Part => ({
      shape: 'box',
      size: [CROSSING_HALF_WIDTH * 2, 0.02, 0.5],
      position: [p.crossingX, 0.012, -kerb + 0.55 + i * ((ROAD.width - 1.1) / 5)],
      colour: PAINT,
    })),
  ])
}

/**
 * Across the road from the buildings: a parking bay for each car of the journey, where it waits (lights off) until
 * you walk up to it and get in, and a zebra crossing beside it. A car you got out of stays where you left it; the
 * car you are driving is not parked.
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
