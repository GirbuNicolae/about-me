import { useState } from 'react'
import { ContactActions } from './ContactActions.tsx'
import { GameControls } from './GameControls.tsx'
import { Panel } from './Panel.tsx'

/**
 * The 💡 Info button in the game's toolbar: a dialog with every control and the ways to get in touch (the game's page
 * doesn't scroll, so this is where the text that used to be below the game lives).
 */
export function InfoButton({ returnFocus }: { returnFocus?: () => HTMLElement | null | undefined }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="button button-small" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span aria-hidden="true">💡</span>
        <span className="toolbar-label"> Info</span>
      </button>
      <Panel open={open} title="Info" onClose={() => setOpen(false)} returnFocus={returnFocus} closeIcon>
        <section aria-labelledby="info-controls">
          <h3 id="info-controls">Controls</h3>
          <GameControls />
        </section>
        <section aria-labelledby="info-contact" className="info-contact">
          <h3 id="info-contact">Get in touch</h3>
          <ContactActions />
        </section>
      </Panel>
    </>
  )
}
