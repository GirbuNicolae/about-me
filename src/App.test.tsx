import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import App from './App.tsx'
import { axeViolations } from './test/axe.ts'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('App', () => {
  it('shows the name as the page heading', () => {
    renderAt('/')
    expect(screen.getByRole('heading', { level: 1, name: 'Nicolae Girbu' })).toBeInTheDocument()
  })

  it('has no accessibility violations on the home page', async () => {
    const { container } = renderAt('/')
    expect(await axeViolations(container)).toEqual([])
  })

  it('links to the CV from the home page', () => {
    renderAt('/')
    expect(screen.getByRole('link', { name: 'View CV' })).toHaveAttribute('href', '/cv')
  })

  it('shows a not-found page for unknown routes', async () => {
    const { container } = renderAt('/nope')
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })
})
