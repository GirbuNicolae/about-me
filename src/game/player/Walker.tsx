import { useKeyboardControls } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { CapsuleCollider, type RapierRigidBody, RigidBody, useRapier } from '@react-three/rapier'
import { useEffect, useRef } from 'react'
import type { Group } from 'three'
import { vehicles } from '../../content.ts'
import { type ControlName, moveVector } from '../controls.ts'
import { arrivalPoint, checkpointAt, type Level, respawnPoint, type Vec3 } from '../levels/layout.ts'
import { FALL_LIMIT, JUMP_SPEED, WALK_SPEED } from '../physics.ts'
import { gameStore } from '../store.ts'

const HALF_HEIGHT = 0.45
const RADIUS = 0.4
/** Distance from the body centre to just below the feet. */
const GROUND_PROBE = HALF_HEIGHT + RADIUS + 0.12
const JUMP_BUFFER = 0.15

/** The player on foot: a physics capsule driven by the keyboard, with a simple low-poly figure. */
export function Walker({ level, onMove }: { level: Level; onMove?: (position: Vec3) => void }) {
  const body = useRef<RapierRigidBody>(null)
  const figure = useRef<Group>(null)
  /** Time (s) of the last jump key press not yet used. Latched on the key event, so a tap shorter
   * than one frame still counts, and briefly buffered so pressing just before landing works. */
  const jumpRequestedAt = useRef<number | null>(null)
  const clock = useRef(0)
  /** The last fast-travel request handled. */
  const travelSeq = useRef(0)
  const [subscribe, getKeys] = useKeyboardControls<ControlName>()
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

    // Grounded: a short ray straight down from the body centre hits something other than the player.
    groundRay.current ??= new rapier.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 })
    const ray = groundRay.current
    ray.origin = { x: p.x, y: p.y, z: p.z }
    const hit = world.castRay(ray, GROUND_PROBE, true, undefined, undefined, undefined, rb)
    const grounded = hit !== null

    const state = gameStore.getState()
    // While a checkpoint panel is open the player stands still (and a jump pressed meanwhile is dropped).
    const paused = state.openSegment !== null
    const dir = paused ? { x: 0, z: 0 } : moveVector(keys)
    let vy = v.y
    // Jump once per press, only from the ground; a press up to JUMP_BUFFER before landing still counts.
    const requested = jumpRequestedAt.current
    if (paused || (requested !== null && clock.current - requested > JUMP_BUFFER)) jumpRequestedAt.current = null
    if (jumpRequestedAt.current !== null && grounded) {
      vy = JUMP_SPEED
      jumpRequestedAt.current = null
    }
    rb.setLinvel({ x: dir.x * WALK_SPEED, y: vy, z: dir.z * WALK_SPEED }, true)

    // Face the direction of travel.
    if (figure.current && (dir.x !== 0 || dir.z !== 0)) {
      figure.current.rotation.y = Math.atan2(dir.x, dir.z)
    }

    let position: Vec3 = [p.x, p.y, p.z]
    const travel = state.travel
    const arrival = travel && travel.seq !== travelSeq.current ? arrivalPoint(level, travel.segmentId) : undefined
    if (travel) travelSeq.current = travel.seq
    if (arrival) {
      position = arrival
      rb.setTranslation({ x: position[0], y: position[1], z: position[2] }, true)
      rb.setLinvel({ x: 0, y: 0, z: 0 }, true)
    } else if (p.y < FALL_LIMIT) {
      position = respawnPoint(level, p.x)
      rb.setTranslation({ x: position[0], y: position[1], z: position[2] }, true)
      rb.setLinvel({ x: 0, y: 0, z: 0 }, true)
      gameStore.setState((s) => ({ respawns: s.respawns + 1 }))
    }

    const nearby = checkpointAt(level, position)
    gameStore.setState({ player: position, grounded, ...(nearby !== state.nearby && { nearby }) })
    onMove?.(position)
  })

  const colour = vehicles.walk.colourHex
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
        {/* Body */}
        <mesh castShadow position={[0, -0.05, 0]}>
          <capsuleGeometry args={[RADIUS * 0.85, HALF_HEIGHT * 1.6, 4, 8]} />
          <meshStandardMaterial color={colour} flatShading />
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
      </group>
    </RigidBody>
  )
}
