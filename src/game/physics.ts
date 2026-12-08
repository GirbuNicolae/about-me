// Tuning shared by the player controller and the level generator (so every gap stays jumpable).
export const GRAVITY = 20 // m/s², snappier than real life
export const WALK_SPEED = 6 // m/s
export const JUMP_SPEED = 8 // m/s upward

/** Highest the player can jump: v² / 2g. */
export const JUMP_HEIGHT = (JUMP_SPEED * JUMP_SPEED) / (2 * GRAVITY)
/** Horizontal distance covered in a jump that lands at the same height: speed × airtime. */
export const JUMP_DISTANCE = WALK_SPEED * ((2 * JUMP_SPEED) / GRAVITY)

/** Below this height the player has fallen off and is respawned. */
export const FALL_LIMIT = -8
