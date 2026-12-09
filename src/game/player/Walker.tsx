import { useKeyboardControls } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { CapsuleCollider, type RapierRigidBody, RigidBody, useRapier } from '@react-three/rapier'
import { useRef } from 'react'
import { useStore } from 'zustand'
import type { Group } from 'three'
import { type ControlName, inputDirection } from '../controls.ts'
import { type Heading, laneDrive, TURN_RATE, turnToward } from '../driving.ts'
import {
  arrivalPoint,
  checkpointAt,
  countryAt,
  doorAt,
  GET_IN_REACH,
  GET_OUT_REACH,
  GET_OUT_SPEED,
  type Level,
  PARKED_Z,
  parkingAt,
  parkings,
  ROAD,
  SIDEWALK_OUTER,
  stepAt,
  type Vec3,
  walkable,
  WALK_EDGE,
  WALK_Z,
} from '../levels/layout.ts'
import { WALK_SPEED } from '../physics.ts'
import { enterBuilding, gameStore } from '../store.ts'
import { outfitFor } from './outfit.ts'
import { Avatar } from './Avatar.tsx'

const HALF_HEIGHT = 0.45
const RADIUS = 0.4
/** Distance from the body centre to just below the feet. */
const GROUND_PROBE = HALF_HEIGHT + RADIUS + 0.12

