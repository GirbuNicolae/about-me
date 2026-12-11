import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { checkpoints, jobById, segmentNotes, segmentTech } from '../content.ts'
import { axeViolations } from '../test/axe.ts'
import { InsideCard } from './InsideCard.tsx'

const jobStop = checkpoints.find((c) => c.jobId)!
const job = jobById(jobStop.jobId!)!

const aboutStop = checkpoints.find((c) => c.kind === 'about')!

function renderCard(onLeave = vi.fn(), segment = jobStop, read = 0) {
  return render(
    <MemoryRouter>
      <InsideCard segment={segment} place={segment === jobStop ? job.company : '1997'} read={read} onLeave={onLeave} />
    </MemoryRouter>,
  )
}

describe('InsideCard', () => {
  it("shows the stop's details as a region (not a dialog), leaving focus in the game", async () => {
    const { container } = renderCard()
    const card = screen.getByRole('region', { name: jobStop.label })
    expect(within(card).getByRole('heading', { level: 2, name: jobStop.label })).not.toHaveFocus()
    expect(card).toHaveTextContent(`Inside ${jobStop.label}. Walk to the glowing spots with the arrow keys`)
    expect(card).toHaveTextContent(job.role)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('is short: the role and dates, not the highlights, which stand round the room (all of them a click away)', async () => {
    const user = userEvent.setup()
    const { container } = renderCard(vi.fn(), jobStop, 2)
    const card = screen.getByRole('region', { name: jobStop.label })
    const all = within(card).getByText('Read everything here').closest('details')!
    expect(all).not.toHaveAttribute('open')
    const spots = Math.min(segmentNotes(jobStop).length + segmentTech(jobStop).length, 15)
    expect(card).toHaveTextContent(`Read 2 of ${spots}`)
    expect(card).toHaveTextContent(`${segmentNotes(jobStop).length} highlights`)
    // The highlights are only in the closed "Read everything here", one click away.
    await user.click(within(card).getByText('Read everything here'))
    expect(all).toHaveAttribute('open')
    expect(within(all).getByText(job.highlights[0])).toBeVisible()
    expect(within(card).getByRole('link', { name: 'Full CV' })).toHaveAttribute('href', '/cv')
    expect(await axeViolations(container)).toEqual([])
  })

  it('at home: where it starts and the headline; the about text a line at a time round the room', async () => {
    const { container } = renderCard(vi.fn(), aboutStop)
    const card = screen.getByRole('region', { name: aboutStop.label })
    expect(card).toHaveTextContent('Born in Moldova, in 1997')
    // The title already says 1997, so the line over it doesn't repeat it.
    expect(within(card).getByText('Inside', { exact: true })).toBeInTheDocument()
    expect(card).toHaveTextContent(`${segmentNotes(aboutStop).length} lines about me`)
    expect(await axeViolations(container)).toEqual([])
  })

  it('leaves with the button or Esc', async () => {
    const onLeave = vi.fn()
    const user = userEvent.setup()
    renderCard(onLeave)
    await user.click(screen.getByRole('heading', { level: 2 }))
    await user.keyboard('{Escape}')
    expect(onLeave).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', { name: 'Leave the building' }))
    expect(onLeave).toHaveBeenCalledTimes(2)
  })
})
