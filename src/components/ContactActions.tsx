import { Link } from 'react-router'
import { openChat } from '../chat/store.ts'
import { contact, profile } from '../content.ts'
import { EmailReveal } from './EmailReveal.tsx'

/** The ways to get in touch, as buttons (email, LinkedIn, the chat, the CV as a PDF, GitHub), and the copyright line. */
export function ContactActions() {
  return (
    <>
      <ul className="footer-actions" aria-label="Contact links" role="list">
        <li>
          <EmailReveal />
        </li>
        <li>
          <a className="button button-outline" href={contact.linkedin}>
            LinkedIn
          </a>
        </li>
        <li>
          <button type="button" className="button button-outline" aria-haspopup="dialog" onClick={openChat}>
            Ask me
          </button>
        </li>
        <li>
          {/* The CV page opens the print dialog, where "Save as PDF" makes the file. */}
          <Link className="button button-outline" to="/cv?print=1">
            Save the CV as PDF
          </Link>
        </li>
        <li>
          <a href={contact.github}>GitHub</a>
        </li>
      </ul>
      <p>
        © {__BUILD_DATE__.slice(0, 4)} {profile.name} · {profile.location}
      </p>
    </>
  )
}
