import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import App from './App.tsx'
import { profile } from './content.ts'
import { pagePaths } from './routes.ts'
import { axeViolations } from './test/axe.ts'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('App', () => {
  it.each(pagePaths)('renders %s with exactly one h1 and no axe violations', async (path) => {
    const { container } = renderAt(path)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(await axeViolations(container)).toEqual([])
  })

  it('makes "Skip to CV" the first focusable element, then "Skip to main content"', async () => {
    const user = userEvent.setup()
    renderAt('/')
    await user.tab()
    expect(screen.getByRole('link', { name: 'Skip to CV' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute('href', '#main')
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveFocus()
  })

  it('makes "Skip to CV" jump to the content when already on the CV', () => {
    renderAt('/cv')
    expect(screen.getByRole('link', { name: 'Skip to CV' })).toHaveAttribute('href', '#main')
  })

  it('does not move focus on the first render', () => {
    renderAt('/')
    expect(document.body).toHaveFocus()
  })

  it('marks the current page in the main navigation', () => {
    renderAt('/timeline')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getByRole('link', { name: 'Career timeline' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current')
  })

  it('moves focus to the new h1 and updates the title after navigating', async () => {
    const user = userEvent.setup()
    renderAt('/')
    expect(document.title).toBe(`${profile.name}: About me`)
    await user.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'CV' }))
    const h1 = screen.getByRole('heading', { level: 1, name: profile.name })
    await waitFor(() => expect(h1).toHaveFocus())
    expect(document.title).toBe(`CV · ${profile.name}`)
  })

  it('offers the timeline and the CV from the home page', () => {
    renderAt('/')
    const start = screen.getByRole('region', { name: 'Where would you like to start?' })
    expect(within(start).getByRole('link', { name: /Career timeline/ })).toHaveAttribute('href', '/timeline')
    expect(within(start).getByRole('link', { name: /CV/ })).toHaveAttribute('href', '/cv')
  })

  it('has contact links in the footer', () => {
    renderAt('/')
    const footer = screen.getByRole('contentinfo')
    expect(within(footer).getByRole('button', { name: 'Show email' })).toBeInTheDocument()
    expect(within(footer).getByRole('link', { name: 'LinkedIn' })).toBeInTheDocument()
  })

  it('shows a not-found page for unknown routes', async () => {
    const { container } = renderAt('/nope')
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })
})
