import { useKeyboardControls } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { useStore } from 'zustand'
import type { Group } from 'three'
import { type ControlName, inputDirection } from '../controls.ts'
import { type Heading, laneDrive, TURN_RATE, turnToward } from '../driving.ts'
import {
  arrivalPoint,
  carAt,
  checkpointAt,
  doorPathAt,
  countryAt,
  type Level,
  NEAR_BACK,
  PARKED_Z,
  parkedCars,
  parkingFor,
  PAVEMENT_TOP,
  ROAD,
  SIDEWALK_OUTER,
  SPACE_LENGTH,
  stepAt,
  type Vec3,
  WALK_Z,
} from '../levels/layout.ts'
import { WALK_SPEED } from '../physics.ts'
import { enterBuilding, gameStore, getInCar } from '../store.ts'
import { outfitFor } from './outfit.ts'
import { Avatar } from './Avatar.tsx'

/** The player's position is the body's centre, this far above the feet (the camera frames it). */
const BODY_HEIGHT = 0.85
/** A frame longer than this (s) counts as this long: a hitch never throws the player far. */
const MAX_DT = 0.1
/** On foot you keep this far inside the open road's ends and the back of both pavements. */
const EDGE = 0.4

/** Ground height at z: the pavements stand a little above the road. */
const groundAt = (z: number) => (Math.abs(z) > ROAD.width / 2 ? PAVEMENT_TOP : 0)
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi)

/**
 * The player, moved straight from the keys (no physics). On foot you walk anywhere between the backs of the two
 * pavements, and stepping onto the path up to a building's door takes you in. Beside a parked car, E/Enter (in Home) gets you
 * in, and it drives along the road in its lane; E/Enter again gets you out wherever you are, and the car stays there.
 */
