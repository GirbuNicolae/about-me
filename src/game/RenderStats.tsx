import { useFrame } from '@react-three/fiber'
import { renderInfo } from './store.ts'

/** Records the draw calls and triangles of each frame (for the scene-budget test), without re-rendering. */
export function RenderStats() {
  useFrame(({ gl }) => {
    renderInfo.calls = gl.info.render.calls
    renderInfo.triangles = gl.info.render.triangles
  })
  return null
}
