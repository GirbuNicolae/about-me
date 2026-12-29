import { useEffect, useId, useRef, type ReactNode } from 'react'

interface PanelProps {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  /** Where focus goes after closing; defaults to whatever opened the panel. */
  returnFocus?: () => HTMLElement | null | undefined
  /** 'dialog' (default): centred. 'drawer': docked to the right, full height (full width on phones). */
  variant?: 'dialog' | 'drawer'
  /** The close button as a × in the top right corner (still named "Close …" for screen readers). */
  closeIcon?: boolean
  /** A short message: a narrower dialog. */
  narrow?: boolean
}

/**
 * Modal dialog used by the timeline and (later) the 3D game.
 * Native <dialog> + showModal(): the page behind becomes inert (focus can't leave), Esc closes it,
 * and focus returns to whatever opened it.
 */
export function Panel({ open, title, onClose, children, returnFocus, variant = 'dialog', closeIcon = false, narrow = false }: PanelProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      opener.current = document.activeElement as HTMLElement | null
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  const returnFocusRef = useRef(returnFocus)
  useEffect(() => {
    returnFocusRef.current = returnFocus
  })

  // Restore focus to the opener after closing (also when unmounted while open).
  useEffect(() => {
    if (open) return
    const el = opener.current
    opener.current = null
    if (el) (returnFocusRef.current?.() ?? el).focus()
  }, [open])

  return (
    <dialog
      ref={ref}
      className={['panel', variant === 'drawer' && 'panel-drawer', narrow && 'panel-narrow'].filter(Boolean).join(' ')}
      aria-labelledby={titleId}
      onClose={() => {
        // The browser can close a dialog without a cancelable `cancel` event (e.g. Chrome's close-watcher
        // rules). Keep React state in step so the dialog can be opened again.
        if (open) onClose()
      }}
      onCancel={(e) => {
        // Esc: let React state drive closing so focus restore runs.
        e.preventDefault()
        onClose()
      }}
    >
      <div className="panel-body">
        <div className="panel-header">
          <h2 id={titleId}>{title}</h2>
          {closeIcon ? (
            <button type="button" className="panel-close-icon" aria-label={`Close ${title}`} onClick={onClose}>
              <span aria-hidden="true">×</span>
            </button>
          ) : (
            <button type="button" className="button button-small" aria-label={`Close ${title}`} onClick={onClose}>
              Close
            </button>
          )}
        </div>
        {open && children}
      </div>
    </dialog>
  )
}
