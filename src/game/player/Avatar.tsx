import { useFrame } from '@react-three/fiber'
import { type RefObject, useEffect, useRef } from 'react'
import type { Group } from 'three'
import type { VehicleId } from '../../content.ts'
import { prefersReducedMotion } from '../support.ts'
import { CarModel } from '../vehicles/CarModel.tsx'
import { Person } from './Person.tsx'
import { swapScale } from './swap.ts'

/** How long the walker-to-car swap "pop" lasts (s). */
const SWAP_TIME = 0.45

/**
 * What the player looks like: the walking man (animated by `speed`, m/s), or the current car. Positioned around the
 * physics capsule's centre, so `feetY` is where the ground is. A change of vehicle plays a short pop-and-spin (not with
 * reduced motion).
 */
export function Avatar({ vehicle, feetY, speed }: { vehicle: VehicleId; feetY: number; speed: RefObject<number> }) {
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
        <group position={[0, feetY, 0]}>
          <Person speed={speed} />
        </group>
      ) : (
        <group position={[0, feetY, 0]}>
          <CarModel id={vehicle} />
        </group>
      )}
    </group>
  )
}
