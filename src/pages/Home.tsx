import { type FocusEvent, type KeyboardEvent, lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useStore } from 'zustand'
import { CheckpointDetails } from '../components/CheckpointDetails.tsx'
import { ErrorBoundary } from '../components/ErrorBoundary.tsx'
import { FastTravel } from '../components/FastTravel.tsx'
import { FullscreenButton } from '../components/FullscreenButton.tsx'
import { TouchJoystick } from '../components/TouchJoystick.tsx'
import { Panel } from '../components/Panel.tsx'
import { CountryStatus, CountryToast } from '../components/CountryStatus.tsx'
import { openChat } from '../chat/store.ts'
import { ASK_KIOSK_ID } from '../game/levels/layout.ts'
import { gameKeys } from '../game/controls.ts'
import { playableSegments } from '../game/levels/built.ts'
import { closeCheckpoint, gameStore, openCheckpoint, travelTo } from '../game/store.ts'
import { journey, profile } from '../content.ts'
import { canRun3D, isTouchDevice } from '../game/support.ts'
import { usePageTitle } from '../lib/usePageTitle.ts'
import '../play.css'

// three.js + Rapier live in this separate chunk, loaded after the page itself has rendered.
const World = lazy(() => import('../game/World.tsx'))

function Fallback({ reason, focus = false }: { reason: 'no-webgl' | 'save-data' | 'error'; focus?: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (focus) heading.current?.focus()
  }, [focus])
  const why = {
    'no-webgl': "3D isn't available on this device or browser.",
    'save-data': 'Data saver is on, so the 3D world (about 1 MB) is not loaded.',
    error: 'The 3D world could not be loaded.',
  }[reason]
  return (
    <div className="play-card">
      {/* When it replaces a game that just failed, move focus here so it isn't lost. */}
      <h2 tabIndex={focus ? -1 : undefined} ref={heading}>
        {why}
      </h2>
      <p>The same journey is available as a list, with every job:</p>
      <p className="play-card-actions">
        <Link className="button" to="/timeline">
          View the career timeline
        </Link>
        <Link to="/cv">Read the CV</Link>
      </p>
    </div>
  )
}

function Stage() {
  const [area, setArea] = useState<HTMLDivElement | null>(null)

  // The site opens on the game: put keyboard focus in it so the arrow keys work straight away.
  // (Tab and Shift+Tab still reach everything else; the skip links come first.)
  useEffect(() => {
    area?.focus({ preventScroll: true })
  }, [area])

  return <Game area={area} setArea={setArea} />
}

/** Keys that open the checkpoint you are standing at. */
const interactKeys = new Set(['Enter', 'NumpadEnter', 'KeyE'])

