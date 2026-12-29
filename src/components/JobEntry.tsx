import type { Job } from '../content.ts'
import { formatMonth, safeDuration } from '../lib/dates.ts'

/**
 * One role: title, company, dates, location and highlights (or, `brief`, without the highlights: inside a building in the
 * game, where they stand round the room). Used by the CV, the checkpoint panels and the inside card.
 */
export function JobEntry({ job, headingLevel: H = 'h3', brief = false }: { job: Job; headingLevel?: 'h2' | 'h3' | 'h4'; brief?: boolean }) {
  return (
    <>
      <H className="job-title">
        {job.role} <span className="job-company">· {job.company}</span>
      </H>
      <p className="job-meta">
        <time dateTime={job.start}>{formatMonth(job.start)}</time>
        {' – '}
        {job.end ? <time dateTime={job.end}>{formatMonth(job.end)}</time> : 'Present'}
        {[safeDuration(job.start, job.end), job.location].filter(Boolean).map((part) => ` · ${part}`)}
      </p>
      {!brief && (
        <ul className="job-highlights">
          {job.highlights.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      )}
    </>
  )
}
