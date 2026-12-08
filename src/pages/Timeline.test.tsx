import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { checkpoints, journey } from '../content.ts'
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

  it('says nothing about cars', () => {
    renderTimeline()
    expect(screen.queryByText(/\b(car|cars|ride|VW|Lexus|Hyundai|Renault)\b/i)).not.toBeInTheDocument()
  })

  it('opens a stop in a dialog and returns focus to its button on close', async () => {
    const user = userEvent.setup()
    renderTimeline()
    const button = screen.getByRole('button', { name: 'Details: Collibra' })
    await user.click(button)
    const dialog = screen.getByRole('dialog', { name: 'Collibra' })
    expect(within(dialog).getByRole('heading', { level: 3 })).toHaveTextContent('Software Engineer')
    await user.click(within(dialog).getByRole('button', { name: 'Close Collibra' }))
    expect(button).toHaveFocus()
  })

  it('has no accessibility violations, closed or open', async () => {
    const user = userEvent.setup()
    const { container } = renderTimeline()
    expect(await axeViolations(container)).toEqual([])
    await user.click(screen.getByRole('button', { name: 'Details: Finish: contact' }))
    expect(await axeViolations(container)).toEqual([])
  })
})