/** The player on foot: a physics capsule driven by the keyboard, shown as a low-poly man (or the current car). */
export function Walker({ level, onMove }: { level: Level; onMove?: (position: Vec3) => void }) {
  const body = useRef<RapierRigidBody>(null)
  const figure = useRef<Group>(null)
  /** Horizontal speed actually moved (m/s), for the walk animation. */
  const speed = useRef(0)
  /** The last fast-travel request handled. */
  const travelSeq = useRef(0)
  /** Which way the car faces along the road (cars keep to the right-hand lane). */
  const heading = useRef<Heading>(1)
  const [, getKeys] = useKeyboardControls<ControlName>()
  const vehicle = useStore(gameStore, (s) => s.vehicle)
  const step = useStore(gameStore, (s) => s.step)
  const { world, rapier } = useRapier()
  /** One ground ray, reused every frame (no per-frame allocation). */
  const groundRay = useRef<InstanceType<typeof rapier.Ray> | null>(null)
  /** Whether the player was in a building last frame (to step back onto the road after leaving). */
  const wasInside = useRef(false)
  /** On foot: the last place (x, z) you were allowed to stand (pavements, crossings), to slide back to. */
  const lastOk = useRef<[number, number] | null>(null)
  /** Driving: whether you have left the car's bay since getting in (only then does stopping there get you out). */
  const leftBay = useRef(false)

  useFrame((_, dt) => {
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
    // While going into, being in or leaving a building the player stands still. On foot, the figure walking to the door stands in for this one.
    const paused = state.inside !== null
    const dir = paused ? { x: 0, z: 0 } : inputDirection(keys, state.stick)
    const driving = state.vehicle !== 'walk'
    // No jumping: gravity alone moves the player up or down.
    const vy = v.y
    // On foot you move at once, any way; a car only goes along the road, speeding up and braking smoothly, in its lane.
    let ground = { x: dir.x * WALK_SPEED, z: dir.z * WALK_SPEED }
    if (paused) ground = { x: 0, z: 0 }
    else if (driving) {
      const lane = laneDrive({ x: v.x, z: v.z }, dir.x, p.z, heading.current, dt)
      heading.current = lane.heading
      ground = lane.velocity
    }
    rb.setLinvel({ x: ground.x, y: vy, z: ground.z }, true)
    // On foot you keep to the pavements and cross the road only on a zebra crossing: the road is for cars. Stepping
    // off slides you back along the edge; arriving on the road (the start, fast travel) puts you on the far pavement.
    if (!driving && !paused) {
      const ok = lastOk.current
      if (walkable(level, p.x, p.z)) lastOk.current = [p.x, p.z]
      else {
        let [nx, nz] = [p.x, p.z]
        if (!ok || Math.hypot(p.x - ok[0], p.z - ok[1]) > 6) nz = WALK_Z
        // Stepped off a pavement onto the road: stop at the kerb's edge.
        else if (Math.abs(ok[1]) >= WALK_EDGE) nz = Math.sign(ok[1]) * WALK_EDGE
        // Walked sideways off a crossing: stay on it.
        else nx = ok[0]
        rb.setTranslation({ x: nx, y: Math.max(p.y, 1), z: nz }, true)
        lastOk.current = [nx, nz]
      }
    }

    // Face the direction of travel.
    const f = figure.current
    if (f) f.visible = !(state.inside && !driving)
    if (f && driving) {
      // Along the road, the way it is heading (turning round when it reverses).
      f.rotation.y = turnToward(f.rotation.y, (heading.current * Math.PI) / 2, TURN_RATE, dt)
    } else if (f && !driving && (dir.x !== 0 || dir.z !== 0)) {
      f.rotation.y = Math.atan2(dir.x, dir.z)
    }

    const now = rb.translation()
    let position: Vec3 = [now.x, now.y, now.z]
    const travel = state.travel
    const arrival = travel && travel.seq !== travelSeq.current ? arrivalPoint(level, travel.segmentId) : undefined
    if (travel) travelSeq.current = travel.seq
    if (arrival) {
      position = arrival
      rb.setTranslation({ x: position[0], y: position[1], z: position[2] }, true)
      rb.setLinvel({ x: 0, y: 0, z: 0 }, true)
    }

    // Back from a building you walked into: step back off its path, onto the pavement edge of the road.
    if (wasInside.current && !state.inside && position[2] < -SIDEWALK_OUTER) {
      position = [position[0], position[1], WALK_Z]
      rb.setTranslation({ x: position[0], y: position[1], z: position[2] }, true)
      rb.setLinvel({ x: 0, y: 0, z: 0 }, true)
      if (f) f.rotation.y = 0
    }
    wasInside.current = state.inside !== null
    // On foot, walking up a building's path to its door takes you in (as pressing E at the stop does).
    if (!driving && !state.inside) {
      const door = doorAt(level, position)
      if (door) enterBuilding(door)
    }
    // Walking into a parked car's bay gets you in: you drive off from there, along the road, either way.
    let nextVehicle = state.vehicle
    if (!driving && !state.inside) {
      const parking = parkingAt(level, position)
      if (parking) {
        nextVehicle = parking.car
        position = [parking.x, position[1] + 0.1, PARKED_Z]
        rb.setTranslation({ x: position[0], y: position[1], z: position[2] }, true)
        rb.setLinvel({ x: 0, y: 0, z: 0 }, true)
        heading.current = 1
        leftBay.current = false
        if (f) f.rotation.y = Math.PI / 2
      }
    } else if (driving && !state.inside) {
      // Driving back to the car's bay and stopping there gets you out: it stays parked, you stand on the pavement beside it.
      const home = parkings(level).find((pk) => pk.car === state.vehicle)
      const gap = home ? Math.abs(position[0] - home.x) : Infinity
      if (gap > GET_OUT_REACH + 1) leftBay.current = true
      if (home && leftBay.current && gap <= GET_OUT_REACH && Math.abs(v.x) < GET_OUT_SPEED) {
        nextVehicle = 'walk'
        position = [home.x - GET_IN_REACH - 1, position[1] + 0.2, (ROAD.width / 2 + SIDEWALK_OUTER) / 2]
        rb.setTranslation({ x: position[0], y: position[1], z: position[2] }, true)
        rb.setLinvel({ x: 0, y: 0, z: 0 }, true)
        lastOk.current = [position[0], position[2]]
      }
    }

    const nearby = checkpointAt(level, position)
    const country = countryAt(level, position[0])
    const step = stepAt(level, position[0])
    gameStore.setState({
      player: position,
      grounded,
      ...(nearby !== state.nearby && { nearby }),
      ...(nextVehicle !== state.vehicle && { vehicle: nextVehicle }),
      ...(country !== state.country && { country }),
      ...(step !== state.step && { step }),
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
        <Avatar vehicle={vehicle} outfit={outfitFor(step)} feetY={-(HALF_HEIGHT + RADIUS)} speed={speed} />
      </group>
    </RigidBody>
  )
}
