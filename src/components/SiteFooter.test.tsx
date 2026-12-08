import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { chatStore, closeChat } from '../chat/store.ts'
import { contact } from '../content.ts'
import { axeViolations } from '../test/axe.ts'
import { SiteFooter } from './SiteFooter.tsx'

const renderFooter = () =>
  render(
    <MemoryRouter>
      <SiteFooter />
    </MemoryRouter>,
  )

describe('SiteFooter', () => {
  afterEach(() => act(() => closeChat()))

  it('offers every way to get in touch as buttons, with no axe violations', async () => {
    const { container } = renderFooter()
    const list = screen.getByRole('list', { name: 'Contact links' })
    expect(within(list).getByRole('button', { name: 'Show email' })).toBeInTheDocument()
    expect(within(list).getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', contact.linkedin)
    expect(within(list).getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', contact.github)
    expect(within(list).getByRole('link', { name: 'Save the CV as PDF' })).toHaveAttribute('href', '/cv?print=1')
    expect(await axeViolations(container)).toEqual([])
  })

  it('opens the chat from Ask me', async () => {
    const user = userEvent.setup()
    renderFooter()
    await user.click(screen.getByRole('button', { name: 'Ask me' }))
    expect(chatStore.getState().open).toBe(true)
  })
})
