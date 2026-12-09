import type { Theme } from '../lib/theme.ts'

/** The light of the world by day (light mode) and by night (dark mode). Pure data, so it is tested without three. */
export interface Lighting {
  /** Sky, fog and floor. */
  sky: string
  hemisphere: { sky: string; ground: string; intensity: number }
  /** The sun by day, the moon by night. */
  sun: { colour: string; intensity: number }
  /** How much the windows, lamps and car lights glow (0 by day). */
  glow: number
}

export const LIGHTING: Record<Theme, Lighting> = {
  light: {
    sky: '#f3f2ef',
    hemisphere: { sky: '#ffffff', ground: '#d9d6cf', intensity: 1.2 },
    sun: { colour: '#ffffff', intensity: 1.6 },
    glow: 0,
  },
  dark: {
    sky: '#11151f',
    hemisphere: { sky: '#6f80a8', ground: '#1b1d24', intensity: 0.45 },
    sun: { colour: '#a9bbff', intensity: 0.35 },
    glow: 1,
  },
}

/**
 * Shared by every building's material: how brightly the windows are lit (0 by day, 1 at night). The building
 * material reads it in its shader, so switching the theme lights them all without new materials.
 */
export const windowGlow = { value: 0 }
