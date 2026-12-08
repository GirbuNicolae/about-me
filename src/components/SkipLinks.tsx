import { Link, useLocation } from 'react-router'

/** First focusable elements on every page; visible only when focused. */
export function SkipLinks() {
  const { pathname } = useLocation()
  return (
    <div className="skip-links">
      {pathname === '/cv' ? (
        // Already on the CV: skip to its content instead of "navigating" to the same page.
        <a className="skip-link" href="#main">
          Skip to CV
        </a>
      ) : (
        <Link className="skip-link" to="/cv">
          Skip to CV
        </Link>
      )}
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
    </div>
  )
}
