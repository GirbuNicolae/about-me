const KEY = 'about-me:has-moved'

/** Whether this browser has seen the visitor move in the game before (so the how-to-move hint can be skipped). */
export function hasMovedBefore(): boolean {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

/** Remember that this visitor has moved, so later visits skip the hint. */
export function rememberMoved() {
  try {
    localStorage.setItem(KEY, '1')
  } catch {
    // Storage may be blocked (private mode); the hint then just shows again next time.
  }
}
