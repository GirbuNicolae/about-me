import { useKeyboardControls } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { type Group, MeshStandardMaterial } from 'three'
import { checkpoints, segmentTech } from '../../content.ts'
import { type ControlName, inputDirection } from '../controls.ts'
import { outfitFor } from '../player/outfit.ts'
import { Person } from '../player/Person.tsx'
import { gameStore, leaveBuilding } from '../store.ts'
import { partsGeometry } from './buildings.ts'
import { interiorOrigin } from './interior.ts'
import type { BusStop, Level, Vec3 } from './layout.ts'
import { defaultTheme, itemNear, outOfDoor, roomFor, roomStep } from './rooms.ts'

/** One material for every room: the colours are in the geometry. */
const material = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 })

/**
 * The room you are in after walking into a building: its own furniture (rooms.ts), seen from above like the road, and
 * an item for each technology used there. You walk around it; at an item its name and a line about it show (in the
 * HTML: the pill and the card in the corner, and the full list in the inside card). Walk out of the door, or press
 * Esc, to leave. Shown only while inside.
 */
export function Interior({ level, stop }: { level: Level; stop: BusStop }) {
  const segment = useMemo(() => checkpoints.find((c) => c.id === stop.segmentId), [stop.segmentId])
  const room = useMemo(
    () => roomFor(stop.building.room ?? defaultTheme(stop.building.kind), segment ? segmentTech(segment) : []),
    [stop.building, segment],
  )
  const geometry = useMemo(() => partsGeometry(`room:${stop.segmentId}`, () => room.parts), [stop.segmentId, room])
  const origin = useMemo(() => interiorOrigin(level), [level])
  const figure = useRef<Group>(null)
  const speed = useRef(0)
  const pos = useRef<[number, number]>(room.entry)
  const [, getKeys] = useKeyboardControls<ControlName>()

  const toWorld = ([x, z]: [number, number], y = 0): Vec3 => [origin[0] + x, origin[1] + y, origin[2] + z]

  useEffect(() => {
    pos.current = room.entry
    gameStore.setState({ roomPos: toWorld(room.entry), nearItem: null })
    // oxlint-disable-next-line react-hooks/exhaustive-deps -- once per room
  }, [room])

  useFrame((_, frameDt) => {
    const dt = Math.min(frameDt, 0.1)
    const s = gameStore.getState()
    const f = figure.current
    if (s.inside?.phase !== 'inside') {
      speed.current = 0
      return
    }
    const dir = inputDirection(getKeys(), s.stick)
    const [x, z] = pos.current
    const next = roomStep(room, pos.current, dir, dt)
    speed.current = Math.hypot(next[0] - x, next[1] - z) / Math.max(dt, 1e-3)
    pos.current = next
    if (f) {
      f.position.set(...toWorld(next))
      if (dir.x !== 0 || dir.z !== 0) f.rotation.y = Math.atan2(dir.x, dir.z)
    }
    if (outOfDoor(next)) {
      leaveBuilding()
      return
    }
    const item = itemNear(room, next)
    const changed = (item?.name ?? null) !== (s.nearItem?.name ?? null)
    gameStore.setState({
      roomPos: toWorld(next),
      ...(changed && { nearItem: item && { name: item.name, note: item.note, top: toWorld([item.top[0], item.top[2]], item.top[1]) } }),
    })
  })

  return (
    <group>
      <group position={origin}>
        <mesh geometry={geometry} material={material} castShadow receiveShadow />
        <pointLight position={[0, 3, 0]} intensity={8} distance={14} color="#fff4e0" />
      </group>
      <group ref={figure} position={toWorld(room.entry)} rotation={[0, Math.PI, 0]}>
        <Person speed={speed} outfit={outfitFor(stop.segmentId)} />
      </group>
    </group>
  )
}
