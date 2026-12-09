import { useFrame } from '@react-three/fiber'
import { renderInfo } from './store.ts'

/** Records the draw calls and triangles of each frame (for the scene-budget test), without re-rendering. */
export function RenderStats() {
  useFrame(({ gl }) => {
    const { calls, triangles } = gl.info.render
    // A text drawn before its glyphs are laid out counts as Infinity triangles (three multiplies by its instance count,
    // which is Infinity until then): not real geometry, so such a frame is not recorded.
    if (!Number.isFinite(triangles)) return
    renderInfo.calls = calls
    renderInfo.triangles = triangles
  })
  return null
}
