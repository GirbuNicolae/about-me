// Keyboard map for drei <KeyboardControls>, and the pure maths that turns pressed keys into movement.

export const Control = {
  forward: 'forward',
  back: 'back',
  left: 'left',
  right: 'right',
  jump: 'jump',
} as const
export type ControlName = (typeof Control)[keyof typeof Control]

export const keyMap: { name: ControlName; keys: string[] }[] = [
  { name: Control.forward, keys: ['ArrowUp', 'KeyW'] },
  { name: Control.back, keys: ['ArrowDown', 'KeyS'] },
  { name: Control.left, keys: ['ArrowLeft', 'KeyA'] },
  { name: Control.right, keys: ['ArrowRight', 'KeyD'] },
  { name: Control.jump, keys: ['Space'] },
]

/** Keys the game uses; the page must not scroll when they are pressed in the game area. */
export const gameKeys = new Set(keyMap.flatMap((k) => k.keys))

export type Pressed = Partial<Record<ControlName, boolean>>

/**
 * Direction on the ground plane. The road runs along +x and the camera looks into -z,
 * so right = +x, forward (up) = -z. Diagonals are normalised so they aren't faster.
 */
export function moveVector(keys: Pressed): { x: number; z: number } {
  const x = (keys.right ? 1 : 0) - (keys.left ? 1 : 0)
  const z = (keys.back ? 1 : 0) - (keys.forward ? 1 : 0)
  const length = Math.hypot(x, z)
  return length === 0 ? { x: 0, z: 0 } : { x: x / length, z: z / length }
}

/** Below this share of the joystick's reach, a push counts as nothing (a resting thumb shouldn't creep). */
export const STICK_DEAD_ZONE = 0.15

/**
 * Joystick drag (screen pixels from the centre) → direction on the ground, magnitude 0–1.
 * Screen right = +x (along the road), screen up = -z (away from the camera), as with the arrow keys.
 */
export function stickVector(dx: number, dy: number, radius: number): { x: number; z: number } {
  const length = Math.hypot(dx, dy)
  const amount = Math.min(length / radius, 1)
  if (amount < STICK_DEAD_ZONE || length === 0) return { x: 0, z: 0 }
  // Rescale past the dead zone, so movement starts from zero instead of jumping to 15 %.
  const scaled = (amount - STICK_DEAD_ZONE) / (1 - STICK_DEAD_ZONE)
  return { x: (dx / length) * scaled, z: (dy / length) * scaled }
}

/** The direction to move: the joystick while it is pushed, the keys otherwise. */
export function inputDirection(keys: Pressed, stick: { x: number; z: number }): { x: number; z: number } {
  return stick.x !== 0 || stick.z !== 0 ? stick : moveVector(keys)
}
