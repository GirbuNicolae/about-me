import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { setSound, soundOn } from '../lib/sound.ts'
import { axeViolations } from '../test/axe.ts'
import { SoundPrompt } from './SoundPrompt.tsx'

afterEach(() => {
  setSound(false)
  localStorage.clear()
  sessionStorage.clear()
})

describe('SoundPrompt', () => {
  it('suggests turning the sound on, and its button does', async () => {
    const { container } = render(<SoundPrompt />)
    const dialog = screen.getByRole('dialog', { name: 'Sound' })
    expect(dialog).toHaveTextContent('For the best experience, turn the sound on. You can always turn it off from the bottom of the screen.')
    expect(await axeViolations(container)).toEqual([])
    await userEvent.click(screen.getByRole('button', { name: 'Turn the sound on' }))
    expect(soundOn()).toBe(true)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('closes with the × (or Esc) and is not shown again this visit', async () => {
    const { unmount } = render(<SoundPrompt />)
    await userEvent.click(screen.getByRole('button', { name: 'Close Sound' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(soundOn()).toBe(false)
    unmount()
    render(<SoundPrompt />)
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('is not shown when sound is already on', () => {
    setSound(true)
    render(<SoundPrompt />)
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
