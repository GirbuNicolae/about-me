import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import { useStore } from 'zustand'
import type { Group, Mesh, MeshBasicMaterial } from 'three'
import { BODY_HEIGHT, doorPoint, FADE_TIME, WALK_IN_SPEED, walkInAt, walkInTime } from './levels/interior.ts'
import { Interior } from './levels/Interior.tsx'
import type { Level, Vec3 } from './levels/layout.ts'
import { outfitFor } from './player/outfit.ts'
import { Person } from './player/Person.tsx'
import { arriveInside, gameStore, leftBuilding } from './store.ts'

type Step =
  | { kind: 'idle' }
  | { kind: 'walk'; t: number; from: Vec3; to: Vec3 }
  /** Fading to black, then on into the room or back out to the road. */
  | { kind: 'fadeOut'; t: number; then: 'room' | 'road' }
  | { kind: 'fadeIn'; t: number }

/**
 * Going into a stop's building: the figure walks from the road to the door, the screen fades to black and back,
 * and you are in the room (Interior). Leaving fades back out to the road. With `calm` (reduced motion) it cuts
 * straight from one to the other. The game store's `inside` says where we are; this moves it along.
 */
export function BuildingEntry({ level, calm }: { level: Level; calm: boolean }) {
  const inside = useStore(gameStore, (s) => s.inside)
  const camera = useThree((s) => s.camera)
  const walker = useRef<Group>(null)
  const fade = useRef<Mesh>(null)
  const step = useRef<Step>({ kind: 'idle' })
  const walkSpeed = useRef(WALK_IN_SPEED)

  useFrame((_, frameDt) => {
    const dt = Math.min(frameDt, 0.1)
    const s = gameStore.getState()
    const phase = s.inside?.phase
    let current = step.current
    let opacity = 0

    if (!s.inside) {
      // Out on the road. Finish fading in after leaving; anything else (fast travel cut it short) stops at once.
      if (current.kind !== 'fadeIn') current = { kind: 'idle' }
    } else if (calm) {
      // Reduced motion: no walk and no fades.
      if (phase === 'entering') arriveInside()
      else if (phase === 'leaving') leftBuilding()
      current = { kind: 'idle' }
    } else if (phase === 'entering' && current.kind === 'idle') {
      const stop = level.stops.find((st) => st.segmentId === s.inside?.segmentId)
      const [px, , pz] = s.player
      current = stop ? { kind: 'walk', t: 0, from: [px, BODY_HEIGHT, pz], to: doorPoint(stop) } : { kind: 'fadeOut', t: 0, then: 'room' }
    } else if (phase === 'leaving' && !(current.kind === 'fadeOut' && current.then === 'road')) {
      current = { kind: 'fadeOut', t: 0, then: 'road' }
    }

    if (current.kind === 'walk') {
      const t = current.t + dt
      const at = walkInAt(current.from, current.to, t)
      gameStore.setState({ walkIn: at.position })
      const w = walker.current
      if (w) {
        w.position.set(at.position[0], at.position[1] - BODY_HEIGHT, at.position[2])
        w.rotation.y = at.heading
      }
      current = t >= walkInTime(current.from, current.to) ? { kind: 'fadeOut', t: 0, then: 'room' } : { ...current, t }
    } else if (current.kind === 'fadeOut') {
      const t = current.t + dt
      opacity = Math.min(t / FADE_TIME, 1)
      if (t >= FADE_TIME) {
        if (current.then === 'room') arriveInside()
        else leftBuilding()
        current = { kind: 'fadeIn', t: 0 }
      } else {
        current = { ...current, t }
      }
    } else if (current.kind === 'fadeIn') {
      const t = current.t + dt
      opacity = 1 - Math.min(t / FADE_TIME, 1)
      current = t >= FADE_TIME ? { kind: 'idle' } : { ...current, t }
    }
    step.current = current

    // The walker shows while walking and while the screen fades at the door (into the room, or back to the road when
    // turned around halfway; from the room it is out of view anyway).
    if (walker.current) walker.current.visible = current.kind === 'walk' || current.kind === 'fadeOut'
    // The black screen sits just in front of the camera.
    const f = fade.current
    if (f) {
      f.visible = opacity > 0
      ;(f.material as MeshBasicMaterial).opacity = opacity
      f.position.copy(camera.position)
      f.quaternion.copy(camera.quaternion)
      f.translateZ(-0.2)
    }
  })

  const stop = inside && level.stops.find((st) => st.segmentId === inside.segmentId)
  return (
    <>
      <group ref={walker} visible={false}>
        <Person speed={walkSpeed} outfit={outfitFor(inside?.segmentId)} />
      </group>
      {/* The room is drawn only while inside (or on the way in or out). */}
      {stop && inside.phase !== 'entering' && <Interior level={level} stop={stop} />}
      <mesh ref={fade} visible={false} renderOrder={1000} frustumCulled={false}>
        <planeGeometry args={[4, 4]} />
        <meshBasicMaterial color="#000000" transparent opacity={0} depthTest={false} depthWrite={false} fog={false} />
      </mesh>
    </>
  )
}
