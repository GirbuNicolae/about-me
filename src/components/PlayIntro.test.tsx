import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { profile } from '../content.ts'
import { axeViolations } from '../test/axe.ts'
import { PlayIntro } from './PlayIntro.tsx'

const renderIntro = (collapsible = true) =>
  render(
    <MemoryRouter>
      <PlayIntro collapsible={collapsible} />
    </MemoryRouter>,
  )

describe('PlayIntro', () => {
  it('starts folded to the photo and name, and opens and closes with the Intro button', async () => {
    const user = userEvent.setup()
    const { container } = renderIntro()
    const toggle = screen.getByRole('button', { name: 'Intro' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('heading', { level: 1, name: profile.name })).toBeInTheDocument()
    expect(screen.getByText(profile.shortHeadline)).not.toBeVisible()
    expect(await axeViolations(container)).toEqual([])
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText(profile.shortHeadline)).toBeVisible()
    expect(await axeViolations(container)).toEqual([])
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  it('has no button when it cannot fold (no 3D game)', () => {
    renderIntro(false)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.getByText(profile.shortHeadline)).toBeVisible()
  })
})
