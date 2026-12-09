import { type JourneySegment, profile } from '../content.ts'
import { setPromptElement } from '../game/promptElement.ts'
import { stopSummary } from './stopText.ts'

interface StopPromptProps {
  /** The stop the player is at, if any. */
  segment: JourneySegment | undefined
  /** At the Ask me kiosk instead. */
  atKiosk: boolean
  onOpen: (segmentId: string) => void
  onAsk: () => void
}

/**
 * The card over the building (or above the toolbar, when the building is out of view) at a stop (its name, what it is, how to go in) or at the kiosk. The text is one live
 * region, always rendered, so screen readers announce each new stop.
 */
export function StopPrompt({ segment, atKiosk, onOpen, onAsk }: StopPromptProps) {
  const summary = segment && stopSummary(segment)
  const shown = segment !== undefined || atKiosk
  return (
    // In the game, the 3D world floats it over the building or kiosk (see PromptAnchor.tsx).
    <div ref={setPromptElement} className={shown ? 'play-prompt' : 'play-prompt play-prompt-empty'}>
      <p aria-live="polite" className={shown ? 'play-prompt-text' : 'visually-hidden'}>
        {atKiosk && (
          <>
            <strong>Ask me</strong>{' '}
            <span className="play-prompt-summary">Anything about {profile.name}.</span>{' '}
            <span className="play-prompt-keys">
              Press <kbd>E</kbd> or <kbd>Enter</kbd> to chat
            </span>
          </>
        )}
        {segment && (
          <>
            <strong>{segment.label}</strong>{' '}
            {summary && <span className="play-prompt-summary">{summary}.</span>}{' '}
            <span className="play-prompt-keys">
              Press <kbd>E</kbd> or <kbd>Enter</kbd> to go in
            </span>
          </>
        )}
      </p>
      {atKiosk && (
        <button type="button" className="button button-small" aria-haspopup="dialog" onClick={onAsk}>
          Ask
        </button>
      )}
      {segment && (
        <button
          type="button"
          className="button button-small"
          aria-label={`Go in: ${segment.label}`}
          onClick={() => onOpen(segment.id)}
        >
          Go in
        </button>
      )}
    </div>
  )
}
