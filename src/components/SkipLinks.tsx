import { Link } from 'react-router'

/** First focusable elements on every page; visible only when focused. */
export function SkipLinks() {
  return (
    <div className="skip-links">
      <Link className="skip-link" to="/cv">
        Skip to CV
      </Link>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
    </div>
  )
}
