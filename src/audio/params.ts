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

/** The notes (Hz) of the chime at a spot: a soft two-note chime, or a short rising arpeggio for the room's last one. */
export function chimeNotes(last: boolean): number[] {
  return last ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 987.77]
}

export type Ambience = 'day' | 'night' | 'room' | 'off'
