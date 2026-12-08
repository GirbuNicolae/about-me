import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { axeViolations } from '../test/axe.ts'
import { FullscreenButton } from './FullscreenButton.tsx'

function setFullscreen(enabled: boolean, element: Element | null = null) {
  Object.defineProperty(document, 'fullscreenEnabled', { value: enabled, configurable: true })
  Object.defineProperty(document, 'fullscreenElement', { value: element, configurable: true })
}

afterEach(() => {
  Reflect.deleteProperty(document, 'fullscreenEnabled')
  Reflect.deleteProperty(document, 'fullscreenElement')
})

describe('FullscreenButton', () => {
  it('renders nothing where full screen is not supported', () => {
    setFullscreen(false)
    const { container } = render(<FullscreenButton target={document.body} />)
    expect(container).toBeEmptyDOMElement()
  })

  it('enters and leaves full screen for its target', async () => {
    setFullscreen(true)
    const target = document.createElement('div')
    document.body.append(target)
    target.requestFullscreen = vi.fn(() => Promise.resolve())
    document.exitFullscreen = vi.fn(() => Promise.resolve())
    const user = userEvent.setup()
    const { container } = render(<FullscreenButton target={target} />)

    await user.click(screen.getByRole('button', { name: 'Full screen' }))
    expect(target.requestFullscreen).toHaveBeenCalledOnce()
    expect(await axeViolations(container)).toEqual([])

    setFullscreen(true, target)
    act(() => void document.dispatchEvent(new Event('fullscreenchange')))
    await user.click(screen.getByRole('button', { name: 'Exit full screen' }))
    expect(document.exitFullscreen).toHaveBeenCalledOnce()
    target.remove()
  })
})
