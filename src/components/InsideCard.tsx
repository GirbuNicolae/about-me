import { type KeyboardEvent, useEffect, useId, useRef } from 'react'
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
 * it is blocked): a region that takes focus when you arrive. Esc or "Leave the building" goes back out to the road.
 */
export function InsideCard({ segment, place, onLeave }: InsideCardProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  const titleId = useId()

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [segment.id])

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault()
      onLeave()
    }
  }

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Esc to leave, from anywhere inside
    <section className="inside-card" aria-labelledby={titleId} onKeyDown={onKeyDown}>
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
