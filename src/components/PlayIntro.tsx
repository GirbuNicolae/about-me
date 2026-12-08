import { useId, useState } from 'react'
import { Link } from 'react-router'
import { journey, profile } from '../content.ts'

/**
 * Home's intro: photo, name, headline and the trip. Over the game it is a card that folds down to just the photo
 * and name once the player sets off (`collapseNow`), so the road stays in view; the Intro button opens it again.
 */
export function PlayIntro({ collapsible, collapseNow }: { collapsible: boolean; collapseNow: boolean }) {
  // Set once the Intro button is used; until then the card folds by itself when the player sets off.
  const [chosen, setChosen] = useState<boolean | null>(null)
  const bodyId = useId()
  const expanded = !collapsible || (chosen ?? !collapseNow)
  return (
    <div className={expanded ? 'play-intro' : 'play-intro play-intro-folded'}>
      <img
        className="play-photo"
        src={`${import.meta.env.BASE_URL}${profile.photo.src}`}
        alt={profile.photo.alt}
        width={profile.photo.width}
        height={profile.photo.height}
      />
      <div className="play-intro-text">
        <div className="play-intro-title">
          <h1>{profile.name}</h1>
          {collapsible && (
            <button
              type="button"
              className="play-intro-toggle"
              aria-expanded={expanded}
              aria-controls={bodyId}
              onClick={() => setChosen(!expanded)}
            >
              Intro <span aria-hidden="true">{expanded ? '▴' : '▾'}</span>
            </button>
          )}
        </div>
        <div id={bodyId} hidden={!expanded}>
          <p className="play-headline">{profile.shortHeadline}</p>
          <p>
            Take a road trip through my career, {journey.map((l) => l.country).join(' → ')}. Prefer
            reading? <Link to="/timeline">Career timeline</Link> · <Link to="/cv">CV</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
