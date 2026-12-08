import { Link } from 'react-router'
import { type JourneySegment, jobById, profile } from '../content.ts'
import { ContactLinks } from './ContactLinks.tsx'
import { JobEntry } from './JobEntry.tsx'

/** What a checkpoint shows: the about card, a job, or contact. Shared by the timeline and the 3D game. */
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
  if (segment.kind === 'contact') {
    return (
      <>
        <p>Thanks for coming along on the journey. The best ways to reach me:</p>
        <ContactLinks />
      </>
    )
  }
  const job = segment.jobId ? jobById(segment.jobId) : undefined
  if (!job) return null
  return <JobEntry job={job} headingLevel={headingLevel} />
}
