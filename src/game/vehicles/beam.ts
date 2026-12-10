// A soft beam of light on the road, as a texture: brightest at the lamp, fading out with distance and towards its
// sides, widening as it goes. No hard edges, so it reads as light rather than a shape.

/** Texture size: across the beam (u) and along it (v). */
export const BEAM_U = 32
export const BEAM_V = 64

/** How bright (0–1) the beam is at (u, v), both 0–1: v = 1 at the lamp, v = 0 at the far end; u = 0.5 down its middle. */
export function beamAlpha(u: number, v: number): number {
  const d = 1 - v
  const halfWidth = 0.18 + 0.3 * d
  const across = Math.abs(u - 0.5) / halfWidth
  const edge = Math.max(0, 1 - across * across)
  return Math.pow(Math.max(0, 1 - d), 1.6) * edge
}

/** The beam as white RGBA pixels with that brightness as alpha (for a DataTexture; tinted by the material). */
export function beamPixels(): Uint8Array {
  const data = new Uint8Array(BEAM_U * BEAM_V * 4)
  for (let j = 0; j < BEAM_V; j++) {
    for (let i = 0; i < BEAM_U; i++) {
      const k = (j * BEAM_U + i) * 4
      data[k] = data[k + 1] = data[k + 2] = 255
      data[k + 3] = Math.round(255 * beamAlpha((i + 0.5) / BEAM_U, (j + 0.5) / BEAM_V))
    }
  }
  return data
}
