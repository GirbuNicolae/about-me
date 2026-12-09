import { type KeyboardEvent, useId, useRef } from 'react'
import type { JourneySegment } from '../content.ts'
import { CheckpointDetails } from './CheckpointDetails.tsx'

interface InsideCardProps {
  /** The stop whose building you are in. */
  segment: JourneySegment
  /** Building name (company or school), shown over the title. */
  place: string
  onLeave: () => void
}

/**
 * What you read inside a building: the stop's details beside the 3D room. Not a dialog (no backdrop, nothing behind
 * it is blocked). Focus stays in the game, so the arrow keys walk you around the room at once; a polite live line
 * says where you are and that Tab reaches this card. Esc or "Leave the building" goes back out to the road.
 */
export function InsideCard({ segment, place, onLeave }: InsideCardProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  const titleId = useId()

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault()
      onLeave()
    }
  }

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Esc to leave, from anywhere inside
    <section className="inside-card" aria-labelledby={titleId} onKeyDown={onKeyDown}>
      <p className="visually-hidden" aria-live="polite">
        Inside {place}. Walk around with the arrow keys; press Tab to read about it, Esc to leave.
      </p>
      <div className="inside-card-header">
        <p className="inside-card-place">Inside: {place}</p>
        <h2 id={titleId} ref={heading} tabIndex={-1}>
          {segment.label}
        </h2>
      </div>
      <div className="inside-card-body">
        <CheckpointDetails segment={segment} />
      </div>
      <p className="inside-card-actions">
        <button type="button" className="button" onClick={onLeave}>
          Leave the building
        </button>
        <span className="inside-card-hint">
          or press <kbd>Esc</kbd>
        </span>
      </p>
    </section>
  )
}
