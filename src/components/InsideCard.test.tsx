import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { checkpoints, jobById } from '../content.ts'
import { axeViolations } from '../test/axe.ts'
import { InsideCard } from './InsideCard.tsx'

const jobStop = checkpoints.find((c) => c.jobId)!
const job = jobById(jobStop.jobId!)!

function renderCard(onLeave = vi.fn()) {
  return render(
    <MemoryRouter>
      <InsideCard segment={jobStop} place={job.company} onLeave={onLeave} />
    </MemoryRouter>,
  )
}

describe('InsideCard', () => {
  it("shows the stop's details as a region (not a dialog), focused on its heading", async () => {
    const { container } = renderCard()
    const card = screen.getByRole('region', { name: jobStop.label })
    expect(within(card).getByRole('heading', { level: 2, name: jobStop.label })).toHaveFocus()
    expect(card).toHaveTextContent(`Inside: ${job.company}`)
    expect(card).toHaveTextContent(job.role)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('leaves with the button or Esc', async () => {
    const onLeave = vi.fn()
    const user = userEvent.setup()
    renderCard(onLeave)
    await user.keyboard('{Escape}')
    expect(onLeave).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', { name: 'Leave the building' }))
    expect(onLeave).toHaveBeenCalledTimes(2)
  })
})
