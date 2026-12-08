import { Link } from 'react-router'
import { EmailReveal } from '../components/EmailReveal.tsx'
import { certifications, contact, education, experience, languages, profile, skills } from '../content.ts'
import { formatMonth, safeDuration } from '../lib/dates.ts'
import '../cv.css'

export default function Cv() {
  return (
    <article className="cv" aria-labelledby="cv-name">
      <nav className="cv-actions" aria-label="CV actions">
        <Link to="/">← Back to home</Link>
        <button type="button" className="button" onClick={() => window.print()}>
          Print / Save as PDF
        </button>
      </nav>

      <header className="cv-header">
        <img
          className="cv-photo"
          src={`${import.meta.env.BASE_URL}${profile.photo.src}`}
          alt={profile.photo.alt}
          width={profile.photo.width}
          height={profile.photo.height}
        />
        <div>
          <h1 id="cv-name">{profile.name}</h1>
          <p className="cv-headline">{profile.headline}</p>
          <p>{profile.location}</p>
          <ul className="cv-contact" aria-label="Contact" role="list">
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
        </div>
      </header>

      <section aria-labelledby="cv-summary">
        <h2 id="cv-summary">Summary</h2>
        <p>{profile.about}</p>
      </section>

      <section aria-labelledby="cv-experience">
        <h2 id="cv-experience">Experience</h2>
        <ol className="cv-jobs" role="list">
          {experience.map((job) => (
            <li key={job.id} className="cv-job">
              <h3>
                {job.role} <span className="cv-company">· {job.company}</span>
              </h3>
              <p className="cv-meta">
                <time dateTime={job.start}>{formatMonth(job.start)}</time>
                {' – '}
                {job.end ? <time dateTime={job.end}>{formatMonth(job.end)}</time> : 'Present'}
                {[safeDuration(job.start, job.end), job.location].filter(Boolean).map((part) => ` · ${part}`)}
              </p>
              <ul>
                {job.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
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
