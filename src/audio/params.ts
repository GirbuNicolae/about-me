// The numbers behind the game's sounds, kept apart from Web Audio so they are tested without a browser.

/** Metres walked between two footsteps (shorter indoors, where you walk slower). */
export const STEP_LENGTH = { outdoors: 0.75, indoors: 0.6 }

/** Footsteps due after walking `distance` metres, carrying the remainder over: [steps, metres left]. */
export function stepsFor(carried: number, distance: number, indoors: boolean): [number, number] {
  const length = indoors ? STEP_LENGTH.indoors : STEP_LENGTH.outdoors
  const total = carried + Math.max(0, distance)
  const steps = Math.floor(total / length)
  return [steps, total - steps * length]
}

/** The engine's hum: pitch (Hz) and loudness (0–1) by speed (m/s). Idles low when stopped, rises as it speeds up. */
export function engineVoice(speed: number): { pitch: number; level: number } {
  const s = Math.min(Math.max(speed, 0), 20)
  return { pitch: 48 + s * 4.2, level: 0.16 + (s / 20) * 0.22 }
}

/**
 * The parts of the car recording (`car.mp3`, seconds): the starter cranking, a steady stretch of idle that loops, and
 * the rev at its end.
 */
export const CAR_PARTS = { start: [0, 1.7], idle: [2.3, 4.3], rev: [6.4, 7.9] } as const

/** The recorded engine by speed (m/s): how fast its idle plays (1 at rest, up to 1.9) and how loud (0–1). */
export function engineRate(speed: number): number {
  return 1 + (Math.min(Math.max(speed, 0), 20) / 20) * 0.9
}
export function engineLevel(speed: number): number {
  return 0.35 + (Math.min(Math.max(speed, 0), 20) / 20) * 0.35
}

/** Pulling away: from under this speed (m/s) to over `fast` within `within` s revs the engine, at most every `every` s. */
export const PULL_AWAY = { slow: 1, fast: 4, within: 1, every: 6 }

/** The construction site's noise by distance (m) from its fence: silent from 8 m out, full at 2 m. */
export function constructionLevel(distance: number): number {
  return Math.min(Math.max((8 - distance) / 6, 0), 1)
}

/** The notes (Hz) of the chime at a spot: a soft two-note chime, or a short rising arpeggio for the room's last one. */
export function chimeNotes(last: boolean): number[] {
  return last ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 987.77]
}

export type Ambience = 'day' | 'night' | 'room' | 'off'
