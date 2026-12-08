import { journey } from '../../content.ts'

/** The legs of `journey` built as 3D levels: all of them (Moldova, Romania, Belgium), joined by border bridges. */
export const playableLegs = journey

/** The checkpoints you can reach in the 3D world, in travel order. */
export const playableSegments = playableLegs.flatMap((leg) => leg.segments)
