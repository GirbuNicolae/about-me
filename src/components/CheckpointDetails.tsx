import { Link } from 'react-router'
import { educationById, type JourneySegment, jobById, profile } from '../content.ts'
import { ContactLinks } from './ContactLinks.tsx'
import { JobEntry } from './JobEntry.tsx'

/** What a checkpoint shows: the about card, a job, a school, or contact. Shared by the timeline and the 3D game. */
export function CheckpointDetails({ segment, headingLevel }: { segment: JourneySegment; headingLevel?: 'h3' | 'h4' }) {
  if (segment.kind === 'about') {
    return (
      <>
        <p>{profile.about}</p>
        <p>
          <Link to="/cv">Read the full CV</Link>
        </p>
      </>
    )
  }
  if (segment.kind === 'birth') {
    return (
      <p>
        Every journey starts somewhere: this one in {profile.born.country}, in {profile.born.year}.
      </p>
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
  const job = segment.jobId ? jobById(segment.jobId) : undefined
  if (!job) return null
  return <JobEntry job={job} headingLevel={headingLevel} />
}
