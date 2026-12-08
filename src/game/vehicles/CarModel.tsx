import interBold from '@fontsource/inter/files/inter-latin-700-normal.woff?url'
import { Billboard, Text } from '@react-three/drei'
import { Suspense } from 'react'
import { vehicles } from '../../content.ts'
import { carHeight, type CarId, carShapes } from './shapes.ts'

const GLASS = '#1f2937'
const TYRE = '#111111'

/**
 * A low-poly car built from boxes and cylinders, standing on y = 0, facing +z.
 * It carries a floating label with its model name (and never a manufacturer logo).
 */
export function CarModel({ id, label = true }: { id: CarId; label?: boolean }) {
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
      {label && (
        <Suspense fallback={null}>
          <Billboard position={[0, carHeight(shape) + 0.45, 0]}>
            <Text
              font={interBold}
              fontSize={0.32}
              anchorX="center"
              anchorY="middle"
              color="#ffffff"
              outlineWidth={0.04}
              outlineColor="#0f172a"
            >
              {`${vehicle.model} ${vehicle.year ?? ''}`.trim()}
            </Text>
          </Billboard>
        </Suspense>
      )}
    </group>
  )
}