function Game({ area, setArea }: { area: HTMLDivElement | null; setArea: (el: HTMLDivElement | null) => void }) {
  const [shell, setShell] = useState<HTMLDivElement | null>(null)
  const [touch] = useState(isTouchDevice)
  const nearby = useStore(gameStore, (s) => s.nearby)
  const openId = useStore(gameStore, (s) => s.openSegment)
  const country = useStore(gameStore, (s) => s.country)
  const nearbySegment = playableSegments.find((s) => s.id === nearby)
  const atKiosk = nearby === ASK_KIOSK_ID
  const openSegment = playableSegments.find((s) => s.id === openId)

  function onKeyDown(e: KeyboardEvent) {
    // Only keys pressed on the game area itself: buttons inside it keep their own Space/Enter.
    if (e.target !== e.currentTarget) return
    if (gameKeys.has(e.code)) {
      // Arrow keys and Space move the player, not the page.
      e.preventDefault()
    } else if (interactKeys.has(e.code) && nearby) {
      e.preventDefault()
      if (nearby === ASK_KIOSK_ID) openChat()
      else openCheckpoint(nearby)
    }
  }

  function onBlur(e: FocusEvent<HTMLDivElement>) {
    // Keys released while focus is elsewhere (a panel, another tab) never reach the game, so it would keep
    // walking when you come back. Release them all when the game area loses focus.
    if (e.target !== e.currentTarget) return
    for (const code of gameKeys) e.currentTarget.dispatchEvent(new globalThis.KeyboardEvent('keyup', { code }))
  }

  return (
    // On failure the fallback replaces the whole game, so it is never read as part of the "application".
    <ErrorBoundary fallback={<Fallback reason="error" focus />}>
      {/* The shell fills the window: the game area with the toolbar along the bottom. The Full screen button
          puts it in the browser's full-screen mode too (dialogs show on top of it). */}
      <div ref={setShell} className={touch ? 'play-shell play-touch' : 'play-shell'}>
        {/* The prompt is an overlay *outside* the game area: keys pressed on its button never reach the game. */}
        <div className="play-viewport">
          {/* role="application": a focusable game area. Screen readers pass keys straight to the game while it
            has focus, and Tab still leaves it. The linter doesn't count "application" as interactive. */}
          {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
          <div
            ref={setArea}
            className="play-stage"
            role="application"
            aria-label="3D road trip game"
            aria-describedby="play-controls"
            // RouteFocus puts focus here (not on the h1) when navigating back to Home.
            data-route-focus=""
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
            onKeyDown={onKeyDown}
            onBlur={onBlur}
          >
            <p className="play-hint" aria-hidden="true">
              Click here or press Tab to get back into the game
            </p>
            <Suspense fallback={<output className="play-loading">Loading the 3D world…</output>}>
              {area && <World keyTarget={area} />}
            </Suspense>
          </div>
          <CountryToast country={country} />
          {touch && <TouchJoystick />}
          <div className="play-prompt">
            {/* Always rendered, so screen readers announce each new checkpoint. */}
            <p aria-live="polite" className={nearbySegment || atKiosk ? undefined : 'visually-hidden'}>
              {atKiosk && (
                <>
                  <strong>Ask me</strong> anything about {profile.name}.
                  <span className="play-prompt-keys">
                    {' '}
                    Press <kbd>E</kbd> or <kbd>Enter</kbd> to chat
                  </span>
                </>
              )}
              {nearbySegment && (
                <>
                  <strong>{nearbySegment.label}</strong>
                  <span className="play-prompt-keys">
                    {' '}
                    Press <kbd>E</kbd> or <kbd>Enter</kbd> to open
                  </span>
                </>
              )}
            </p>
            {atKiosk && (
              <button type="button" className="button button-small" aria-haspopup="dialog" onClick={openChat}>
                Ask
              </button>
            )}
            {nearbySegment && (
              <button
                type="button"
                className="button button-small"
                aria-label={`Open ${nearbySegment.label}`}
                onClick={() => openCheckpoint(nearbySegment.id)}
              >
                Open
              </button>
            )}
          </div>
        </div>
        <div className="play-toolbar">
          <CountryStatus country={country} />
          <FastTravel segments={playableSegments} current={nearby} onTravel={travelTo} afterTravel={() => area} />
          <FullscreenButton target={shell} />
        </div>
      </div>
      <Panel open={openSegment !== undefined} title={openSegment?.label ?? ''} onClose={closeCheckpoint}>
        {openSegment && <CheckpointDetails segment={openSegment} />}
      </Panel>
    </ErrorBoundary>
  )
}

/** Home: the site opens on the 3D career road trip; the timeline and CV are one click away. */
export default function Home() {
  usePageTitle()
  const [support] = useState(canRun3D)

  let stage
  let game = false
  if (!support.ok) {
    stage = <Fallback reason={support.reason} />
  } else {
    stage = <Stage />
    game = true
  }

  return (
    // With the game, it fills the whole window and the intro floats over it (see play.css).
    <div className={game ? 'play play-full' : 'play'}>
      <div className="play-intro">
        <img
          className="play-photo"
          src={`${import.meta.env.BASE_URL}${profile.photo.src}`}
          alt={profile.photo.alt}
          width={profile.photo.width}
          height={profile.photo.height}
        />
        <div>
          <h1>{profile.name}</h1>
          <p className="play-headline">{profile.shortHeadline}</p>
          <p>
            Take a road trip through my career, {journey.map((l) => l.country).join(' → ')}. Prefer
            reading? <Link to="/timeline">Career timeline</Link> · <Link to="/cv">CV</Link>
          </p>
        </div>
      </div>

      {stage}

      <section className="play-controls" aria-labelledby="play-controls-title">
        <h2 id="play-controls-title">Controls</h2>
        <ul id="play-controls">
          <li>
            <kbd>←</kbd> <kbd>→</kbd> or <kbd>A</kbd> <kbd>D</kbd>: move along the road
          </li>
          <li>
            <kbd>↑</kbd> <kbd>↓</kbd> or <kbd>W</kbd> <kbd>S</kbd>: step towards or away from the camera
          </li>
          <li>
            <kbd>Space</kbd>: jump
          </li>
          <li>
            <kbd>E</kbd> or <kbd>Enter</kbd> at a bus stop: open that stop (or use the Open button)
          </li>
          <li>
            <kbd>E</kbd> or <kbd>Enter</kbd> at the <strong>Ask me</strong> kiosk after the first stop: chat about{' '}
            {profile.name} (or use <strong>Ask me</strong> at the top of the page)
          </li>
          <li>
            <strong>Fast travel</strong>: jump to any stop; <strong>Full screen</strong>: fill the screen (<kbd>Esc</kbd> to
            leave)
          </li>
          <li>
            <kbd>Tab</kbd>: leave the game
          </li>
          <li>On touch screens: drag the joystick to walk or drive; tap Open at a bus stop</li>
        </ul>
      </section>
    </div>
  )
}
