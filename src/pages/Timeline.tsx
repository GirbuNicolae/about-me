import { useState } from 'react'
import { CheckpointDetails } from '../components/CheckpointDetails.tsx'
import { Panel } from '../components/Panel.tsx'
import { type JourneySegment, jobById, journey } from '../content.ts'
import { formatRange } from '../lib/dates.ts'
import { usePageTitle } from '../lib/usePageTitle.ts'
import '../timeline.css'

export default function Timeline() {
  usePageTitle('Career timeline')
  const [openSegment, setOpenSegment] = useState<JourneySegment | null>(null)

  return (
    <div className="timeline">
      <h1>Career timeline</h1>
      <p className="timeline-intro">
        My career as a road trip: every stop on the way, country by country. (The same trip in 3D is on the home page.)
      </p>

      {journey.map((leg) => (
        <section key={leg.country} className="timeline-leg" aria-labelledby={`leg-${leg.country}`}>
          <h2 id={`leg-${leg.country}`}>
            <span aria-hidden="true">{leg.flag} </span>
            {leg.country}
          </h2>
          <ol className="timeline-stops" role="list">
            {leg.segments.map((segment) => {
              const job = segment.jobId ? jobById(segment.jobId) : undefined
              return (
                <li key={segment.id} className="timeline-stop">
                  <h3>{segment.label}</h3>
                  {job && (
                    <p className="timeline-meta">
                      {job.role} · {formatRange(job.start, job.end)}
                    </p>
                  )}
                  <button
                    type="button"
                    className="button button-small"
                    aria-label={`Details: ${segment.label}`}
                    onClick={() => setOpenSegment(segment)}
                  >
                    Details
                  </button>
                </li>
              )
            })}
          </ol>
        </section>
      ))}

      <Panel open={openSegment !== null} title={openSegment?.label ?? ''} onClose={() => setOpenSegment(null)}>
        {openSegment && <CheckpointDetails segment={openSegment} />}
      </Panel>
    </div>
  )
}
