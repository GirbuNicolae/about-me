import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import { Vector3 } from 'three'
import { cameraGoal, damp } from './camera.ts'
import { interiorView } from './levels/interior.ts'
import type { Level } from './levels/layout.ts'
import { gameStore } from './store.ts'

/** Further than this from its goal (fast travel), the camera cuts instead of flying across the level. */
const SNAP_DISTANCE = 12

/**
 * Follows the player from a fixed 3/4 angle: smoothly, or rigidly when `calm` (prefers-reduced-motion), so the
 * view never glides or sways. On the way into a building it follows the figure walking to the door; inside, it
 * looks into the room.
 */
export function FollowCamera({ level, rate = 4, calm = false }: { level: Level; rate?: number; calm?: boolean }) {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const look = useRef(new Vector3())
  const ready = useRef(false)
  const clock = useRef(0)

  useFrame((_, dt) => {
    clock.current += dt
    const { player, walkIn, inside } = gameStore.getState()
    const inRoom = inside !== null && inside.phase !== 'entering'
    const aspect = size.width / Math.max(size.height, 1)
    const goal = inRoom ? interiorView(level, clock.current, calm, aspect) : cameraGoal(walkIn ?? player, aspect)
    const step = Math.min(dt, 0.1)
    const far = Math.hypot(camera.position.x - goal.position[0], camera.position.z - goal.position[2]) > SNAP_DISTANCE
    // In the room the view itself drifts (or stays still when calm), so it is used as is.
    if (!ready.current || far || calm || inRoom) {
      // Snap on the first frame (instead of flying in from the origin), after fast travel, and always when calm.
      camera.position.set(...goal.position)
      look.current.set(...goal.lookAt)
      ready.current = true
    } else {
      camera.position.set(
        damp(camera.position.x, goal.position[0], rate, step),
        damp(camera.position.y, goal.position[1], rate, step),
        damp(camera.position.z, goal.position[2], rate, step),
      )
      look.current.set(
        damp(look.current.x, goal.lookAt[0], rate, step),
        damp(look.current.y, goal.lookAt[1], rate, step),
        damp(look.current.z, goal.lookAt[2], rate, step),
      )
    }
    camera.lookAt(look.current)
  })

  return null
}
