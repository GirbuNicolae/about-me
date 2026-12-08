import { openChat } from '../chat/store.ts'

/** Opens the chat about Nicolae (in the site header, on every page). */
export function AskButton() {
  return (
    <button type="button" className="button button-small ask-button" aria-haspopup="dialog" onClick={openChat}>
      Ask me
    </button>
  )
}
