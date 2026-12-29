import { useKeyboardControls } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { type RefObject, useEffect, useMemo, useRef } from 'react'
import { type Group, type Mesh, MeshBasicMaterial, MeshStandardMaterial, RingGeometry, SphereGeometry } from 'three'
import { useStore } from 'zustand'
import { checkpoints, segmentNotes, segmentTech } from '../../content.ts'
import { type ControlName, inputDirection } from '../controls.ts'
import { outfitFor } from '../player/outfit.ts'
import { Person } from '../player/Person.tsx'
import { gameStore, leaveBuilding } from '../store.ts'
import { useTheme } from '../../lib/theme.ts'
import { LIGHTING } from '../night.ts'
import { prefersReducedMotion } from '../support.ts'
import { partsGeometry } from './buildings.ts'
import { interiorOrigin } from './interior.ts'
import type { BusStop, Level, Vec3 } from './layout.ts'
import { defaultTheme, itemNear, outOfDoor, type RoomItem, type RoomPerson, roomFor, roomStep } from './rooms.ts'

/** One material for every room: the colours are in the geometry. */
const material = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 })
/** Screens, lamps and the projector: lit from inside (unaffected by the light), flickering a little. */
const glowMaterial = new MeshBasicMaterial({ vertexColors: true })

/**
 * The markers of the things to read: a bright green ring on the floor and a small glowing ball over the thing. Once
 * you have stood there the ball goes and the ring stays, fainter.
 */
const markerMaterials = {
  ball: new MeshBasicMaterial({ toneMapped: false }),
  ring: new MeshBasicMaterial({ transparent: true, opacity: 1, depthWrite: false, toneMapped: false }),
  seenRing: new MeshBasicMaterial({ transparent: true, opacity: 0.35, depthWrite: false, toneMapped: false }),
}
const markerGeometry = new SphereGeometry(0.08, 12, 8)
const ringGeometry = new RingGeometry(0.3, 0.38, 32).rotateX(-Math.PI / 2)

/** No thing read yet in this building (one array, so the store selector stays stable). */
const NONE: string[] = []

const clockFace = new MeshStandardMaterial({ color: '#fbfaf6', roughness: 0.6 })
const clockDark = new MeshStandardMaterial({ color: '#2e2c29', roughness: 0.6 })
const catFur = new MeshStandardMaterial({ color: '#d48a4a', roughness: 0.9, flatShading: true })

/**
 * The room you are in after walking into a building: its own furniture and people (rooms.ts), seen from above like the
 * road, and a glowing green marker by each thing to read: a highlight of the job (or a sentence about me at home) and each
 * technology used there. At one, its text shows (in the HTML: the pill over it and the card in the corner); its ball
 * then goes, leaving the ring (fainter), and stays gone when you come back. Screens flicker, the clock ticks, people
 * shift on their feet and the cat breathes (all still with reduced motion). Walk out of the door, or press Esc, to leave. Shown only while inside.
 */
export function Interior({ level, stop }: { level: Level; stop: BusStop }) {
  const segment = useMemo(() => checkpoints.find((c) => c.id === stop.segmentId), [stop.segmentId])
  const room = useMemo(
    () => roomFor(stop.building.room ?? defaultTheme(stop.building.kind), segment ? segmentTech(segment) : [], segment ? segmentNotes(segment) : []),
    [stop.building, segment],
  )
  const geometry = useMemo(() => partsGeometry(`room:${stop.segmentId}`, () => room.parts), [stop.segmentId, room])
  const glows = useMemo(() => (room.glows.length ? partsGeometry(`room-glow:${stop.segmentId}`, () => room.glows) : null), [stop.segmentId, room])
  const origin = useMemo(() => interiorOrigin(level), [level])
  const calm = useMemo(() => prefersReducedMotion(), [])
  // Deep green by day (it stands out on the pale floors), bright green at night.
  const marker = LIGHTING[useTheme()].marker
  useEffect(() => {
    for (const m of Object.values(markerMaterials)) m.color.set(marker)
  }, [marker])
  const seen = useStore(gameStore, (s) => s.seen[stop.segmentId] ?? NONE)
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

  useFrame(({ clock }, frameDt) => {
    if (!calm) {
      // A faint, uneven flicker, the same for every screen in the room.
      const t = clock.elapsedTime
      glowMaterial.color.setScalar(0.93 + 0.05 * Math.sin(t * 7.3) * Math.sin(t * 2.1) + 0.02 * Math.sin(t * 31))
    }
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
    const changed = (item?.id ?? null) !== (s.nearItem?.id ?? null)
    gameStore.setState({
      roomPos: toWorld(next),
      ...(changed && {
        nearItem: item && { id: item.id, name: item.name, note: item.note, label: item.label, top: toWorld([item.top[0], item.top[2]], item.top[1] + 0.35) },
        ...(item && !(s.seen[stop.segmentId] ?? []).includes(item.id) && { seen: { ...s.seen, [stop.segmentId]: [...(s.seen[stop.segmentId] ?? []), item.id] } }),
      }),
    })
  })

  return (
    <group>
      <group position={origin}>
        <mesh geometry={geometry} material={material} castShadow receiveShadow />
        {glows && <mesh geometry={glows} material={glowMaterial} />}
        <pointLight position={[0, 3.2, 0]} intensity={10} distance={16} color="#fff4e0" />
        {room.items.map((item) => (
          <Marker key={item.id} item={item} seen={seen.includes(item.id)} calm={calm} />
        ))}
        {room.people.map((p, i) => (
          <Npc key={i} person={p} calm={calm} phase={i * 1.7} />
        ))}
        <Clock at={room.clock} calm={calm} />
        {room.cat && <Cat at={room.cat} calm={calm} />}
      </group>
      <group ref={figure} position={toWorld(room.entry)} rotation={[0, Math.PI, 0]}>
        <Person speed={speed} outfit={outfitFor(stop.segmentId)} />
      </group>
    </group>
  )
}

