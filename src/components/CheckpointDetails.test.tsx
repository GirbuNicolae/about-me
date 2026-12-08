import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { checkpoints, jobById, profile, vehicles } from '../content.ts'
import { axeViolations } from '../test/axe.ts'
import { CheckpointDetails } from './CheckpointDetails.tsx'
import { vehicleName } from './vehicleName.ts'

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

  it('shows the job and the car for a job checkpoint', () => {
    renderDetails('amdaris-lead')
    const job = jobById('amdaris')!
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(job.role)
    expect(screen.getByText(new RegExp(vehicleName(vehicles['ct200h-2012']).replace(/[()]/g, '\\$&')))).toBeInTheDocument()
  })

  it('shows contact options at the finish', () => {
    renderDetails('finish')
    expect(screen.getByRole('button', { name: 'Show email' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'LinkedIn' })).toBeInTheDocument()
  })
})

describe('vehicleName', () => {
  it('describes cars and walking', () => {
    expect(vehicleName(vehicles['polo-2010'])).toBe('VW Polo 2010 (grey hatchback, facelift)')
    expect(vehicleName(vehicles['tucson-2021'])).toBe('Hyundai Tucson 2021 (black SUV)')
    expect(vehicleName(vehicles.walk)).toBe('On foot')
  })
})
