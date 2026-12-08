import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { contact } from '../content.ts'
import { axeViolations } from '../test/axe.ts'
import { EmailReveal } from './EmailReveal.tsx'

const address = `${contact.email.user}@${contact.email.domain}`

describe('EmailReveal', () => {
  it('does not put the address in the page until asked', async () => {
    const { container } = render(<EmailReveal />)
    expect(container.innerHTML).not.toContain(address)
    expect(await axeViolations(container)).toEqual([])
  })

  it('reveals a mailto link and focuses it', async () => {
    const user = userEvent.setup()
    const { container } = render(<EmailReveal />)
    await user.click(screen.getByRole('button', { name: 'Show email' }))
    const link = screen.getByRole('link', { name: address })
    expect(link).toHaveAttribute('href', `mailto:${address}`)
    expect(link).toHaveFocus()
    expect(await axeViolations(container)).toEqual([])
  })

  it('copies the address and announces it', async () => {
    const user = userEvent.setup()
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
    render(<EmailReveal />)
    await user.click(screen.getByRole('button', { name: 'Show email' }))
    await user.click(screen.getByRole('button', { name: 'Copy email' }))
    expect(writeText).toHaveBeenCalledWith(address)
    expect(screen.getByRole('status')).toHaveTextContent('Email copied to clipboard.')
  })
})
