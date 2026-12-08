import { useMemo } from 'react'
import type { Group, Mesh } from 'three'
import { useStore } from 'zustand'
import { carVariant, modelStore } from './modelLoader.ts'
import { vehicles } from '../../content.ts'
import { type CarId, carShapes } from './shapes.ts'

const GLASS = '#1f2937'
const TYRE = '#111111'

/**
 * A low-poly car standing on y = 0, facing +z. It starts as the simple box-and-cylinder car and becomes the
 * detailed .glb model once that has downloaded (see modelLoader.ts). No text on or above it, and never a
 * manufacturer logo.
 */
export function CarModel({ id }: { id: CarId }) {
  const scenes = useStore(modelStore, (s) => s.scenes)
  return carVariant(id, scenes) === 'detailed' ? <DetailedCar scene={scenes[id]!} /> : <PrimitiveCar id={id} />
}

function DetailedCar({ scene }: { scene: Group }) {
  const object = useMemo(() => {
    const copy = scene.clone(true)
    copy.traverse((o) => {
      if ((o as Mesh).isMesh) o.castShadow = true
    })
    return copy
  }, [scene])
  return <primitive object={object} />
}

/** The same car built from boxes and cylinders: no download needed. */
function PrimitiveCar({ id }: { id: CarId }) {
  const shape = carShapes[id]
  const vehicle = vehicles[id]
  const { length, width, bodyHeight, clearance, wheelRadius, cabin } = shape
  const bodyY = clearance + bodyHeight / 2
  const cabinY = clearance + bodyHeight + cabin.height / 2
  const wheelX = width / 2 - 0.12
  const wheelZ = length / 2 - wheelRadius - 0.25

  return (
    <group>
      {/* Lower body */}
      <mesh position={[0, bodyY, 0]} castShadow>
        <boxGeometry args={[width, bodyHeight, length]} />
        <meshStandardMaterial color={vehicle.colourHex} flatShading metalness={0.3} roughness={0.5} />
      </mesh>
      {/* Cabin: glass, with a roof in the body colour */}
      <mesh position={[0, cabinY - 0.04, cabin.offset]} castShadow>
        <boxGeometry args={[width - 0.12, cabin.height - 0.08, cabin.length]} />
        <meshStandardMaterial color={GLASS} metalness={0.6} roughness={0.2} />
      </mesh>
      <mesh position={[0, cabinY + cabin.height / 2 - 0.04, cabin.offset]} castShadow>
        <boxGeometry args={[width - 0.08, 0.08, cabin.length + 0.04]} />
        <meshStandardMaterial color={vehicle.colourHex} flatShading metalness={0.3} roughness={0.5} />
      </mesh>
      {/* Wheels */}
      {[-1, 1].flatMap((side) =>
        [-1, 1].map((end) => (
          <mesh key={`${side}${end}`} position={[side * wheelX, wheelRadius, end * wheelZ]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[wheelRadius, wheelRadius, 0.26, 10]} />
            <meshStandardMaterial color={TYRE} />
          </mesh>
        )),
      )}
      {/* Head- and tail-lights */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * (width / 2 - 0.25), bodyY + 0.08, length / 2 + 0.01]}>
            <boxGeometry args={[0.3, 0.12, 0.04]} />
            <meshStandardMaterial color="#fff7d6" emissive="#fff3b0" emissiveIntensity={0.4} />
          </mesh>
          <mesh position={[side * (width / 2 - 0.22), bodyY + 0.08, -length / 2 - 0.01]}>
            <boxGeometry args={[0.26, 0.1, 0.04]} />
            <meshStandardMaterial color="#b91c1c" />
          </mesh>
        </group>
      ))}
    </group>
  )
}
