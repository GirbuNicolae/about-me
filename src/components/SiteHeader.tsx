import { Link, NavLink } from 'react-router'
import { profile } from '../content.ts'
import { AskButton } from './AskButton.tsx'
import { SkipLinks } from './SkipLinks.tsx'
import { ThemeToggle } from './ThemeToggle.tsx'

const links = [
  { to: '/', label: 'Home' },
  { to: '/timeline', label: 'Career timeline' },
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
      {/* Next to the name, so on phones it shares the first row and the links keep the second. */}
      <AskButton />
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
      <ThemeToggle />
    </header>
  )
}
