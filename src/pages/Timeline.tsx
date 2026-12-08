import { useState } from 'react'
import { CheckpointDetails } from '../components/CheckpointDetails.tsx'
import { Panel } from '../components/Panel.tsx'
import { vehicleName } from '../components/vehicleName.ts'
import { checkpoints, type JourneySegment, jobById, journey, vehicles } from '../content.ts'
import { formatRange } from '../lib/dates.ts'
import { usePageTitle } from '../lib/usePageTitle.ts'
import '../timeline.css'

const flags: Record<string, string> = { Moldova: '🇲🇩', Romania: '🇷🇴', Belgium: '🇧🇪' }

/** Checkpoint ids where the vehicle differs from the previous stop. */
const newRideIds = new Set(checkpoints.filter((c, i) => i > 0 && c.vehicle !== checkpoints[i - 1].vehicle).map((c) => c.id))

export default function Timeline() {
  usePageTitle('Career timeline')
  const [openSegment, setOpenSegment] = useState<JourneySegment | null>(null)

  return (
    <div className="timeline">
      <h1>Career timeline</h1>
      <p className="timeline-intro">
        My career as a road trip: every stop on the way, and the car I was driving at the time. (The 3D version of this trip is coming soon.)
      </p>

      {journey.map((leg) => (
        <section key={leg.country} className="timeline-leg" aria-labelledby={`leg-${leg.country}`}>
          <h2 id={`leg-${leg.country}`}>
            <span aria-hidden="true">{flags[leg.country]} </span>
            {leg.country}
          </h2>
          <ol className="timeline-stops" role="list">
            {leg.segments.map((segment) => {
              const job = segment.jobId ? jobById(segment.jobId) : undefined
              const newRide = newRideIds.has(segment.id)
              return (
                <li key={segment.id} className="timeline-stop">
                  <h3>{segment.label}</h3>
                  {job && (
                    <p className="timeline-meta">
                      {job.role} · {formatRange(job.start, job.end)}
                    </p>
                  )}
                  <p className="timeline-ride">
                    {newRide ? <strong>New ride: </strong> : 'Ride: '}
                    {vehicleName(vehicles[segment.vehicle])}
                  </p>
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
