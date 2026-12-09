import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { setTheme } from '../lib/theme.ts'
import { axeViolations } from '../test/axe.ts'
import { ThemeToggle } from './ThemeToggle.tsx'

afterEach(() => setTheme('light'))

describe('ThemeToggle', () => {
  it('switches the whole site between light and dark, and remembers it', async () => {
    setTheme('light')
    const { container } = render(<ThemeToggle />)
    const button = screen.getByRole('button', { name: 'Dark mode' })
    expect(button).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(button)
    expect(button).toHaveAttribute('aria-pressed', 'true')
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('theme')).toBe('dark')
    expect(await axeViolations(container)).toEqual([])
  })
})
