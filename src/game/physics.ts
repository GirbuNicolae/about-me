// Tuning for the player controller.
export const GRAVITY = 20 // m/s², snappier than real life
export const WALK_SPEED = 6 // m/s
export const JUMP_SPEED = 8 // m/s upward

/** Highest the player can jump: v² / 2g. */
export const JUMP_HEIGHT = (JUMP_SPEED * JUMP_SPEED) / (2 * GRAVITY)
