import { useRef, useState } from 'react'
import type { JourneySegment } from '../content.ts'
import { Panel } from './Panel.tsx'

interface FastTravelProps {
  segments: JourneySegment[]
  /** The checkpoint the player is at now, if any. */
  current: string | null
  onTravel: (segmentId: string) => void
  /** Where focus goes after travelling (the game), instead of back to the Fast travel button. */
  afterTravel?: () => HTMLElement | null | undefined
}

/** "Fast travel": a dialog listing every checkpoint; picking one moves the player there. */
export function FastTravel({ segments, current, onTravel, afterTravel }: FastTravelProps) {
  const [open, setOpen] = useState(false)
  const travelled = useRef(false)

  return (
    <>
      <button
        type="button"
        className="button button-small"
        onClick={() => {
          travelled.current = false
          setOpen(true)
        }}
      >
        Fast travel
      </button>
      <Panel
        open={open}
        title="Fast travel"
        onClose={() => setOpen(false)}
        returnFocus={() => (travelled.current ? afterTravel?.() : undefined)}
      >
        <p>Jump straight to a stop on the road trip.</p>
        <ul className="fast-travel-list">
          {segments.map((segment) => (
            <li key={segment.id}>
              <button
                type="button"
                className="fast-travel-stop"
                aria-current={segment.id === current ? 'location' : undefined}
                onClick={() => {
                  travelled.current = true
                  onTravel(segment.id)
                  setOpen(false)
                }}
              >
                {segment.label}
                {segment.id === current && <span className="fast-travel-here"> (you are here)</span>}
              </button>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  )
}
