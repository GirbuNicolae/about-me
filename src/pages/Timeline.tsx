import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { CheckpointDetails } from '../components/CheckpointDetails.tsx'
import { jobById, journey } from '../content.ts'
import { formatRange } from '../lib/dates.ts'
import { usePageTitle } from '../lib/usePageTitle.ts'
import '../timeline.css'

export default function Timeline() {
  usePageTitle('Career timeline')

  return (
    <div className="timeline">
      <h1>Career timeline</h1>
      <p className="timeline-intro">
        My career as a road trip: every stop on the way, country by country. (The same trip in 3D is on the home page.)
      </p>

      {journey.map((leg) => (
        <section
          key={leg.country}
          className="timeline-leg"
          aria-labelledby={`leg-${leg.country}`}
          style={
            {
              '--flag-a': leg.flagColours[0],
              '--flag-b': leg.flagColours[1],
              '--flag-c': leg.flagColours[2],
            } as CSSProperties
          }
        >
          <h2 id={`leg-${leg.country}`}>
            <span aria-hidden="true">{leg.flag} </span>
            {leg.country}
          </h2>
          <ol className="timeline-stops" role="list">
            {leg.segments.map((segment) => {
              const job = segment.jobId ? jobById(segment.jobId) : undefined
              return (
                <li key={segment.id} className="timeline-card">
                  {job && <p className="timeline-date">{formatRange(job.start, job.end)}</p>}
                  <div className="timeline-body">
                    <h3>{segment.label}</h3>
                    {job && <p className="timeline-meta">{job.role}</p>}
                    <details className="timeline-details">
                      <summary aria-label={`Details: ${segment.label}`}>Details</summary>
                      <div className="timeline-details-body">
                        <CheckpointDetails segment={segment} headingLevel="h4" />
                      </div>
                    </details>
                    {/* Named with the stop, starting with the visible text (so voice control finds it too). */}
                    <Link
                      className="timeline-3d"
                      aria-label={`See this stop in 3D: ${segment.label}`}
                      to={{ pathname: '/', search: `?stop=${encodeURIComponent(segment.id)}` }}
                    >
                      See this stop in 3D
                    </Link>
                  </div>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
    </div>
  )
}
