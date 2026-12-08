/** Joint angles (radians) of the walking figure for one moment of the walk cycle. */
export interface Pose {
  hipL: number
  hipR: number
  kneeL: number
  kneeR: number
  shoulderL: number
  shoulderR: number
  elbowL: number
  elbowR: number
  /** Body lift above standing height (m). */
  bob: number
  /** Torso twist around the vertical axis. */
  twist: number
}

/** Strides per metre walked: one full cycle (left and right step) every ~1.6 m. */
export const CYCLE_PER_METRE = 1 / 1.6
const LEG_SWING = 0.65
const ARM_SWING = 0.55
const KNEE_BEND = 1.0

/**
 * The pose at `phase` (0–1, one full cycle) blended in by `amount` (0 = standing, 1 = full stride).
 * Positive hip/shoulder angles swing the limb forward; knees and elbows only bend one way.
 */
export function walkPose(phase: number, amount: number, out: Pose = emptyPose()): Pose {
  const a = Math.max(0, Math.min(1, amount))
  const s = Math.sin(phase * Math.PI * 2)
  const c = Math.cos(phase * Math.PI * 2)
  out.hipL = s * LEG_SWING * a
  out.hipR = -s * LEG_SWING * a
  // A knee bends while its leg swings forward through the air (cos > 0 on the way forward).
  out.kneeL = Math.max(0, c) * KNEE_BEND * a
  out.kneeR = Math.max(0, -c) * KNEE_BEND * a
  // Arms swing opposite to the legs.
  out.shoulderL = -s * ARM_SWING * a
  out.shoulderR = s * ARM_SWING * a
  out.elbowL = (0.25 + Math.max(0, -s) * 0.35) * a + 0.1
  out.elbowR = (0.25 + Math.max(0, s) * 0.35) * a + 0.1
  // Two bobs per cycle: the body rises as each leg passes under it.
  out.bob = Math.abs(c) * 0.06 * a
  out.twist = s * 0.12 * a
  return out
}

/** A standing pose with every angle at 0; also a scratch object to pass as `out` (no per-frame allocation). */
export function emptyPose(): Pose {
  return { hipL: 0, hipR: 0, kneeL: 0, kneeR: 0, shoulderL: 0, shoulderR: 0, elbowL: 0, elbowR: 0, bob: 0, twist: 0 }
}

const POSE_KEYS = Object.keys(emptyPose()) as (keyof Pose)[]

/** The mid-air pose: one knee up, arms raised a little. */
export const AIR_POSE: Pose = {
  hipL: 0.9,
  hipR: -0.25,
  kneeL: 1.2,
  kneeR: 0.3,
  shoulderL: -0.6,
  shoulderR: 0.9,
  elbowL: 0.5,
  elbowR: 0.6,
  bob: 0,
  twist: 0,
}

/** Linear blend between two poses, written into `out` (which may be `from`). */
export function mixPose(from: Pose, to: Pose, t: number, out: Pose = emptyPose()): Pose {
  for (const k of POSE_KEYS) out[k] = from[k] + (to[k] - from[k]) * t
  return out
}
