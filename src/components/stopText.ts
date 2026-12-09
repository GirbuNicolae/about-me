import { educationById, type JourneySegment, jobById, profile } from '../content.ts'
import { formatRange } from '../lib/dates.ts'

/** A stop's dates: the job's months, or the school's years. */
export function stopDates(segment: JourneySegment): string | undefined {
  if (segment.kind === 'birth') return profile.born.year
  const job = segment.jobId ? jobById(segment.jobId) : undefined
  if (job) return formatRange(job.start, job.end)
  const school = segment.educationId ? educationById(segment.educationId) : undefined
  return school && `${school.start} – ${school.end}`
}

/** What you did there: the job's role, or the degree and field. */
export function stopRole(segment: JourneySegment): string | undefined {
  const job = segment.jobId ? jobById(segment.jobId) : undefined
  if (job) return job.role
  const school = segment.educationId ? educationById(segment.educationId) : undefined
  return school && `${school.degree}, ${school.field}`
}

/** What a stop is, in one line under its name: the role and dates, or the headline at the start. */
export function stopSummary(segment: JourneySegment): string | undefined {
  if (segment.kind === 'about') return profile.shortHeadline
  if (segment.kind === 'birth') return `Born in ${profile.born.country} · ${profile.born.year}`
  const role = stopRole(segment)
  const dates = stopDates(segment)
  return role && dates && `${role} · ${dates}`
}
