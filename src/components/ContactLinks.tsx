import { contact } from '../content.ts'
import { EmailReveal } from './EmailReveal.tsx'

/** Email (spam-protected), LinkedIn and GitHub, as a labelled list. */
export function ContactLinks({ className = 'contact-links', label = 'Contact' }: { className?: string; label?: string }) {
  return (
    <ul className={className} aria-label={label} role="list">
      <li>
        <EmailReveal />
      </li>
      <li>
        <a href={contact.linkedin}>LinkedIn</a>
      </li>
      <li>
        <a href={contact.github}>GitHub</a>
      </li>
    </ul>
  )
}
