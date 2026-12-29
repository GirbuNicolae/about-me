import { setSound, useSound } from '../lib/sound.ts'

/**
 * The game's sound switch, in its toolbar: a toggle button (pressed = on). Off by default and remembered. The sounds
 * only echo what is already on screen (steps, doors, the car, a chime at each thing read), so nothing is lost without
 * them.
 */
export function SoundButton() {
  const on = useSound()
  return (
    <button type="button" className="button button-small" aria-pressed={on} onClick={() => setSound(!on)}>
      <span aria-hidden="true">{on ? '🔊' : '🚫'}</span>
      <span className="toolbar-label"> Sound</span>
    </button>
  )
}
