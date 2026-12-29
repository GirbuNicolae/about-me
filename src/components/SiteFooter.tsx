import { ContactActions } from './ContactActions.tsx'

/**
 * Every page ends with the ways to get in touch. (On the game's page it is hidden, which doesn't scroll: the same
 * links are in its Info dialog.)
 */
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <h2 className="site-footer-title">Get in touch</h2>
      <ContactActions />
    </footer>
  )
}
