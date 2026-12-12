import { type FocusEvent, type KeyboardEvent, lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useStore } from 'zustand'
import { ErrorBoundary } from '../components/ErrorBoundary.tsx'
import { FastTravel } from '../components/FastTravel.tsx'
import { FullscreenButton } from '../components/FullscreenButton.tsx'
import { TouchJoystick } from '../components/TouchJoystick.tsx'
import { InsideCard } from '../components/InsideCard.tsx'
import { CountryStatus } from '../components/CountryStatus.tsx'
import { openChat } from '../chat/store.ts'
import { SoundButton } from '../components/SoundButton.tsx'
import { SpeechCaption } from '../components/SpeechCaption.tsx'
import { SoundPrompt } from '../components/SoundPrompt.tsx'
import { resumeOnFirstInput, tick } from '../lib/sound.ts'
import { hush } from '../lib/voice.ts'
import { ASK_KIOSK_ID, buildingSign, buildWorld } from '../game/levels/layout.ts'
import { FirstVisitHint } from '../components/FirstVisitHint.tsx'
import { rememberMoved } from '../lib/firstVisit.ts'
import { JourneyProgress } from '../components/JourneyProgress.tsx'
import { PlayIntro } from '../components/PlayIntro.tsx'
import { PlayLoading } from '../components/PlayLoading.tsx'
import { StopPrompt } from '../components/StopPrompt.tsx'
import { gameKeys } from '../game/controls.ts'
import { playableLegs, playableSegments } from '../game/levels/built.ts'
import { enterBuilding, exitCar, gameStore, getInCar, leaveBuilding, travelTo } from '../game/store.ts'
import { profile } from '../content.ts'
import { canRun3D, isTouchDevice } from '../game/support.ts'
import { usePageTitle } from '../lib/usePageTitle.ts'
import '../play.css'

// three.js lives in this separate chunk, loaded after the page itself has rendered.
const World = lazy(() => import('../game/World.tsx'))

/** The same layout the world builds (pure data), for the journey strip. */
const level = buildWorld(playableLegs)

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

function Stage({ moved }: { moved: boolean }) {
  const [area, setArea] = useState<HTMLDivElement | null>(null)

  // The site opens on the game: put keyboard focus in it so the arrow keys work straight away.
  // (Tab and Shift+Tab still reach everything else; the skip links come first.)
  useEffect(() => {
    area?.focus({ preventScroll: true })
  }, [area])

  // A link to a stop (/?stop=<id>, e.g. "See this stop in 3D" on the timeline): start there, then drop the
  // parameter so a reload or the back button doesn't travel again.
  const [params, setParams] = useSearchParams()
  const stop = params.get('stop')
  useEffect(() => {
    if (!stop) return
    if (playableSegments.some((s) => s.id === stop)) travelTo(stop)
    setParams({}, { replace: true })
  }, [stop, setParams])

  return <Game area={area} setArea={setArea} moved={moved} />
}

/** Keys that go into the building of the stop you are at (or open the chat at the kiosk). */
const interactKeys = new Set(['Enter', 'NumpadEnter', 'KeyE'])

interface GameProps {
  area: HTMLDivElement | null
  setArea: (el: HTMLDivElement | null) => void
  /** The player has set off (hides the first-visit hint). */
  moved: boolean
}

