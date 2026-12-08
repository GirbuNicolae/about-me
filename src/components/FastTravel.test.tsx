import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { journey } from '../content.ts'
import { axeViolations } from '../test/axe.ts'
import { FastTravel } from './FastTravel.tsx'

const segments = journey[0].segments

describe('FastTravel', () => {
  it('lists every stop, marks the current one and travels to the chosen one', async () => {
    const onTravel = vi.fn()
    const user = userEvent.setup()
    const { container } = render(<FastTravel segments={segments} current={segments[0].id} onTravel={onTravel} />)
    await user.click(screen.getByRole('button', { name: 'Fast travel' }))
    const dialog = screen.getByRole('dialog', { name: 'Fast travel' })
    expect(within(dialog).getAllByRole('listitem')).toHaveLength(segments.length)
    expect(within(dialog).getByRole('button', { name: new RegExp(segments[0].label) })).toHaveAttribute(
      'aria-current',
      'location',
    )
    expect(await axeViolations(container)).toEqual([])

    await user.click(within(dialog).getByRole('button', { name: segments[2].label }))
    expect(onTravel).toHaveBeenCalledWith(segments[2].id)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
