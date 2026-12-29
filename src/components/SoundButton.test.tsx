import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { setSound } from '../lib/sound.ts'
import { axeViolations } from '../test/axe.ts'
import { SoundButton } from './SoundButton.tsx'

afterEach(() => {
  setSound(false)
  localStorage.clear()
})

describe('SoundButton', () => {
  it('is off by default, turns the sound on and off, and remembers it', async () => {
    const { container } = render(<SoundButton />)
    const button = screen.getByRole('button', { name: 'Sound' })
    expect(button).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(button)
    expect(button).toHaveAttribute('aria-pressed', 'true')
    expect(localStorage.getItem('sound')).toBe('on')
    expect(await axeViolations(container)).toEqual([])
    await userEvent.click(button)
    expect(button).toHaveAttribute('aria-pressed', 'false')
  })
})
