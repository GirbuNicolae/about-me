import { profile } from '../content.ts'

/** Every control of the game, as text (in the Info dialog). */
export function GameControls() {
  return (
    <ul className="game-controls">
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
        <kbd>E</kbd> or <kbd>Enter</kbd> beside a parked car: drive; again while driving (or <kbd>Esc</kbd>): stop and walk
        on
      </li>
      <li>
        <kbd>E</kbd> or <kbd>Enter</kbd> at the <strong>Ask me</strong> kiosk after the first stop: chat about {profile.name}{' '}
        (or use <strong>Ask me</strong> at the top of the page)
      </li>
      <li>
        <strong>Fast travel</strong>: jump to any stop; <strong>Full screen</strong>: fill the screen (<kbd>Esc</kbd> to
        leave)
      </li>
      <li>
        <strong>Sound</strong>: off until you turn it on (footsteps, doors, the car, a chime at each thing you read, spoken
        lines with captions, and the sounds of the road); it is remembered
      </li>
      <li>
        <strong>Info</strong>: these controls and the ways to get in touch
      </li>
      <li>
        <kbd>Tab</kbd>: leave the game
      </li>
      <li>On touch screens: drag the joystick to walk or drive; tap Go in at a bus stop</li>
    </ul>
  )
}
