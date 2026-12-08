import { ContactLinks } from '../components/ContactLinks.tsx'
import { JobEntry } from '../components/JobEntry.tsx'
import { certifications, education, experience, languages, profile, skills } from '../content.ts'
import { usePageTitle } from '../lib/usePageTitle.ts'
import '../cv.css'

export default function Cv() {
  usePageTitle('CV')
  return (
    <article className="cv" aria-labelledby="cv-name">
      <div className="cv-actions">
        <button type="button" className="button" onClick={() => window.print()}>
          Print / Save as PDF
        </button>
      </div>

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
          <ContactLinks className="cv-contact" />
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
