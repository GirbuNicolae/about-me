import { type KeyboardEvent, useId } from 'react'
import { Link } from 'react-router'
import { type JourneySegment, profile, segmentJobs, segmentNotes, segmentTech } from '../content.ts'
import { CheckpointDetails } from './CheckpointDetails.tsx'
import { JobEntry } from './JobEntry.tsx'

/** As many things to read as there are places for them round a room (rooms.ts SLOTS). */
const MAX_SPOTS = 15

interface InsideCardProps {
  /** The stop whose building you are in. */
  segment: JourneySegment
  /** Building name (company or school), shown over the title when the title doesn't already say it. */
  place: string
  /** How many of the room's things to read you have stood at. */
  read?: number
  onLeave: () => void
}

/** What stands round the room to read, in words: "9 highlights and 4 technologies". */
function spotsText(notes: number, tech: number, about: boolean) {
  const n = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`
  const parts = [notes > 0 && n(notes, about ? 'line about me' : 'highlight', about ? 'lines about me' : 'highlights'), tech > 0 && n(tech, 'technology', 'technologies')]
  return parts.filter(Boolean).join(' and ')
}

/**
 * What you read inside a building: a short card beside the 3D room (who, what, when, where), while the rest stands
 * round the room as glowing spots to walk to (the highlights, or the about text a line at a time, and the technologies).
 * It all fits without scrolling; "Read everything here" opens the full text in the card too, so nothing is only in
 * the room. Not a dialog (no backdrop, nothing behind it is blocked). Focus stays in the game, so the arrow keys walk
 * you around the room at once; a polite live line says where you are and that Tab reaches this card. Esc or "Leave the
 * building" goes back out to the road.
 */
export function InsideCard({ segment, place, read = 0, onLeave }: InsideCardProps) {
  const titleId = useId()
  const notes = segmentNotes(segment).length
  const tech = segmentTech(segment).length
  const spots = Math.min(notes + tech, MAX_SPOTS)
  const about = segment.kind === 'about'
  const eyebrow = place && !segment.label.includes(place) ? `Inside: ${place}` : 'Inside'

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
        Inside {segment.label}.{' '}
        {spots > 0 ? 'Walk to the glowing spots with the arrow keys to read about it; ' : 'Walk around with the arrow keys; '}
        press Tab to reach this card, Esc to leave.
      </p>
      <div className="inside-card-header">
        <p className="inside-card-place">{eyebrow}</p>
        <h2 id={titleId} tabIndex={-1}>
          {segment.label}
        </h2>
      </div>
      <div className="inside-card-body">
        {segment.kind === 'job' ? (
          segmentJobs(segment).map((job) => <JobEntry key={job.id} job={job} brief />)
        ) : about ? (
          <>
            <p>
              Born in {profile.born.country}, in {profile.born.year}: every journey starts somewhere.
            </p>
            <p>{profile.shortHeadline}</p>
          </>
        ) : (
          <CheckpointDetails segment={segment} />
        )}
      </div>
      {spots > 0 && (
        <>
          <p className="inside-card-spots">
            <span className="inside-card-dot" aria-hidden="true" /> Walk to the glowing spots: {spotsText(notes, tech, about)} stand round the
            room. <strong className="inside-card-read">Read {Math.min(read, spots)} of {spots}</strong>
          </p>
          <details className="inside-card-all">
            <summary>Read everything here</summary>
            <CheckpointDetails segment={segment} />
          </details>
        </>
      )}
      <p className="inside-card-actions">
        <button type="button" className="button" onClick={onLeave}>
          Leave the building
        </button>
        <span className="inside-card-hint">
          or press <kbd>Esc</kbd>
        </span>
        <Link to="/cv">Full CV</Link>
      </p>
    </section>
  )
}
