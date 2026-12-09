import { useId, useState } from 'react'
import { Link } from 'react-router'
import { journey, profile } from '../content.ts'

/**
 * Home's intro: photo, name, headline and the trip. Over the game it is a card folded down to just the photo and
 * name, so the road stays in view; the Intro button opens it.
 */
export function PlayIntro({ collapsible }: { collapsible: boolean }) {
  const [open, setOpen] = useState(false)
  const bodyId = useId()
  const expanded = !collapsible || open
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
              onClick={() => setOpen(!expanded)}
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
