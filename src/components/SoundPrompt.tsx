import { useState } from 'react'
import { setSound, soundOn } from '../lib/sound.ts'
import { Panel } from './Panel.tsx'

const ASKED = 'sound-asked'

/** Asked already this visit (or sound is on): don't ask again. */
function asked(): boolean {
  if (soundOn()) return true
  try {
    return sessionStorage.getItem(ASKED) === '1'
  } catch {
    return false
  }
}

/**
 * When the game opens with sound off, a small dialog suggests turning it on, with a button that does, and a × to
 * close it. Shown once a visit; the toolbar's Sound button stays the switch.
 */
export function SoundPrompt({ returnFocus }: { returnFocus?: () => HTMLElement | null | undefined }) {
  const [open, setOpen] = useState(() => !asked())
  const close = () => {
    try {
      sessionStorage.setItem(ASKED, '1')
    } catch {
      // Asked again next time.
    }
    setOpen(false)
  }
  return (
    <Panel open={open} title="Sound" onClose={close} returnFocus={returnFocus} closeIcon narrow>
      <p>For the best experience, turn the sound on. You can always turn it off from the bottom of the screen.</p>
      <p className="panel-actions">
        <button
          type="button"
          className="button"
          onClick={() => {
            setSound(true)
            close()
          }}
        >
          <span aria-hidden="true">🔊 </span>
          Turn the sound on
        </button>
      </p>
    </Panel>
  )
}
