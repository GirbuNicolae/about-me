import { lazy, Suspense, useEffect, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router'
import { ErrorBoundary } from '../components/ErrorBoundary.tsx'
import { gameKeys } from '../game/controls.ts'
import { canRun3D, prefersReducedMotion } from '../game/support.ts'
import { usePageTitle } from '../lib/usePageTitle.ts'
import '../play.css'

// three.js + Rapier live in this separate chunk, loaded only when someone presses Start.
const loadWorld = () => import('../game/World.tsx')
const World = lazy(loadWorld)

function Fallback({ reason, focus = false }: { reason: 'no-webgl' | 'save-data' | 'error'; focus?: boolean }) {
  const why = {
    'no-webgl': "3D isn't available on this device or browser.",
    'save-data': 'Data saver is on, so the 3D world (about 1 MB) is not loaded.',
    error: 'The 3D world could not be loaded.',
  }[reason]
  return (
    <div className="play-card">
      {/* When it replaces a game that just failed, move focus here so it isn't lost. */}
      <h2 tabIndex={focus ? -1 : undefined} ref={(h) => void (focus && h?.focus())}>
        {why}
      </h2>
      <p>The same journey is available as a list, with every job and every car:</p>
      <p className="play-card-actions">
        <Link className="button" to="/timeline">
          View the career timeline
        </Link>
        <Link to="/cv">Read the CV</Link>
      </p>
    </div>
  )
}

function Stage({ autoStart = false }: { autoStart?: boolean }) {
  const [area, setArea] = useState<HTMLDivElement | null>(null)
  const [started, setStarted] = useState(autoStart)

  // Once started, put keyboard focus in the game so the arrow keys work straight away.
  useEffect(() => {
    if (started) area?.focus()
  }, [started, area])

  if (!started) {
    return (
      <div className="play-stage play-start">
        <p>Walk and jump from island to island through my career. The 3D world is about 1 MB.</p>
        <button
          type="button"
          className="button play-start-button"
          // Start fetching on intent, so the world is often ready by the time the click lands.
          onPointerEnter={() => void loadWorld()}
          onFocus={() => void loadWorld()}
          onClick={() => setStarted(true)}
        >
          Start the road trip
        </button>
      </div>
    )
  }

  function onKeyDown(e: KeyboardEvent) {
    // Arrow keys and Space move the player, not the page.
    if (gameKeys.has(e.code)) e.preventDefault()
  }

  return (
    // On failure the fallback replaces the whole game area, so it is never read as part of the "application".
    <ErrorBoundary fallback={<Fallback reason="error" focus />}>
      {/* role="application": a focusable game area. Screen readers pass keys straight to the game while it has
          focus, and Tab still leaves it. The linter doesn't count "application" as interactive, hence the exception. */}
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div
        ref={setArea}
        className="play-stage"
        role="application"
        aria-label="3D road trip game"
        aria-describedby="play-controls"
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        onKeyDown={onKeyDown}
      >
        <p className="play-hint" aria-hidden="true">
          Click here or press Tab to get back into the game
        </p>
        <Suspense fallback={<output className="play-loading">Loading the 3D world…</output>}>
          {area && <World keyTarget={area} />}
        </Suspense>
      </div>
    </ErrorBoundary>
  )
}

export default function Play() {
  usePageTitle('3D road trip')
  const [support] = useState(canRun3D)
  const [reducedMotion] = useState(prefersReducedMotion)
  const [playAnyway, setPlayAnyway] = useState(false)

  let stage
  if (!support.ok) {
    stage = <Fallback reason={support.reason} />
  } else if (reducedMotion && !playAnyway) {
    stage = (
      <div className="play-card">
        <h2>Your device asks for reduced motion</h2>
        <p>The 3D road trip moves the camera a lot. You can play anyway, or see the same journey as a list.</p>
        <p className="play-card-actions">
          <button type="button" className="button" onClick={() => setPlayAnyway(true)}>
            Play anyway
          </button>
          <Link to="/timeline">View the career timeline</Link>
        </p>
      </div>
    )
  } else {
    stage = <Stage autoStart={playAnyway} />
  }

  return (
    <div className="play">
      <h1>3D road trip</h1>
      <p className="play-intro">
        Walk, jump and (soon) drive through my career. Prefer reading? Everything here is also on the{' '}
        <Link to="/timeline">career timeline</Link> and the <Link to="/cv">CV</Link>.
      </p>

      {stage}

      <section className="play-controls" aria-labelledby="play-controls-title">
        <h2 id="play-controls-title">Controls</h2>
        <ul id="play-controls">
          <li>
            <kbd>←</kbd> <kbd>→</kbd> or <kbd>A</kbd> <kbd>D</kbd>: walk along the road
          </li>
          <li>
            <kbd>↑</kbd> <kbd>↓</kbd> or <kbd>W</kbd> <kbd>S</kbd>: step towards or away from the camera
          </li>
          <li>
            <kbd>Space</kbd>: jump
          </li>
          <li>
            <kbd>Tab</kbd>: leave the game
          </li>
          <li>On touch screens, on-screen controls are coming soon.</li>
        </ul>
      </section>
    </div>
  )
}
