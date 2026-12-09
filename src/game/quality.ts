// Rendering quality: the PerformanceMonitor lowers it on slow devices and raises it again when they cope.

export type Quality = 'high' | 'low'

/** Device pixel ratio range and shadows for each quality. DPR never goes above 1.5 (CLAUDE.md). */
export function qualitySettings(quality: Quality): { dpr: [number, number]; shadows: boolean } {
  return quality === 'high' ? { dpr: [1, 1.5], shadows: true } : { dpr: [1, 1], shadows: false }
}

/**
 * The most one frame of the 3D world may draw. Measured along the whole journey in step 8: at most about 60 draw
 * calls and 3,100 triangles; the budget leaves room for about 2.5× that. Step 9c (buildings, trees, bushes, fences,
 * pavements and the road works) brought the worst view to about 103 calls and 9,000 triangles, so the triangle limit
 * went up to 12,000: still tiny for any GPU, and the scenery is merged into a few meshes, so calls barely moved.
 * With the smooth, dressed walking figure (outfits per step) the owner raised the whole budget 4×.
 */
export const SCENE_BUDGET = { calls: 600, triangles: 48000 }
