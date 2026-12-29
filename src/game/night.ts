import type { Theme } from '../lib/theme.ts'

/** The light of the world by day (light mode) and by night (dark mode). Pure data, so it is tested without three. */
export interface Lighting {
  /** Sky and fog. */
  sky: string
  /**
   * The plain floor the world stands on. It is lit, so at night it is a lighter colour than the sky, to come out about
   * as light as the sky behind it (not black).
   */
  floor: string
  hemisphere: { sky: string; ground: string; intensity: number }
  /** The sun by day, the moon by night. */
  sun: { colour: string; intensity: number }
  /** How much the windows, lamps and car lights glow (0 by day). */
  glow: number
  /**
   * The green of the markers by the things to read inside the buildings: deep by day, to stand out on the pale floors
   * (at least 3:1), bright at night.
   */
  marker: string
}

export const LIGHTING: Record<Theme, Lighting> = {
  light: {
    sky: '#f3f2ef',
    floor: '#f3f2ef',
    hemisphere: { sky: '#ffffff', ground: '#d9d6cf', intensity: 1.2 },
    sun: { colour: '#ffffff', intensity: 1.6 },
    glow: 0,
    marker: '#086a2e',
  },
  // A bright, moonlit night: dusky blue rather than black, still dark enough for the lights to glow.
  dark: {
    sky: '#2e3649',
    floor: '#7a86a6',
    hemisphere: { sky: '#9aa8d0', ground: '#3a3f4c', intensity: 1.05 },
    sun: { colour: '#b4c3ff', intensity: 0.8 },
    glow: 1,
    marker: '#3dff7a',
  },
}

/**
 * Shared by every building's material: how brightly the windows are lit (0 by day, 1 at night). The building
 * material reads it in its shader, so switching the theme lights them all without new materials.
 */
export const windowGlow = { value: 0 }
