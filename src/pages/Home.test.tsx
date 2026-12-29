import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { profile } from '../content.ts'
import { playableSegments } from '../game/levels/built.ts'
import { arriveInside, enterBuilding, gameStore, leftBuilding, resetGame, travelTo } from '../game/store.ts'
import { ASK_KIOSK_ID, buildingSign } from '../game/levels/layout.ts'
import { chatStore, closeChat } from '../chat/store.ts'
import { axeViolations } from '../test/axe.ts'

const support = vi.hoisted(() => ({
  canRun3D: vi.fn(),
  prefersReducedMotion: vi.fn(),
  isTouchDevice: vi.fn(),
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

const { default: Home } = await import('./Home.tsx')

function renderHome() {
  return render(
    <MemoryRouter>
      <Home />
    </MemoryRouter>,
  )
}

const gameArea = () => screen.getByRole('application', { name: '3D road trip game' })
const [first, second] = playableSegments

beforeEach(() => {
  support.canRun3D.mockReturnValue({ ok: true })
  support.prefersReducedMotion.mockReturnValue(false)
  support.isTouchDevice.mockReturnValue(false)
  world.fail = false
  // The "turn the sound on" dialog has its own tests (SoundPrompt.test.tsx).
  sessionStorage.setItem('sound-asked', '1')
  resetGame()
  closeChat()
})

describe('Home (the 3D road trip)', () => {
  it('opens straight on the game, with focus in it', async () => {
    const { container } = renderHome()
    expect(screen.getByRole('heading', { level: 1, name: profile.name })).toBeInTheDocument()
    const area = gameArea()
    expect(area).toHaveAttribute('tabindex', '0')
    expect(area).toHaveAccessibleDescription(/move .* step .* go in, drive, ask/)
    expect(await within(area).findByTestId('world')).toBeInTheDocument()
    expect(area).toHaveFocus()
    expect(await axeViolations(container)).toEqual([])
  })

  it('links to the timeline and the CV for people who prefer reading (in the folded intro)', async () => {
    const user = userEvent.setup()
    renderHome()
    await user.click(screen.getByRole('button', { name: 'Intro' }))
    expect(screen.getByRole('link', { name: 'Career timeline' })).toHaveAttribute('href', '/timeline')
    expect(screen.getByRole('link', { name: 'CV' })).toHaveAttribute('href', '/cv')
  })

  it('stops arrow keys and Space from scrolling the page while playing', async () => {
    const user = userEvent.setup()
    renderHome()
    const area = gameArea()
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

  it('releases held game keys when the game loses focus', () => {
    renderHome()
    const area = gameArea()
    area.focus()
    const released: string[] = []
    area.addEventListener('keyup', (e) => released.push(e.code))
    area.blur()
    expect(released).toEqual(expect.arrayContaining(['ArrowRight', 'KeyD', 'Space']))
  })

  it('at a stop, the path to the door or Go in takes you into its building, where its details show beside the room', async () => {
    const user = userEvent.setup()
    const { container } = renderHome()
    const area = gameArea()
    expect(screen.queryByRole('button', { name: /^Go in/ })).not.toBeInTheDocument()

    act(() => gameStore.setState({ nearby: second.id }))
    expect(screen.getByText(second.label, { selector: 'strong' })).toBeInTheDocument()
    expect(screen.getByText(/Walk up the path to its door/)).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])

    // E/Enter is for the car, not the building.
    area.focus()
    await user.keyboard('{Enter}e')
    expect(gameStore.getState().inside).toBeNull()

    // Stepping onto the path to the door (the world calls this) starts going in: the prompt goes, and no dialog opens.
    act(() => enterBuilding(second.id))
    expect(screen.queryByText(second.label, { selector: 'strong' })).not.toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    // In the room: the card with the stop's details; focus stays in the game, so the arrow keys walk you around.
    act(() => arriveInside())
    const card = screen.getByRole('region', { name: second.label })
    expect(area).toHaveFocus()
    // The building's name is in the title already, so the line over it just says where you are.
    expect(card).toHaveTextContent(`Inside${second.label}`)
    expect(buildingSign(second)).not.toBe('')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])

    // Leave the building: back to the road, with focus in the game.
    await user.click(within(card).getByRole('button', { name: 'Leave the building' }))
    expect(gameStore.getState().inside?.phase).toBe('leaving')
    expect(screen.queryByRole('region', { name: second.label })).not.toBeInTheDocument()
    expect(area).toHaveFocus()
    act(() => leftBuilding())

    // Esc on the way in turns back.
    act(() => enterBuilding(second.id))
    area.focus()
    await user.keyboard('{Escape}')
    expect(gameStore.getState().inside?.phase).toBe('leaving')
    act(() => leftBuilding())

    // The Go in button is outside the game area (keys pressed on it never move the player); focus stays in the game.
    const goIn = screen.getByRole('button', { name: `Go in: ${second.label}` })
    expect(area).not.toContainElement(goIn)
    await user.click(goIn)
    expect(gameStore.getState().inside).toEqual({ segmentId: second.id, phase: 'entering' })
    expect(area).toHaveFocus()
  })

  it('E or Enter gets into the car you are beside, and out of it anywhere; Esc gets out too', async () => {
    const user = userEvent.setup()
    const { container } = renderHome()
    expect(container.querySelector('.play-pill-keys')).toBeNull()
    act(() => gameStore.setState({ nearCar: 'polo-2010' }))
    expect(container.querySelector('.play-pill-keys')).toHaveTextContent('Enter / E')
    act(() => gameStore.setState({ nearCar: null }))
    const area = gameArea()
    area.focus()
    act(() => gameStore.setState({ nearCar: 'polo-2010', nearby: second.id }))
    await user.keyboard('e')
    expect(gameStore.getState().vehicle).toBe('polo-2010')
    expect(gameStore.getState().inside).toBeNull()
    await user.keyboard('{Enter}')
    expect(gameStore.getState().vehicle).toBe('walk')
    act(() => gameStore.setState({ vehicle: 'polo-2010' }))
    await user.keyboard('{Escape}')
    expect(gameStore.getState().vehicle).toBe('walk')
  })

  it('Esc leaves the building from the toolbar too, but first closes an open dialog', async () => {
    const user = userEvent.setup()
    renderHome()
    act(() => {
      gameStore.setState({ nearby: second.id })
      enterBuilding(second.id)
      arriveInside()
    })
    const fastTravel = screen.getByRole('button', { name: 'Fast travel' })
    await user.click(fastTravel)
    expect(screen.getByRole('dialog', { name: 'Fast travel' })).toBeInTheDocument()
    // (jsdom doesn't close a dialog on Esc; the browser does, and the e2e tests cover it.)
    await user.keyboard('{Escape}')
    expect(gameStore.getState().inside?.phase).toBe('inside')
    await user.click(screen.getByRole('button', { name: 'Close Fast travel' }))
    fastTravel.focus()
    await user.keyboard('{Escape}')
    expect(gameStore.getState().inside?.phase).toBe('leaving')
  })

  it('fast travel from inside a building goes straight back out to the road', () => {
    renderHome()
    act(() => {
      gameStore.setState({ nearby: second.id })
      enterBuilding(second.id)
      arriveInside()
    })
    expect(screen.getByRole('region', { name: second.label })).toBeInTheDocument()
    act(() => travelTo(first.id))
    expect(gameStore.getState().inside).toBeNull()
    expect(screen.queryByRole('region', { name: second.label })).not.toBeInTheDocument()
  })

  it('ignores E and Enter away from checkpoints', async () => {
    const user = userEvent.setup()
    renderHome()
    gameArea().focus()
    await user.keyboard('{Enter}e{NumpadEnter}')
    expect(gameStore.getState().inside).toBeNull()
  })

  it('fast-travels to a checkpoint and puts focus back in the game', async () => {
    const user = userEvent.setup()
    const { container } = renderHome()
    act(() => gameStore.setState({ nearby: first.id }))
    await user.click(screen.getByRole('button', { name: 'Fast travel' }))
    const dialog = screen.getByRole('dialog', { name: 'Fast travel' })
    const stops = within(dialog).getAllByRole('button').filter((b) => b.closest('li'))
    expect(stops.map((b) => b.textContent)).toEqual(
      playableSegments.map((s) => (s.id === first.id ? `${s.label} (you are here)` : s.label)),
    )
    expect(within(dialog).getByRole('button', { name: new RegExp(first.label) })).toHaveAttribute('aria-current', 'location')
    expect(await axeViolations(container)).toEqual([])

    await user.click(within(dialog).getByRole('button', { name: second.label }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(gameStore.getState().travel).toEqual({ segmentId: second.id, seq: 1 })
    expect(gameArea()).toHaveFocus()
  })

  it('returns focus to the Fast travel button when closed without travelling', async () => {
    const user = userEvent.setup()
    renderHome()
    const button = screen.getByRole('button', { name: 'Fast travel' })
    await user.click(button)
    await user.keyboard('{Escape}')
    expect(button).toHaveFocus()
    expect(gameStore.getState().travel).toBeNull()
  })

  it('replaces the whole game with a focused fallback if the world fails', async () => {
    world.fail = true
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { container } = renderHome()
    const heading = await screen.findByRole('heading', { name: 'The 3D world could not be loaded.' })
    expect(screen.queryByRole('application')).not.toBeInTheDocument()
    expect(heading).toHaveFocus()
    expect(await axeViolations(container)).toEqual([])
    vi.restoreAllMocks()
  })

  it('falls back to the timeline and CV without WebGL', async () => {
    support.canRun3D.mockReturnValue({ ok: false, reason: 'no-webgl' })
    const { container } = renderHome()
    expect(screen.queryByRole('application')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: "3D isn't available on this device or browser." })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'View the career timeline' })).toHaveAttribute('href', '/timeline')
    expect(screen.getByRole('link', { name: 'Read the CV' })).toHaveAttribute('href', '/cv')
    expect(await axeViolations(container)).toEqual([])
  })

  it('respects Data Saver', () => {
    support.canRun3D.mockReturnValue({ ok: false, reason: 'save-data' })
    renderHome()
    expect(screen.getByRole('heading', { name: /Data saver is on/ })).toBeInTheDocument()
  })

  it('opens straight on the (calm) game when reduced motion is preferred', async () => {
    support.prefersReducedMotion.mockReturnValue(true)
    renderHome()
    expect(screen.queryByRole('button', { name: 'Play anyway' })).not.toBeInTheDocument()
    const area = gameArea()
    expect(await within(area).findByTestId('world')).toBeInTheDocument()
    expect(area).toHaveFocus()
  })

  it('shows no joystick without a touch screen', async () => {
    renderHome()
    expect(screen.queryByTestId('joystick')).not.toBeInTheDocument()
  })

  it('adds the joystick on a touch screen, and stays free of axe violations', async () => {
    support.isTouchDevice.mockReturnValue(true)
    const { container } = renderHome()
    await within(gameArea()).findByTestId('world')
    expect(screen.getByTestId('joystick')).toHaveAttribute('aria-hidden', 'true')
    expect(await axeViolations(container)).toEqual([])
  })

  it('shows the current country as text, updated at each border', async () => {
    renderHome()
    // (Wait for the world, so the "Loading" status is gone.)
    await within(gameArea()).findByTestId('world')
    expect(screen.getByRole('status')).toHaveTextContent('Moldova')
    act(() => gameStore.setState({ country: 'Romania' }))
    expect(screen.getByRole('status')).toHaveTextContent('Romania')
    expect(screen.queryByText(/Welcome to/)).not.toBeInTheDocument()
    // The car itself is only shown in the world: no text about it here.
    act(() => gameStore.setState({ vehicle: 'polo-2010' }))
    expect(screen.queryByText(/Polo/)).not.toBeInTheDocument()
  })

  it('starts at the stop named in ?stop= (links from the timeline), and ignores unknown ones', () => {
    render(
      <MemoryRouter initialEntries={[`/?stop=${second.id}`]}>
        <Home />
      </MemoryRouter>,
    )
    expect(gameStore.getState().travel?.segmentId).toBe(second.id)
    act(() => resetGame())
    render(
      <MemoryRouter initialEntries={['/?stop=nowhere']}>
        <Home />
      </MemoryRouter>,
    )
    expect(gameStore.getState().travel).toBeNull()
  })

  it('shows the basic controls under the journey, and every control and the contact links in Info', async () => {
    const user = userEvent.setup()
    const { container } = renderHome()
    expect(screen.getByText(/More in Info/)).toBeInTheDocument()
    // The page doesn't scroll while the game is on it.
    expect(document.documentElement).toHaveClass('play-locked')
    const info = screen.getByRole('button', { name: 'Info' })
    await user.click(info)
    const dialog = screen.getByRole('dialog', { name: 'Info' })
    const controls = within(dialog).getByRole('region', { name: 'Controls' })
    expect(within(controls).getAllByRole('listitem').length).toBeGreaterThanOrEqual(6)
    expect(within(dialog).getByRole('link', { name: 'LinkedIn' })).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
    await user.click(within(dialog).getByRole('button', { name: 'Close Info' }))
    expect(screen.queryByRole('dialog', { name: 'Info' })).toBeNull()
  })

  it('at the Ask me kiosk, says so and opens the chat with Enter or the Ask button', async () => {
    const user = userEvent.setup()
    const { container } = renderHome()
    await within(gameArea()).findByTestId('world')
    act(() => gameStore.setState({ nearby: ASK_KIOSK_ID }))
    expect(screen.getByText(/Anything about/).closest('p')).toHaveTextContent(`Ask me Anything about ${profile.name}.`)
    expect(screen.queryByRole('button', { name: /^Go in/ })).not.toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
    gameArea().focus()
    await user.keyboard('{Enter}')
    expect(chatStore.getState().open).toBe(true)
    act(() => closeChat())
    await user.click(screen.getByRole('button', { name: 'Ask' }))
    expect(chatStore.getState().open).toBe(true)
  })
})
