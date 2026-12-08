import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { axeViolations } from '../test/axe.ts'
import { Panel } from './Panel.tsx'

function Harness() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open details
      </button>
      <Panel open={open} title="Amdaris" onClose={() => setOpen(false)}>
        <p>Panel content</p>
      </Panel>
    </>
  )
}

describe('Panel', () => {
  it('is closed and renders no content initially', () => {
    render(<Harness />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByText('Panel content')).not.toBeInTheDocument()
  })

  it('opens as a dialog labelled by its title, with no axe violations', async () => {
    const user = userEvent.setup()
    const { container } = render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Open details' }))
    const dialog = screen.getByRole('dialog', { name: 'Amdaris' })
    expect(dialog).toHaveAttribute('open')
    expect(screen.getByText('Panel content')).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('closes with the Close button and returns focus to the opener', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const opener = screen.getByRole('button', { name: 'Open details' })
    await user.click(opener)
    await user.click(screen.getByRole('button', { name: 'Close Amdaris' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
  })

  it('closes on Esc (the dialog cancel event)', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const opener = screen.getByRole('button', { name: 'Open details' })
    await user.click(opener)
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
  })
})

describe('Panel state sync', () => {
  it('can be reopened after the browser closes it without a cancel event', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Open details' }))
    // Simulate a native close (no cancel event), as Chrome's close watcher can do.
    ;(screen.getByRole('dialog') as HTMLDialogElement).close()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Open details' }))
    expect(screen.getByRole('dialog', { name: 'Amdaris' })).toBeInTheDocument()
  })
})
