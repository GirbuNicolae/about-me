/** 0 → 1 with a little overshoot, for the swap pop. */
export function swapScale(t: number): number {
  if (t >= 1) return 1
  const c = 1.7
  const u = t - 1
  return 1 + (c + 1) * u * u * u + c * u * u
}