/** A glowing ring on the floor where you stand to read, and a small ball bobbing over the thing itself until you have. */
function Marker({ item, seen, calm }: { item: RoomItem; seen: boolean; calm: boolean }) {
  const gem = useRef<Mesh>(null)
  const phase = useMemo(() => item.spot[0] * 1.3 + item.spot[1], [item.spot])
  useFrame(({ clock }) => {
    if (calm || !gem.current) return
    const t = clock.elapsedTime + phase
    gem.current.position.y = item.top[1] + Math.sin(t * 2.2) * 0.08
  })
  return (
    <>
      <mesh geometry={ringGeometry} material={seen ? markerMaterials.seenRing : markerMaterials.ring} position={[item.spot[0], 0.03, item.spot[1]]} />
      {!seen && <mesh ref={gem} geometry={markerGeometry} material={markerMaterials.ball} position={item.top} />}
    </>
  )
}

/** Someone working in the room: stands, shifts their weight and looks about a little. */
function Npc({ person, calm, phase }: { person: RoomPerson; calm: boolean; phase: number }) {
  const ref = useRef<Group>(null)
  const still = useRef(0) as RefObject<number>
  useFrame(({ clock }) => {
    if (calm || !ref.current) return
    const t = clock.elapsedTime + phase
    ref.current.rotation.y = person.turn + Math.sin(t * 0.6) * 0.25
    ref.current.rotation.z = Math.sin(t * 0.9) * 0.025
  })
  return (
    <group ref={ref} position={[person.x, 0, person.z]} rotation={[0, person.turn, 0]} scale={person.scale}>
      <Person speed={still} outfit={person.outfit} skin={person.skin} hair={person.hair} />
    </group>
  )
}

/** A round clock on the back wall, its hand ticking round (once a minute). */
function Clock({ at, calm }: { at: Vec3; calm: boolean }) {
  const hand = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (calm || !hand.current) return
    hand.current.rotation.z = -Math.floor(clock.elapsedTime) * ((Math.PI * 2) / 60)
  })
  return (
    <group position={at}>
      <mesh material={clockDark} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 0.04, 24]} />
      </mesh>
      <mesh material={clockFace} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.015]}>
        <cylinderGeometry args={[0.26, 0.26, 0.03, 24]} />
      </mesh>
      <group ref={hand} position={[0, 0, 0.04]}>
        <mesh material={clockDark} position={[0, 0.1, 0]}>
          <boxGeometry args={[0.025, 0.2, 0.01]} />
        </mesh>
      </group>
      <mesh material={clockDark} position={[0.06, 0, 0.04]} rotation={[0, 0, -Math.PI / 2]}>
        <boxGeometry args={[0.03, 0.13, 0.01]} />
      </mesh>
    </group>
  )
}

/** A ginger cat curled up asleep on the rug, breathing slowly, the tip of its tail twitching now and then. */
function Cat({ at, calm }: { at: [number, number]; calm: boolean }) {
  const body = useRef<Group>(null)
  const tail = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (calm) return
    const t = clock.elapsedTime
    if (body.current) body.current.scale.y = 1 + Math.sin(t * 1.6) * 0.06
    if (tail.current) tail.current.rotation.y = Math.sin(t * 3) * Math.max(0, Math.sin(t * 0.4)) * 0.5
  })
  return (
    <group position={[at[0], 0, at[1]]} rotation={[0, -0.6, 0]}>
      <group ref={body}>
        <mesh material={catFur} position={[0, 0.13, 0]} scale={[0.42, 0.24, 0.3]} castShadow>
          <sphereGeometry args={[0.5, 10, 8]} />
        </mesh>
        <mesh material={catFur} position={[0.2, 0.14, 0.08]} scale={[0.18, 0.16, 0.18]}>
          <sphereGeometry args={[0.5, 8, 6]} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} material={catFur} position={[0.24, 0.23, 0.08 + side * 0.05]} rotation={[0, 0, -0.2]}>
            <coneGeometry args={[0.03, 0.07, 4]} />
          </mesh>
        ))}
      </group>
      <group ref={tail} position={[-0.18, 0.05, 0.1]}>
        <mesh material={catFur} position={[0.05, 0, 0.12]} rotation={[0, 0.9, Math.PI / 2]} scale={[1, 1, 1]}>
          <cylinderGeometry args={[0.03, 0.025, 0.32, 6]} />
        </mesh>
      </group>
    </group>
  )
}
