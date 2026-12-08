import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { chatStore, closeChat } from '../chat/store.ts'
import { contact, experience, profile } from '../content.ts'
import { SiteFooter } from '../components/SiteFooter.tsx'
import { axeViolations } from '../test/axe.ts'
import Cv from './Cv.tsx'

function renderCv() {
  return render(
    <MemoryRouter>
      <Cv />
    </MemoryRouter>,
  )
}

describe('CV page', () => {
  it('has one h1 with the name and sections in heading order', () => {
    renderCv()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: profile.name })).toBeInTheDocument()
    const h2s = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(h2s).toEqual(['Summary', 'Skills', 'Experience', 'Education', 'Languages & certifications'])
  })

  it('lists every role from content.ts', () => {
    renderCv()
    const roles = screen.getAllByRole('heading', { level: 3 })
    expect(roles).toHaveLength(experience.length)
    experience.forEach((job, i) => {
      expect(roles[i]).toHaveTextContent(job.role)
      expect(roles[i]).toHaveTextContent(job.company)
    })
  })

  it('shows the photo with alt text and the contact links, without the email in the HTML', () => {
    const { container } = renderCv()
    expect(screen.getByRole('img', { name: profile.photo.alt })).toBeInTheDocument()
    const contactList = screen.getByRole('list', { name: 'Contact' })
    expect(within(contactList).getByRole('link', { name: 'LinkedIn' })).toHaveAttribute('href', contact.linkedin)
    expect(container.innerHTML).not.toContain(`${contact.email.user}@${contact.email.domain}`)
  })

  it('shows the headline as tags', () => {
    renderCv()
    const tags = within(screen.getByRole('list', { name: 'Headline' })).getAllByRole('listitem')
    expect(tags.map((t) => t.textContent)).toEqual(profile.headline.split(' | '))
  })

  it('shows a bar with Print and Ask me once the header has scrolled away', async () => {
    let report: (entries: Partial<IntersectionObserverEntry>[]) => void = () => {}
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: typeof report) {
          report = callback
        }
        observe() {}
        disconnect() {}
      },
    )
    const user = userEvent.setup()
    const { container } = renderCv()
    expect(screen.getAllByRole('button', { name: 'Print / Save as PDF' })).toHaveLength(1)
    act(() => report([{ isIntersecting: false, boundingClientRect: { top: -200 } as DOMRect }]))
    expect(screen.getAllByRole('button', { name: 'Print / Save as PDF' })).toHaveLength(2)
    expect(await axeViolations(container)).toEqual([])
    await user.click(screen.getByRole('button', { name: 'Ask me' }))
    expect(chatStore.getState().open).toBe(true)
    act(() => closeChat())
    // Back at the top: the bar goes again.
    act(() => report([{ isIntersecting: true, boundingClientRect: { top: 100 } as DOMRect }]))
    expect(screen.getAllByRole('button', { name: 'Print / Save as PDF' })).toHaveLength(1)
    vi.unstubAllGlobals()
  })

  it('opens the print dialog once for /cv?print=1 (the footer\'s "Save the CV as PDF")', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    render(
      <MemoryRouter initialEntries={['/cv?print=1']}>
        <Cv />
      </MemoryRouter>,
    )
    await vi.waitFor(() => expect(print).toHaveBeenCalledTimes(1))
    renderCv()
    await new Promise((r) => setTimeout(r, 20))
    expect(print).toHaveBeenCalledTimes(1)
    print.mockRestore()
  })

  it('prints again when the footer button is used on the CV page itself', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    render(
      <MemoryRouter initialEntries={['/cv?print=1']}>
        <Cv />
        <SiteFooter />
      </MemoryRouter>,
    )
    await vi.waitFor(() => expect(print).toHaveBeenCalledTimes(1))
    await userEvent.click(screen.getByRole('link', { name: 'Save the CV as PDF' }))
    await vi.waitFor(() => expect(print).toHaveBeenCalledTimes(2))
    print.mockRestore()
  })

  it('marks the current role as Present', () => {
    renderCv()
    const current = experience.filter((j) => !j.end)
    expect(screen.getAllByText(/– Present/)).toHaveLength(current.length)
  })

  it('has no accessibility violations', async () => {
    const { container } = renderCv()
    expect(await axeViolations(container)).toEqual([])
  })
})
