import { Link } from 'react-router'
import { educationById, type JourneySegment, profile, segmentJobs, segmentTech } from '../content.ts'
import { ContactLinks } from './ContactLinks.tsx'
import { JobEntry } from './JobEntry.tsx'

/** What a checkpoint shows: the about card, a job, a school, or contact. Shared by the timeline and the 3D game. */
export function CheckpointDetails({ segment, headingLevel }: { segment: JourneySegment; headingLevel?: 'h3' | 'h4' }) {
  if (segment.kind === 'about') {
    return (
      <>
        <p>
          Born in {profile.born.country}, in {profile.born.year}: every journey starts somewhere.
        </p>
        <p>{profile.about}</p>
        <p>
          <Link to="/cv">Read the full CV</Link>
        </p>
      </>
    )
  }
  if (segment.kind === 'contact') {
    return (
      <>
        <p>Thanks for coming along on the journey. The best ways to reach me:</p>
        <ContactLinks />
      </>
    )
  }
  if (segment.kind === 'education') {
    const school = segment.educationId ? educationById(segment.educationId) : undefined
    if (!school) return null
    const H = headingLevel ?? 'h3'
    return (
      <>
        <H className="job-title">
          {school.degree} <span className="job-company">· {school.school}</span>
        </H>
        <p className="job-meta">
          {school.field} · {school.start} – {school.end}
        </p>
      </>
    )
  }
  const jobs = segmentJobs(segment)
  if (jobs.length === 0) return null
  const tech = segmentTech(segment)
  const H = headingLevel ?? 'h3'
  return (
    <>
      {jobs.map((job) => (
        <JobEntry key={job.id} job={job} headingLevel={headingLevel} />
      ))}
      {tech.length > 0 && (
        <>
          <H className="job-title tech-title">Technologies</H>
          <dl className="tech-list">
            {tech.map((t) => (
              <div key={t.name}>
                <dt>{t.name}</dt>
                <dd>{t.note}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </>
  )
}
