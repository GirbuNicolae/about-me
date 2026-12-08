import { Link, NavLink } from 'react-router'
import { profile } from '../content.ts'
import { SkipLinks } from './SkipLinks.tsx'

const links = [
  { to: '/', label: 'Home' },
  { to: '/timeline', label: 'Career timeline' },
  { to: '/play', label: 'Play (3D)' },
  { to: '/cv', label: 'CV' },
]

export function SiteHeader() {
  return (
    <header className="site-header">
      {/* Inside the banner landmark so all content is in landmarks; still the first focusable elements. */}
      <SkipLinks />
      <Link className="site-name" to="/">
        {profile.name}
      </Link>
      <nav aria-label="Main">
        <ul className="site-nav" role="list">
          {links.map((l) => (
            <li key={l.to}>
              <NavLink to={l.to} end>
                {l.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
