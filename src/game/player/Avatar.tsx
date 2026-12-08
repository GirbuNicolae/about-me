import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import type { Group } from 'three'
import { vehicles, type VehicleId } from '../../content.ts'
import { prefersReducedMotion } from '../support.ts'
import { CarModel } from '../vehicles/CarModel.tsx'
import { swapScale } from './swap.ts'

/** How long the walker-to-car swap "pop" lasts (s). */
const SWAP_TIME = 0.45

/**
 * What the player looks like: the walking figure, or the current car. Positioned around the physics capsule's
 * centre, so `feetY` is where the ground is. A change of vehicle plays a short pop-and-spin (not with reduced motion).
 */
export function Avatar({ vehicle, feetY, radius }: { vehicle: VehicleId; feetY: number; radius: number }) {
  const group = useRef<Group>(null)
  const swapStartedAt = useRef<number | null>(null)
  const clock = useRef(0)
  const first = useRef(true)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (!prefersReducedMotion()) swapStartedAt.current = clock.current
  }, [vehicle])

  useFrame((_, dt) => {
    clock.current += dt
    const g = group.current
    if (!g) return
    const started = swapStartedAt.current
    if (started === null) return
    const t = (clock.current - started) / SWAP_TIME
    const s = Math.max(0.05, swapScale(Math.min(t, 1)))
    g.scale.setScalar(s)
    g.rotation.y = (1 - Math.min(t, 1)) * Math.PI * 2
    if (t >= 1) {
      g.scale.setScalar(1)
      g.rotation.y = 0
      swapStartedAt.current = null
    }
  })

  return (
    <group ref={group}>
      {vehicle === 'walk' ? (
        <>
          {/* Body */}
          <mesh castShadow position={[0, -0.05, 0]}>
            <capsuleGeometry args={[radius * 0.85, 0.72, 4, 8]} />
            <meshStandardMaterial color={vehicles.walk.colourHex} flatShading />
          </mesh>
          {/* Head */}
          <mesh castShadow position={[0, 0.75, 0]}>
            <icosahedronGeometry args={[0.3, 1]} />
            <meshStandardMaterial color="#f2c9a0" flatShading />
          </mesh>
          {/* Nose: shows which way the figure faces */}
          <mesh position={[0, 0.75, 0.3]}>
            <boxGeometry args={[0.08, 0.08, 0.12]} />
            <meshStandardMaterial color="#c98b62" />
          </mesh>
        </>
      ) : (
        <group position={[0, feetY, 0]}>
          <CarModel id={vehicle} />
        </group>
      )}
    </group>
  )
}
