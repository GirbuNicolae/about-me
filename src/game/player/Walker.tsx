import { useKeyboardControls } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { CapsuleCollider, type RapierRigidBody, RigidBody, useRapier } from '@react-three/rapier'
import { useEffect, useRef } from 'react'
import { useStore } from 'zustand'
import type { Group } from 'three'
import { type ControlName, inputDirection } from '../controls.ts'
import { driveVelocity, TURN_RATE, turnToward } from '../driving.ts'
import { arrivalPoint, checkpointAt, countryAt, type Level, type Vec3, vehicleAt } from '../levels/layout.ts'
import { JUMP_SPEED, WALK_SPEED } from '../physics.ts'
import { gameStore } from '../store.ts'
import { Avatar } from './Avatar.tsx'

const HALF_HEIGHT = 0.45
const RADIUS = 0.4
/** Distance from the body centre to just below the feet. */
const GROUND_PROBE = HALF_HEIGHT + RADIUS + 0.12
const JUMP_BUFFER = 0.15

/** The player on foot: a physics capsule driven by the keyboard, shown as a low-poly man (or the current car). */
export function Walker({ level, onMove }: { level: Level; onMove?: (position: Vec3) => void }) {
  const body = useRef<RapierRigidBody>(null)
  const figure = useRef<Group>(null)
  /** Horizontal speed actually moved (m/s), for the walk animation. */
  const speed = useRef(0)
  /** Time (s) of the last jump key press not yet used. Latched on the key event, so a tap shorter
   * than one frame still counts, and briefly buffered so pressing just before landing works. */
  const jumpRequestedAt = useRef<number | null>(null)
  const clock = useRef(0)
  /** The last fast-travel request handled. */
  const travelSeq = useRef(0)
  const [subscribe, getKeys] = useKeyboardControls<ControlName>()
  const vehicle = useStore(gameStore, (s) => s.vehicle)
  const { world, rapier } = useRapier()
  /** One ground ray, reused every frame (no per-frame allocation). */
  const groundRay = useRef<InstanceType<typeof rapier.Ray> | null>(null)

  useEffect(
    () =>
      subscribe(
        (state) => state.jump,
        (pressed) => {
          if (pressed) jumpRequestedAt.current = clock.current
        },
      ),
    [subscribe],
  )

  useFrame((_, dt) => {
    clock.current += dt
    const rb = body.current
    if (!rb) return
    const keys = getKeys()
    const p = rb.translation()
    const v = rb.linvel()
    speed.current = Math.hypot(v.x, v.z)

    // Grounded: a short ray straight down from the body centre hits something other than the player.
    groundRay.current ??= new rapier.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 })
    const ray = groundRay.current
    ray.origin = { x: p.x, y: p.y, z: p.z }
    const hit = world.castRay(ray, GROUND_PROBE, true, undefined, undefined, undefined, rb)
    const grounded = hit !== null

    const state = gameStore.getState()
    // While going into, being in or leaving a building the player stands still (and a jump pressed meanwhile is
    // dropped). On foot, the figure walking to the door stands in for this one.
    const paused = state.inside !== null
    const dir = paused ? { x: 0, z: 0 } : inputDirection(keys, state.stick)
    const driving = state.vehicle !== 'walk'
    let vy = v.y
    // Jump once per press, only from the ground and on foot; a press up to JUMP_BUFFER before landing counts.
    // Use the press first, then expire it: on a slow device one frame can last longer than the buffer.
    const requested = jumpRequestedAt.current
    if (requested !== null && !paused && !driving && grounded) {
      vy = JUMP_SPEED
      jumpRequestedAt.current = null
    } else if (requested !== null && (paused || driving || clock.current - requested > JUMP_BUFFER)) {
      jumpRequestedAt.current = null
    }
    // On foot you move at once; a car speeds up, brakes and turns smoothly.
    const ground = paused
      ? { x: 0, z: 0 }
      : driving
        ? driveVelocity({ x: v.x, z: v.z }, dir, dt)
        : { x: dir.x * WALK_SPEED, z: dir.z * WALK_SPEED }
    rb.setLinvel({ x: ground.x, y: vy, z: ground.z }, true)

    // Face the direction of travel.
    const f = figure.current
    if (f) f.visible = !(state.inside && !driving)
    if (f && driving && Math.hypot(ground.x, ground.z) > 0.5) {
      f.rotation.y = turnToward(f.rotation.y, Math.atan2(ground.x, ground.z), TURN_RATE, dt)
    } else if (f && !driving && (dir.x !== 0 || dir.z !== 0)) {
      f.rotation.y = Math.atan2(dir.x, dir.z)
    }

    let position: Vec3 = [p.x, p.y, p.z]
    const travel = state.travel
    const arrival = travel && travel.seq !== travelSeq.current ? arrivalPoint(level, travel.segmentId) : undefined
    if (travel) travelSeq.current = travel.seq
    if (arrival) {
      position = arrival
      rb.setTranslation({ x: position[0], y: position[1], z: position[2] }, true)
      rb.setLinvel({ x: 0, y: 0, z: 0 }, true)
    }

    const nearby = checkpointAt(level, position)
    const vehicle = vehicleAt(level, position[0])
    const country = countryAt(level, position[0])
    gameStore.setState({
      player: position,
      grounded,
      ...(nearby !== state.nearby && { nearby }),
      ...(vehicle !== state.vehicle && { vehicle }),
      ...(country !== state.country && { country }),
    })
    onMove?.(position)
  })

  return (
    <RigidBody
      ref={body}
      colliders={false}
      enabledRotations={[false, false, false]}
      position={level.spawn}
      friction={0}
      linearDamping={0.5}
      canSleep={false}
    >
      <CapsuleCollider args={[HALF_HEIGHT, RADIUS]} />
      <group ref={figure}>
        <Avatar vehicle={vehicle} feetY={-(HALF_HEIGHT + RADIUS)} speed={speed} />
      </group>
    </RigidBody>
  )
}