export function Walker({ level, onMove }: { level: Level; onMove?: (position: Vec3) => void }) {
  const start = useMemo<Vec3>(() => [level.spawn[0], groundAt(level.spawn[2]) + BODY_HEIGHT, level.spawn[2]], [level])
  const figure = useRef<Group>(null)
  /** Where the body's centre is. */
  const pos = useRef<Vec3>(start)
  /** Ground velocity (x, z), for the car's speeding up and braking. */
  const vel = useRef({ x: 0, z: 0 })
  /** Horizontal speed actually moved (m/s), for the walk animation. */
  const speed = useRef(0)
  /** The last fast-travel request handled. */
  const travelSeq = useRef(0)
  /** Which way the car faces along the road (cars keep to the right-hand lane). */
  const heading = useRef<Heading>(1)
  /** The vehicle last frame: getting out (the store says 'walk' again) steps you onto the pavement. */
  const lastVehicle = useRef(gameStore.getState().vehicle)
  /** The building path you were on last frame: only stepping onto one takes you in. */
  const lastPath = useRef<string | null>(null)
  /** Whether you were in a building last frame. */
  const wasInside = useRef(false)
  const [, getKeys] = useKeyboardControls<ControlName>()
  const vehicle = useStore(gameStore, (s) => s.vehicle)
  const step = useStore(gameStore, (s) => s.step)

  useFrame((_, frameDt) => {
    const dt = Math.min(frameDt, MAX_DT)
    const state = gameStore.getState()
    const f = figure.current
    let [x, , z] = pos.current
    let nextVehicle = state.vehicle

    let parked = state.parked
    // Just got out: the car parks in the nearest free space, and you stand on the line behind it.
    if (lastVehicle.current !== 'walk' && state.vehicle === 'walk') {
      const space = parkingFor(level, parked, lastVehicle.current, x)
      parked = { ...parked, [lastVehicle.current]: space }
      x = Math.max(space - SPACE_LENGTH / 2, level.road.fromX + EDGE)
      z = (ROAD.width / 2 + SIDEWALK_OUTER) / 2
      vel.current = { x: 0, z: 0 }
      if (f) f.rotation.y = 0
    }
    // Just got in (E/Enter beside a parked car): at its wheel, where it stands, to drive off along the road.
    if (lastVehicle.current === 'walk' && state.vehicle !== 'walk') {
      x = parkedCars(level, state.parked).find((c) => c.car === state.vehicle)?.x ?? x
      z = PARKED_Z
      heading.current = 1
      vel.current = { x: 0, z: 0 }
      if (f) f.rotation.y = Math.PI / 2
    }
    // Back out of a building: on the pavement in front of its path (step back onto the path to go in again).
    if (wasInside.current && !state.inside && z < WALK_Z) z = WALK_Z
    wasInside.current = state.inside !== null

    // While going into, being in or leaving a building the player stands still.
    const paused = state.inside !== null
    const driving = state.vehicle !== 'walk'
    const dir = paused ? { x: 0, z: 0 } : inputDirection(getKeys(), state.stick)
    if (paused) vel.current = { x: 0, z: 0 }
    else if (driving) {
      // A car only goes along the road, speeding up and braking smoothly, in its lane.
      const lane = laneDrive(vel.current, dir.x, z, heading.current, dt)
      heading.current = lane.heading
      vel.current = lane.velocity
    } else vel.current = { x: dir.x * WALK_SPEED, z: dir.z * WALK_SPEED }

    const wantX = x + vel.current.x * dt
    const wantZ = z + vel.current.z * dt
    const nx = clamp(wantX, level.road.fromX + EDGE, level.road.toX - EDGE)
    const nz = driving ? clamp(wantZ, -SIDEWALK_OUTER, NEAR_BACK) : clamp(wantZ, -SIDEWALK_OUTER + EDGE, NEAR_BACK - EDGE)
    // Stopped by the road's end: no speed kept against it.
    if (nx !== wantX) vel.current = { ...vel.current, x: 0 }
    speed.current = dt > 0 ? Math.hypot(nx - x, nz - z) / dt : 0
    x = nx
    z = nz

    // Fast travel: on foot, on the pavement at the stop.
    const travel = state.travel
    const arrival = travel && travel.seq !== travelSeq.current ? arrivalPoint(level, travel.segmentId) : undefined
    if (travel) travelSeq.current = travel.seq
    if (arrival) {
      // Travelling from the wheel: the car parks in the nearest free space, and you arrive on foot.
      if (state.vehicle !== 'walk') {
        parked = { ...parked, [state.vehicle]: parkingFor(level, parked, state.vehicle, x) }
        nextVehicle = 'walk'
        if (f) f.rotation.y = 0
      }
      x = arrival[0]
      z = arrival[2]
      vel.current = { x: 0, z: 0 }
      speed.current = 0
    }

    // On foot: stepping onto a building's path takes you in (not when you arrive on it); beside a parked car, E/Enter gets in.
    let nearCar = state.nearCar
    if (!paused) {
      const onFoot = nextVehicle === 'walk'
      const path = onFoot && !arrival ? doorPathAt(level, [x, 0, z]) : null
      if (path && path !== lastPath.current) enterBuilding(path)
      lastPath.current = path
      nearCar = onFoot ? (carAt(level, parked, [x, 0, z])?.car ?? null) : null
    }

    const position: Vec3 = [x, groundAt(z) + BODY_HEIGHT, z]
    pos.current = position
    lastVehicle.current = nextVehicle

    if (f) {
      f.position.set(position[0], position[1], position[2])
      f.visible = !(state.inside && nextVehicle === 'walk')
      // Face the direction of travel; a car faces along the road, the way it is heading (turning round as it reverses).
      if (nextVehicle !== 'walk') f.rotation.y = turnToward(f.rotation.y, (heading.current * Math.PI) / 2, TURN_RATE, dt)
      else if (dir.x !== 0 || dir.z !== 0) f.rotation.y = Math.atan2(dir.x, dir.z)
    }

    const nearby = checkpointAt(level, position)
    const country = countryAt(level, x)
    const stepId = stepAt(level, x)
    gameStore.setState({
      player: position,
      // Always on the ground (there is no falling), from the first frame with the player in place.
      grounded: true,
      ...(nearby !== state.nearby && { nearby }),
      ...(nextVehicle !== state.vehicle && { vehicle: nextVehicle }),
      ...(parked !== state.parked && { parked }),
      ...(nearCar !== state.nearCar && { nearCar }),
      ...(country !== state.country && { country }),
      ...(stepId !== state.step && { step: stepId }),
    })
    // Touch screens have no E key: walking into a car with the joystick gets you in (seated at its wheel next frame).
    if (nearCar && nextVehicle === 'walk' && (state.stick.x !== 0 || state.stick.z !== 0)) getInCar()
    onMove?.(position)
  })

  return (
    <group ref={figure} position={start}>
      <Avatar vehicle={vehicle} outfit={outfitFor(step)} feetY={-BODY_HEIGHT} speed={speed} />
    </group>
  )
}
