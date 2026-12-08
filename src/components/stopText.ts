import { type JourneySegment, jobById, profile } from '../content.ts'
import { formatRange } from '../lib/dates.ts'

/** What a stop is, in one line under its name: the job's role and dates, or the headline at the start. */
export function stopSummary(segment: JourneySegment): string | undefined {
  if (segment.kind === 'about') return profile.shortHeadline
  const job = segment.jobId ? jobById(segment.jobId) : undefined
  return job && `${job.role} · ${formatRange(job.start, job.end)}`
}
