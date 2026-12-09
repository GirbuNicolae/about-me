import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { DirectionalLight } from 'three'
import { gameStore } from './store.ts'

/** Sun direction (from the target), and the size of the area around the player that gets shadows. */
const OFFSET = [20, 30, 15] as const
const SHADOW_HALF = 40

/** The sun: a shadow-casting light that travels with the player, so shadows work along the whole journey. */
export function Sun({ shadows = true }: { shadows?: boolean }) {
  const light = useRef<DirectionalLight>(null)

  useFrame(() => {
    const l = light.current
    if (!l) return
    // In a room, it shines on the room (rooms are far from the road).
    const { player, roomPos } = gameStore.getState()
    const [x] = roomPos ?? player
    l.position.set(x + OFFSET[0], OFFSET[1], OFFSET[2])
    l.target.position.set(x, 0, 0)
    l.target.updateMatrixWorld()
  })

  return (
    <directionalLight
      ref={light}
      castShadow={shadows}
      position={OFFSET}
      intensity={1.6}
      shadow-mapSize={[1024, 1024]}
      shadow-camera-left={-SHADOW_HALF}
      shadow-camera-right={SHADOW_HALF}
      shadow-camera-top={SHADOW_HALF / 2}
      shadow-camera-bottom={-SHADOW_HALF / 2}
    />
  )
}
