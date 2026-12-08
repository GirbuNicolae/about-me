import { Link } from 'react-router'
import { openChat } from '../chat/store.ts'
import { contact, profile } from '../content.ts'
import { EmailReveal } from './EmailReveal.tsx'

/** Every page ends with the ways to get in touch, as buttons: email, LinkedIn, the chat and the CV as a PDF. */
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <h2 className="site-footer-title">Get in touch</h2>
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
    </footer>
  )
}
