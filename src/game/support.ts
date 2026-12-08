export type Support = { ok: true } | { ok: false; reason: 'no-webgl' | 'save-data' }

/** Whether this browser can (and should) run the 3D world. */
export function canRun3D(): Support {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
  if (connection?.saveData) return { ok: false, reason: 'save-data' }
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl')
    if (!gl) return { ok: false, reason: 'no-webgl' }
    // Release the probe context: browsers only keep ~16 alive and would drop the game's first.
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    return { ok: false, reason: 'no-webgl' }
  }
  return { ok: true }
}

export function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** A touch screen (phone, tablet, touch laptop): shows the on-screen joystick. */
export function isTouchDevice(): boolean {
  return typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0
}
