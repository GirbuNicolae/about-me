// Rendering quality: the PerformanceMonitor lowers it on slow devices and raises it again when they cope.

export type Quality = 'high' | 'low'

/** Device pixel ratio range and shadows for each quality. DPR never goes above 1.5 (CLAUDE.md). */
export function qualitySettings(quality: Quality): { dpr: [number, number]; shadows: boolean } {
  return quality === 'high' ? { dpr: [1, 1.5], shadows: true } : { dpr: [1, 1], shadows: false }
}

/**
 * The most one frame of the 3D world may draw. Measured along the whole journey in step 8: at most about 60 draw
 * calls and 3,100 triangles; the budget leaves room for about 2.5× that.
 */
export const SCENE_BUDGET = { calls: 150, triangles: 8000 }
