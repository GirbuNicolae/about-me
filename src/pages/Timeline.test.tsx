import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { checkpoints, education, journey, roadAhead } from '../content.ts'
import { axeViolations } from '../test/axe.ts'
import Timeline from './Timeline.tsx'

function renderTimeline() {
  return render(
    <MemoryRouter>
      <Timeline />
    </MemoryRouter>,
  )
}

describe('Timeline page', () => {
  it('has a section per country and a stop per checkpoint', () => {
    renderTimeline()
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent?.trim())).toEqual(
      journey.map((l) => expect.stringContaining(l.country)),
    )
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(checkpoints.length)
  })

  it('starts with the schools, with their degree and years', () => {
    renderTimeline()
    for (const entry of education) {
      const stop = checkpoints.find((c) => c.educationId === entry.id)!
      const card = screen.getByRole('heading', { level: 3, name: stop.label }).closest('li')!
      expect(card).toHaveTextContent(`${entry.start} – ${entry.end}`)
      expect(card).toHaveTextContent(`${entry.degree}, ${entry.field}`)
    }
  })

  it('ends with the closed road ahead, as in the 3D world', () => {
    renderTimeline()
    expect(screen.getByText(roadAhead.note)).toBeInTheDocument()
    expect(roadAhead.note).toContain(roadAhead.sign.toLowerCase())
  })

  it('says nothing about cars', () => {
    renderTimeline()
    expect(screen.queryByText(/\b(car|cars|ride|VW|Lexus|Hyundai|Renault)\b/i)).not.toBeInTheDocument()
  })

  it('opens the details of a stop inline, and links to the stop in 3D', async () => {
    const user = userEvent.setup()
    renderTimeline()
    const card = screen.getByRole('heading', { level: 3, name: 'Collibra' }).closest('li')!
    const details = card.querySelector('details')!
    expect(details.open).toBe(false)
    await user.click(within(card).getByText('Details'))
    expect(details.open).toBe(true)
    expect(within(card).getAllByRole('heading', { level: 4 })[0]).toHaveTextContent('Software Engineer')
    expect(within(card).getByRole('heading', { level: 4, name: 'Technologies' })).toBeInTheDocument()
    expect(within(card).getByRole('link', { name: 'See this stop in 3D: Collibra' })).toHaveAttribute('href', '/?stop=collibra')
  })

  it('has no accessibility violations, closed or open', async () => {
    const user = userEvent.setup()
    const { container } = renderTimeline()
    expect(await axeViolations(container)).toEqual([])
    for (const summary of screen.getAllByText('Details')) await user.click(summary)
    expect(await axeViolations(container)).toEqual([])
  })
})
