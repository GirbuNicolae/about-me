import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { profile } from '../content.ts'
import { axeViolations } from '../test/axe.ts'
import { PlayIntro } from './PlayIntro.tsx'

const renderIntro = (collapseNow: boolean, collapsible = true) =>
  render(
    <MemoryRouter>
      <PlayIntro collapsible={collapsible} collapseNow={collapseNow} />
    </MemoryRouter>,
  )

describe('PlayIntro', () => {
  it('starts open, then folds to the name once the player sets off', async () => {
    const { container, rerender } = renderIntro(false)
    const toggle = screen.getByRole('button', { name: 'Intro' })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText(profile.shortHeadline)).toBeVisible()
    expect(await axeViolations(container)).toEqual([])

    rerender(
      <MemoryRouter>
        <PlayIntro collapsible collapseNow />
      </MemoryRouter>,
    )
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('heading', { level: 1, name: profile.name })).toBeInTheDocument()
    expect(screen.getByText(profile.shortHeadline)).not.toBeVisible()
    expect(await axeViolations(container)).toEqual([])
  })

  it('opens and closes with the Intro button', async () => {
    const user = userEvent.setup()
    renderIntro(true)
    const toggle = screen.getByRole('button', { name: 'Intro' })
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText(profile.shortHeadline)).toBeVisible()
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  it('has no button when it cannot fold (no 3D game)', () => {
    renderIntro(true, false)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByText(profile.shortHeadline)).toBeVisible()
  })
})
