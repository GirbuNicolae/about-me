import { educationById, type JourneySegment, profile, segmentJobs } from '../content.ts'
import { formatRange } from '../lib/dates.ts'

/** A stop's dates: from its first role's start to its last role's end, or the school's years. */
export function stopDates(segment: JourneySegment): string | undefined {
  const jobs = segmentJobs(segment)
  if (jobs.length > 0) {
    const start = jobs.map((j) => j.start).sort()[0]
    const end = jobs.some((j) => !j.end) ? undefined : jobs.map((j) => j.end as string).sort().at(-1)
    return formatRange(start, end)
  }
  const school = segment.educationId ? educationById(segment.educationId) : undefined
  return school && `${school.start} – ${school.end}`
}

/** What you did there: the roles (oldest first), or the degree and field. */
export function stopRole(segment: JourneySegment): string | undefined {
  const jobs = segmentJobs(segment)
  if (jobs.length > 0) return [...jobs].sort((a, b) => a.start.localeCompare(b.start)).map((j) => j.role).join(', then ')
  const school = segment.educationId ? educationById(segment.educationId) : undefined
  return school && `${school.degree}, ${school.field}`
}

/** What a stop is, in one line under its name: the role and dates, or where he was born at the start. */
export function stopSummary(segment: JourneySegment): string | undefined {
  if (segment.kind === 'about') return `Born in ${profile.born.country} · ${profile.born.year} · ${profile.shortHeadline}`
  const role = stopRole(segment)
  const dates = stopDates(segment)
  return role && dates && `${role} · ${dates}`
}
