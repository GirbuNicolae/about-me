import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axeViolations } from '../test/axe.ts'

const support = vi.hoisted(() => ({
  canRun3D: vi.fn(),
  prefersReducedMotion: vi.fn(),
}))
vi.mock('../game/support.ts', () => support)
// The real world needs WebGL; the page around it is what is tested here.
const world = vi.hoisted(() => ({ fail: false }))
vi.mock('../game/World.tsx', () => ({
  default: () => {
    if (world.fail) throw new Error('no world')
    return <div data-testid="world" />
  },
}))

const { default: Play } = await import('./Play.tsx')

function renderPlay() {
  return render(
    <MemoryRouter>
      <Play />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  support.canRun3D.mockReturnValue({ ok: true })
  support.prefersReducedMotion.mockReturnValue(false)
  world.fail = false
})

describe('Play page', () => {
  it('loads nothing heavy until Start is pressed', async () => {
    const { container } = renderPlay()
    expect(screen.queryByRole('application')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Start the road trip' })).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('loads the world inside a labelled game area that takes focus', async () => {
    const user = userEvent.setup()
    const { container } = renderPlay()
    await user.click(screen.getByRole('button', { name: 'Start the road trip' }))
    const area = screen.getByRole('application', { name: '3D road trip game' })
    expect(area).toHaveAttribute('tabindex', '0')
    expect(area).toHaveAccessibleDescription(/jump/)
    expect(await within(area).findByTestId('world')).toBeInTheDocument()
    expect(area).toHaveFocus()
    expect(await axeViolations(container)).toEqual([])
  })

  it('stops arrow keys and Space from scrolling the page while playing', async () => {
    const user = userEvent.setup()
    renderPlay()
    await user.click(screen.getByRole('button', { name: 'Start the road trip' }))
    const area = screen.getByRole('application', { name: '3D road trip game' })
    area.focus()
    const events: KeyboardEvent[] = []
    area.addEventListener('keydown', (e) => events.push(e))
    await user.keyboard('{ArrowRight}{ }{Tab}')
    expect(events.map((e) => [e.code, e.defaultPrevented])).toEqual([
      ['ArrowRight', true],
      ['Space', true],
      ['Tab', false],
    ])
  })

  it('falls back to the timeline and CV without WebGL', async () => {
    support.canRun3D.mockReturnValue({ ok: false, reason: 'no-webgl' })
    const { container } = renderPlay()
    expect(screen.queryByRole('application')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: "3D isn't available on this device or browser." })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'View the career timeline' })).toHaveAttribute('href', '/timeline')
    expect(screen.getByRole('link', { name: 'Read the CV' })).toHaveAttribute('href', '/cv')
    expect(await axeViolations(container)).toEqual([])
  })

  it('respects Data Saver', () => {
    support.canRun3D.mockReturnValue({ ok: false, reason: 'save-data' })
    renderPlay()
    expect(screen.getByRole('heading', { name: /Data saver is on/ })).toBeInTheDocument()
  })

  it('asks before playing when reduced motion is preferred', async () => {
    support.prefersReducedMotion.mockReturnValue(true)
    const user = userEvent.setup()
    const { container } = renderPlay()
    expect(screen.queryByRole('application')).not.toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
    await user.click(screen.getByRole('button', { name: 'Play anyway' }))
    // "Play anyway" starts the game and keeps keyboard focus in it, rather than dropping focus to <body>.
    const area = screen.getByRole('application', { name: '3D road trip game' })
    expect(await within(area).findByTestId('world')).toBeInTheDocument()
    expect(area).toHaveFocus()
  })

  it('replaces the whole game area with a focused fallback if the world fails', async () => {
    world.fail = true
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const user = userEvent.setup()
    const { container } = renderPlay()
    await user.click(screen.getByRole('button', { name: 'Start the road trip' }))
    const heading = await screen.findByRole('heading', { name: 'The 3D world could not be loaded.' })
    expect(screen.queryByRole('application')).not.toBeInTheDocument()
    expect(heading).toHaveFocus()
    expect(await axeViolations(container)).toEqual([])
    vi.restoreAllMocks()
  })

  it('lists the controls as text', () => {
    renderPlay()
    const controls = screen.getByRole('region', { name: 'Controls' })
    expect(within(controls).getAllByRole('listitem').length).toBeGreaterThanOrEqual(4)
  })
})
