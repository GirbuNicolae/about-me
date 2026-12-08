import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { openChat } from '../chat/store.ts'
import { ContactLinks } from '../components/ContactLinks.tsx'
import { JobEntry } from '../components/JobEntry.tsx'
import { certifications, education, experience, languages, profile, skills } from '../content.ts'
import { usePageTitle } from '../lib/usePageTitle.ts'
import '../cv.css'

/** The headline's parts ("Senior Frontend Engineer | React & TypeScript | …"), shown as tags. */
const headlineParts = profile.headline.split(' | ').map((part) => part.trim())

/** True once `target` has scrolled out of view (false where IntersectionObserver is missing). */
function useScrolledPast(target: React.RefObject<HTMLElement | null>) {
  const [past, setPast] = useState(false)
  useEffect(() => {
    const el = target.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setPast(!entry.isIntersecting && entry.boundingClientRect.top < 0))
    observer.observe(el)
    return () => observer.disconnect()
  }, [target])
  return past
}

export default function Cv() {
  usePageTitle('CV')
  const header = useRef<HTMLElement>(null)
  const pastHeader = useScrolledPast(header)

  // /cv?print=1 ("Save the CV as PDF" in the footer): open the print dialog once, when the fonts are in, and drop the
  // parameter so a reload doesn't open it again.
  const [params, setParams] = useSearchParams()
  const printRequested = params.get('print') === '1'
  const printed = useRef(false)
  useEffect(() => {
    if (!printRequested) {
      printed.current = false // ready for the next request (the footer button on this page)
      return
    }
    if (printed.current) return
    printed.current = true
    setParams({}, { replace: true })
    void (document.fonts?.ready ?? Promise.resolve()).then(() => window.print())
  }, [printRequested, setParams])
  return (
    <article className="cv" aria-labelledby="cv-name">
      <div className="cv-actions">
        <button type="button" className="button" onClick={() => window.print()}>
          Print / Save as PDF
        </button>
      </div>

      {/* Once the header (with its Print button) has scrolled away, a slim bar keeps the actions at hand. It takes
          no room in the page (drawn over it), so showing it never moves the header back into view. */}
      <div className="cv-sticky" hidden={!pastHeader}>
        <div className="cv-sticky-bar">
          <span className="cv-sticky-name" aria-hidden="true">
            {profile.name}
          </span>
          <button type="button" className="button button-small" onClick={() => window.print()}>
            Print / Save as PDF
          </button>
          <button type="button" className="button button-small" aria-haspopup="dialog" onClick={openChat}>
            Ask me
          </button>
        </div>
      </div>

      <header className="cv-header" ref={header}>
        <img
          className="cv-photo"
          src={`${import.meta.env.BASE_URL}${profile.photo.src}`}
          alt={profile.photo.alt}
          width={profile.photo.width}
          height={profile.photo.height}
        />
        <div>
          <h1 id="cv-name">{profile.name}</h1>
          <ul className="cv-headline" aria-label="Headline" role="list">
            {headlineParts.map((part) => (
              <li key={part}>{part}</li>
            ))}
          </ul>
          <p>{profile.location}</p>
          <ContactLinks className="cv-contact" />
        </div>
      </header>

      <section aria-labelledby="cv-summary">
        <h2 id="cv-summary">Summary</h2>
        <p>{profile.about}</p>
      </section>

      <section aria-labelledby="cv-skills">
        <h2 id="cv-skills">Skills</h2>
        <ul className="cv-tags" aria-label="Top skills" role="list">
          {skills.top.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        <ul className="cv-tags" aria-label="Technologies" role="list">
          {skills.stack.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="cv-experience">
        <h2 id="cv-experience">Experience</h2>
        <ol className="cv-jobs" role="list">
          {experience.map((job) => (
            <li key={job.id} className="cv-job">
              <JobEntry job={job} />
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="cv-education">
        <h2 id="cv-education">Education</h2>
        <ul className="cv-plain">
          {education.map((e) => (
            <li key={e.school}>
              <strong>{e.school}</strong>: {e.degree}, {e.field} ({e.start}–{e.end})
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="cv-more">
        <h2 id="cv-more">Languages &amp; certifications</h2>
        <ul className="cv-plain">
          {languages.map((l) => (
            <li key={l.name}>
              {l.name} ({l.level})
            </li>
          ))}
          {certifications.map((c) => (
            <li key={c}>Certification: {c}</li>
          ))}
        </ul>
      </section>
    </article>
  )
}
