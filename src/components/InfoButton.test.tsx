import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { axeViolations } from '../test/axe.ts'
import { BaseControls } from './BaseControls.tsx'
import { ContactActions } from './ContactActions.tsx'
import { InfoButton } from './InfoButton.tsx'

describe('InfoButton', () => {
  it('opens a dialog with every control and the ways to get in touch; the × closes it and focus returns (Esc is in the Panel tests)', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <MemoryRouter>
        <InfoButton />
      </MemoryRouter>,
    )
    const button = screen.getByRole('button', { name: 'Info' })
    await user.click(button)
    const dialog = screen.getByRole('dialog', { name: 'Info' })
    expect(within(dialog).getByRole('heading', { name: 'Controls' })).toBeInTheDocument()
    expect(within(dialog).getByRole('heading', { name: 'Get in touch' })).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Show email' })).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
    await user.click(within(dialog).getByRole('button', { name: 'Close Info' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(button).toHaveFocus()
  })
})

describe('BaseControls', () => {
  it('says the basic keys on keyboards, and the joystick on touch screens', async () => {
    const { container, rerender } = render(<BaseControls touch={false} />)
    expect(container.querySelector('#play-controls')).toHaveTextContent('← → move · ↑ ↓ step · E go in, drive, ask · Esc back · More in Info')
    expect(await axeViolations(container)).toEqual([])
    rerender(<BaseControls touch />)
    expect(container.querySelector('#play-controls')).toHaveTextContent(/Joystick: walk or drive/)
  })
})

describe('ContactActions', () => {
  it('lists the contact links', async () => {
    const { container } = render(
      <MemoryRouter>
        <ContactActions />
      </MemoryRouter>,
    )
    expect(screen.getByRole('list', { name: 'Contact links' })).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })
})
