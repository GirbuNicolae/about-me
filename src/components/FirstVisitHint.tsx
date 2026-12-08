import { useState } from 'react'
import { hasMovedBefore } from '../lib/firstVisit.ts'

/**
 * How to move, over the game, until the visitor first moves (and never again on this browser). Visual only: the
 * Controls section says the same in HTML.
 */
export function FirstVisitHint({ touch, moved }: { touch: boolean; moved: boolean }) {
  const [seen] = useState(hasMovedBefore)
  if (seen || moved) return null
  return (
    <p className="play-first-hint" aria-hidden="true">
      {touch ? (
        'Drag the joystick to move'
      ) : (
        <>
          Use <kbd>←</kbd> <kbd>→</kbd> or <kbd>A</kbd> <kbd>D</kbd> to move
        </>
      )}
    </p>
  )
}
