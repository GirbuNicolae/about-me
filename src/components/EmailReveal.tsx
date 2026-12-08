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

  useEffect(() => {
    if (shown) linkRef.current?.focus()
  }, [shown])

  async function copy() {
    try {
      await navigator.clipboard.writeText(address)
      setStatus('Email copied to clipboard.')
    } catch {
      setStatus('Could not copy. Select the address and copy it manually.')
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
        <button type="button" className="button" onClick={() => setShown(true)}>
          Show email
        </button>
      )}
      <output aria-live="polite" className="visually-hidden">
        {status}
      </output>
    </span>
  )
}
