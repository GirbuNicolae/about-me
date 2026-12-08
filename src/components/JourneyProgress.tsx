import type { CSSProperties } from 'react'
import { useStore } from 'zustand'
import type { JourneySegment } from '../content.ts'
import { journeyFraction, stopAccent, type Level } from '../game/levels/layout.ts'
import { gameStore } from '../game/store.ts'

/** Rounded, so the strip only re-renders when the marker moves visibly (not every frame). */
const STEP = 200

interface JourneyProgressProps {
  level: Level
  segments: JourneySegment[]
  /** The stop the player is at, if any. */
  current: string | null
  onTravel: (segmentId: string) => void
}

/**
 * The trip at a glance, above the toolbar: a dot per stop in its country's colour, and a marker where the player is.
 * Each dot is a button that fast-travels there. (On narrow screens it is just the bar: Fast travel does the rest.)
 */
export function JourneyProgress({ level, segments, current, onTravel }: JourneyProgressProps) {
  const fraction = useStore(gameStore, (s) => Math.round(journeyFraction(level, s.player[0]) * STEP) / STEP)
  return (
    <div className="journey">
      <div className="journey-track" aria-hidden="true">
        <div className="journey-done" style={{ width: `${fraction * 100}%` }} />
        <div className="journey-marker" style={{ left: `${fraction * 100}%` }} />
      </div>
      {/* The stops as buttons (hidden on narrow screens, where the dots would be too small to tap). */}
      <nav className="journey-nav" aria-label="Journey">
        <ol className="journey-stops" role="list">
          {level.stops.map((stop) => {
            const segment = segments.find((s) => s.id === stop.segmentId)
            if (!segment) return null
            const here = stop.segmentId === current
            return (
              <li key={stop.segmentId}>
                <button
                  type="button"
                  className="journey-stop"
                  aria-label={`${segment.label} (${stop.country})`}
                  aria-current={here ? 'step' : undefined}
                  title={segment.label}
                  style={{ '--dot': stopAccent(stop) } as CSSProperties}
                  onClick={() => onTravel(stop.segmentId)}
                />
              </li>
            )
          })}
        </ol>
      </nav>
    </div>
  )
}
