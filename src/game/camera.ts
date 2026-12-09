import type { Vec3 } from './levels/layout.ts'

/**
 * Camera sits behind, well above and to the side of the player, looking down at about 45° (more map than side view),
 * a bit ahead along the road.
 */
export const CAMERA_OFFSET: Vec3 = [-4, 10.5, 9.5]
export const LOOK_AHEAD: Vec3 = [3, 0.5, 0]

/**
 * Where the camera goes for a player position. On a narrow (portrait) screen it looks less far ahead, so the
 * player stays in view instead of drifting off the left edge. `aspect` is width / height.
 */
export function cameraGoal(player: Vec3, aspect = 16 / 9): { position: Vec3; lookAt: Vec3 } {
  const ahead = LOOK_AHEAD[0] * Math.min(Math.max((aspect - 0.5) / 0.75, 0), 1)
  return {
    position: [player[0] + CAMERA_OFFSET[0], player[1] + CAMERA_OFFSET[1], player[2] + CAMERA_OFFSET[2]],
    lookAt: [player[0] + ahead, player[1] + LOOK_AHEAD[1], player[2] + LOOK_AHEAD[2]],
  }
}

/** Frame-rate independent smoothing: moves `from` toward `to`; higher `rate` follows more tightly. */
export function damp(from: number, to: number, rate: number, dt: number): number {
  return to + (from - to) * Math.exp(-rate * dt)
}
