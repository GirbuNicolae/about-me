import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { contact, experience, profile } from '../content.ts'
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
    expect(h2s).toEqual(['Summary', 'Experience', 'Education', 'Skills', 'Languages & certifications'])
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