function Game({ area, setArea, moved }: GameProps) {
  const [shell, setShell] = useState<HTMLDivElement | null>(null)
  const [touch] = useState(isTouchDevice)
  const nearby = useStore(gameStore, (s) => s.nearby)
  const inside = useStore(gameStore, (s) => s.inside)
  const country = useStore(gameStore, (s) => s.country)
  const nearItem = useStore(gameStore, (s) => s.nearItem)
  const read = useStore(gameStore, (s) => (s.inside ? (s.seen[s.inside.segmentId]?.length ?? 0) : 0))
  const nearCar = useStore(gameStore, (s) => s.nearCar)
  // While going into, being in or leaving a building, there is nothing to prompt for.
  const nearbySegment = inside ? undefined : playableSegments.find((s) => s.id === nearby)
  const atKiosk = !inside && nearby === ASK_KIOSK_ID
  const insideSegment = inside?.phase === 'inside' ? playableSegments.find((s) => s.id === inside.segmentId) : undefined

  // Esc leaves the building from anywhere on the page (the toolbar, the header), not just the game and the card,
  // unless a dialog (Fast travel, the chat) is open: its own Esc closes it first.
  useEffect(() => {
    if (!inside) return
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('dialog[open]')) return
      leaveBuilding()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [inside])

  // In the room and on the way out (Esc or "Leave the building"): focus is on the game, so the keys work at once.
  const wasInRoom = useRef(false)
  useEffect(() => {
    if (insideSegment) {
      wasInRoom.current = true
      // In the room you walk with the arrow keys: keep (or put back) focus on the game, e.g. when the Go in button
      // that had it has gone.
      if (!document.activeElement || document.activeElement === document.body) area?.focus({ preventScroll: true })
    } else if (wasInRoom.current) {
      wasInRoom.current = false
      area?.focus({ preventScroll: true })
    }
  }, [inside, insideSegment, area])

  function onKeyDown(e: KeyboardEvent) {
    // Only keys pressed on the game area itself: buttons inside it keep their own Space/Enter.
    if (e.target !== e.currentTarget) return
    if (inside) {
      // Going in or inside: the game doesn't move; Esc goes back out.
      if (e.key === 'Escape') leaveBuilding()
      if (gameKeys.has(e.code) || interactKeys.has(e.code)) e.preventDefault()
      return
    }
    const { vehicle, nearCar } = gameStore.getState()
    const driving = vehicle !== 'walk'
    if (gameKeys.has(e.code)) {
      // Arrow keys move the player, and Space does nothing: neither scrolls the page.
      e.preventDefault()
    } else if (e.key === 'Escape' && driving) {
      // Esc gets you out of the car too.
      exitCar()
    } else if (interactKeys.has(e.code)) {
      // E/Enter is for the car: out of it anywhere (it stays where you left it), or into the one you are beside.
      // Buildings are entered by walking up their path to the door (or Go in); the kiosk still answers E/Enter on foot.
      if (driving) exitCar()
      else if (nearCar) getInCar()
      else if (nearby === ASK_KIOSK_ID) openChat()
      else return
      e.preventDefault()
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
            <Suspense fallback={<PlayLoading />}>
              {area && <World keyTarget={area} />}
              {/* Inside Suspense, so it appears with the world, not over the loading screen. */}
              <FirstVisitHint touch={touch} moved={moved || inside !== null} />
            </Suspense>
          </div>
          {touch && <TouchJoystick />}
          <SpeechCaption />
          <SoundPrompt returnFocus={() => area} />
          <StopPrompt
            segment={nearbySegment}
            atKiosk={atKiosk}
            item={inside?.phase === 'inside' ? nearItem : null}
            // Touch screens walk into the car, so only keyboards get the keys hint.
            atCar={nearCar !== null && !inside && !touch}
            onOpen={(id) => {
              tick()
              enterBuilding(id)
              // The button goes away while you go in: keep focus in the game (Esc still turns back).
              area?.focus({ preventScroll: true })
            }}
            onAsk={() => {
              tick()
              hush()
              openChat()
            }}
          />
          {insideSegment && <InsideCard segment={insideSegment} place={buildingSign(insideSegment)} read={read} onLeave={leaveBuilding} />}
        </div>
        <div className="play-toolbar">
          <JourneyProgress
            level={level}
            segments={playableSegments}
            current={nearby}
            onTravel={(id) => {
              tick()
              travelTo(id)
              area?.focus({ preventScroll: true })
            }}
          />
          <CountryStatus country={country} />
          <FastTravel
            segments={playableSegments}
            current={nearby}
            onTravel={(id) => {
              tick()
              travelTo(id)
            }}
            afterTravel={() => area}
          />
          <SoundButton />
          <FullscreenButton target={shell} />
        </div>
      </div>
    </ErrorBoundary>
  )
}

/** Home: the site opens on the 3D career road trip; the timeline and CV are one click away. */
export default function Home() {
  usePageTitle()
  const [support] = useState(canRun3D)
  const moved = useStore(gameStore, (s) => s.moved)
  useEffect(() => {
    if (moved) rememberMoved()
  }, [moved])
  // Sound left on last time comes back with the first key press or tap (browsers keep pages silent until then).
  useEffect(() => resumeOnFirstInput(), [])

  let stage
  let game = false
  if (!support.ok) {
    stage = <Fallback reason={support.reason} />
  } else {
    stage = <Stage moved={moved} />
    game = true
  }

  return (
    // With the game, it fills the whole window and the intro floats over it (see play.css).
    <div className={game ? 'play play-full' : 'play'}>
      <PlayIntro collapsible={game} />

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
            Walk up a building's path to its door, or use the Go in button at its bus stop: go in and read about it;{' '}
            <kbd>Esc</kbd> or <strong>Leave the building</strong>: back to the road
          </li>
          <li>
            <kbd>E</kbd> or <kbd>Enter</kbd> beside a parked car: drive; again while driving (or <kbd>Esc</kbd>): stop and
            walk on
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
            <strong>Sound</strong>: off until you turn it on (footsteps, doors, a chime at each thing you read, and the
            sounds of the road); it is remembered
          </li>
          <li>
            <kbd>Tab</kbd>: leave the game
          </li>
          <li>On touch screens: drag the joystick to walk or drive; tap Go in at a bus stop</li>
        </ul>
      </section>
    </div>
  )
}
