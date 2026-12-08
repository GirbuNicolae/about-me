import type { Vec3 } from './levels/layout.ts'

/** Camera sits behind, above and to the side of the player (3/4 view), looking a bit ahead along the road. */
export const CAMERA_OFFSET: Vec3 = [-5, 6, 12]
export const LOOK_AHEAD: Vec3 = [3, 0.5, 0]

export function cameraGoal(player: Vec3): { position: Vec3; lookAt: Vec3 } {
  return {
    position: [player[0] + CAMERA_OFFSET[0], player[1] + CAMERA_OFFSET[1], player[2] + CAMERA_OFFSET[2]],
    lookAt: [player[0] + LOOK_AHEAD[0], player[1] + LOOK_AHEAD[1], player[2] + LOOK_AHEAD[2]],
  }
}

/** Frame-rate independent smoothing: moves `from` toward `to`; higher `rate` follows more tightly. */
export function damp(from: number, to: number, rate: number, dt: number): number {
  return to + (from - to) * Math.exp(-rate * dt)
}
