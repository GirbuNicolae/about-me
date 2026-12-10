import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { journey, jobById, profile } from '../content.ts'
import { formatRange } from '../lib/dates.ts'
import { axeViolations } from '../test/axe.ts'
import { StopPrompt } from './StopPrompt.tsx'

const segments = journey.flatMap((l) => l.segments)
const jobStop = segments.find((s) => s.jobId)!
const job = jobById(jobStop.jobId!)!

describe('StopPrompt', () => {
  it('shows the stop, the role and dates of its job, and goes in', async () => {
    const onOpen = vi.fn()
    const user = userEvent.setup()
    const { container } = render(<StopPrompt segment={jobStop} atKiosk={false} onOpen={onOpen} onAsk={vi.fn()} />)
    const text = screen.getByText(jobStop.label).closest('p')!
    expect(text).toHaveAttribute('aria-live', 'polite')
    expect(text).toHaveTextContent(job.role)
    expect(text).toHaveTextContent(formatRange(job.start, job.end))
    expect(await axeViolations(container)).toEqual([])
    await user.click(screen.getByRole('button', { name: `Go in: ${jobStop.label}` }))
    expect(onOpen).toHaveBeenCalledWith(jobStop.id)
  })

  it('at a school, shows the degree and years', () => {
    const school = segments.find((s) => s.kind === 'education')!
    render(<StopPrompt segment={school} atKiosk={false} onOpen={vi.fn()} onAsk={vi.fn()} />)
    expect(screen.getByText(school.label).closest('p')).toHaveTextContent(/Informatics · \d{4} – \d{4}/)
  })

  it('at the start stop, shows the short headline', () => {
    const start = segments.find((s) => s.kind === 'about')!
    render(<StopPrompt segment={start} atKiosk={false} onOpen={vi.fn()} onAsk={vi.fn()} />)
    expect(screen.getByText(start.label).closest('p')).toHaveTextContent(profile.shortHeadline)
  })

  it('at the kiosk, offers the chat', async () => {
    const onAsk = vi.fn()
    const user = userEvent.setup()
    const { container } = render(<StopPrompt segment={undefined} atKiosk onOpen={vi.fn()} onAsk={onAsk} />)
    expect(screen.getByText(/Anything about/)).toHaveTextContent(profile.name)
    expect(await axeViolations(container)).toEqual([])
    await user.click(screen.getByRole('button', { name: 'Ask' }))
    expect(onAsk).toHaveBeenCalled()
  })

  it('keeps an empty live region when there is nothing to say', () => {
    const { container } = render(<StopPrompt segment={undefined} atKiosk={false} onOpen={vi.fn()} onAsk={vi.fn()} />)
    expect(container.querySelector('[aria-live]')).toBeEmptyDOMElement()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('beside a parked car, floats just its keys (decoration: the Controls list says the same)', async () => {
    const { container } = render(<StopPrompt segment={undefined} atKiosk={false} atCar onOpen={vi.fn()} onAsk={vi.fn()} />)
    const pill = container.querySelector('.play-pill')!
    expect(pill).not.toHaveAttribute('hidden')
    expect(pill).toHaveAttribute('aria-hidden', 'true')
    expect(pill).toHaveClass('play-pill-keys')
    expect(pill).toHaveTextContent('Enter / E')
    expect(await axeViolations(container)).toEqual([])
  })

  it('shows no keys hint away from a car', () => {
    const { container } = render(<StopPrompt segment={undefined} atKiosk={false} onOpen={vi.fn()} onAsk={vi.fn()} />)
    expect(container.querySelector('.play-pill')).toHaveAttribute('hidden')
  })
})
