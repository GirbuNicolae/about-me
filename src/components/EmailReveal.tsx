import { useEffect, useRef, useState } from 'react'
import { contact } from '../content.ts'

/**
 * Shows the email only after a click, so the address is never in the HTML that spam bots scrape.
 */
export function EmailReveal() {
  const [shown, setShown] = useState(false)
  const [status, setStatus] = useState('')
  const linkRef = useRef<HTMLAnchorElement>(null)
  const address = shown ? `${contact.email.user}@${contact.email.domain}` : ''

  const focusOnReveal = useRef(false)

  useEffect(() => {
    if (shown && focusOnReveal.current) linkRef.current?.focus()
  }, [shown])

  // A printed / saved-as-PDF CV must include the email, so reveal it before printing.
  useEffect(() => {
    const reveal = () => setShown(true)
    window.addEventListener('beforeprint', reveal)
    return () => window.removeEventListener('beforeprint', reveal)
  }, [])

  function announce(message: string) {
    // Clear first so a repeated message (second copy) is announced again.
    setStatus('')
    setTimeout(() => setStatus(message), 50)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(address)
      announce('Email copied to clipboard.')
    } catch {
      announce('Could not copy. Select the address and copy it manually.')
    }
  }

  return (
    <span className="email-reveal">
      {shown ? (
        <>
          <a ref={linkRef} href={`mailto:${address}`}>
            {address}
          </a>
          <button type="button" className="button button-small" onClick={copy}>
            Copy email
          </button>
        </>
      ) : (
        <button type="button" className="button" onClick={() => {
            focusOnReveal.current = true
            setShown(true)
          }}>
          Show email
        </button>
      )}
      <output aria-live="polite" className="visually-hidden">
        {status}
      </output>
    </span>
  )
}
