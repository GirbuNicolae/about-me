import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { checkpoints, educationById, jobById, profile } from '../content.ts'
import { axeViolations } from '../test/axe.ts'
import { CheckpointDetails } from './CheckpointDetails.tsx'

function renderDetails(id: string) {
  const segment = checkpoints.find((c) => c.id === id)!
  return render(
    <MemoryRouter>
      <CheckpointDetails segment={segment} />
    </MemoryRouter>,
  )
}

describe('CheckpointDetails', () => {
  it.each(checkpoints.map((c) => c.id))('renders %s without axe violations', async (id) => {
    const { container } = renderDetails(id)
    expect(container).not.toBeEmptyDOMElement()
    expect(await axeViolations(container)).toEqual([])
  })

  it('shows the about text at the start', () => {
    renderDetails('start')
    expect(screen.getByText(profile.about)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Read the full CV' })).toHaveAttribute('href', '/cv')
  })

  it('shows the job for a job checkpoint, and nothing about cars', () => {
    renderDetails('amdaris')
    const job = jobById('amdaris')!
    expect(screen.getAllByRole('heading', { level: 3 })[0]).toHaveTextContent(job.role)
    expect(screen.queryByText(/Lexus|car/i)).not.toBeInTheDocument()
  })

  it('shows contact options at the finish', () => {
    renderDetails('finish')
    expect(screen.getByRole('button', { name: 'Show email' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'LinkedIn' })).toBeInTheDocument()
  })
})

describe('CheckpointDetails at a school', () => {
  it('shows the degree, school, field and years', () => {
    const school = checkpoints.find((c) => c.kind === 'education')!
    const entry = educationById(school.educationId!)!
    renderDetails(school.id)
    expect(screen.getByRole('heading', { name: `${entry.degree} · ${entry.school}` })).toBeInTheDocument()
    expect(screen.getByText(`${entry.field} · ${entry.start} – ${entry.end}`)).toBeInTheDocument()
  })
})
