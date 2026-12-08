import { profile } from '../content.ts'
import { ContactLinks } from './ContactLinks.tsx'

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <h2 className="site-footer-title">Get in touch</h2>
      <ContactLinks label="Contact links" />
      <p>
        © {__BUILD_DATE__.slice(0, 4)} {profile.name} · {profile.location}
      </p>
    </footer>
  )
}
