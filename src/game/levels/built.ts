import { journey } from '../../content.ts'

/**
 * How many legs of `journey` have a 3D level so far (Moldova only; Romania and Belgium come in step 7).
 * Everything else (islands, fast travel) follows from this, so adding a level is changing this number.
 */
export const BUILT_LEGS = 1

export const playableLegs = journey.slice(0, BUILT_LEGS)

/** The checkpoints you can reach in the 3D world, in travel order. */
export const playableSegments = playableLegs.flatMap((leg) => leg.segments)
