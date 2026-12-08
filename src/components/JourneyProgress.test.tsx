import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { playableLegs, playableSegments } from '../game/levels/built.ts'
import { buildWorld } from '../game/levels/layout.ts'
import { gameStore, resetGame } from '../game/store.ts'
import { axeViolations } from '../test/axe.ts'
import { JourneyProgress } from './JourneyProgress.tsx'

const level = buildWorld(playableLegs)

describe('JourneyProgress', () => {
  afterEach(() => resetGame())

  it('has a button per stop, marks the current one and travels on click', async () => {
    const onTravel = vi.fn()
    const user = userEvent.setup()
    const { container } = render(
      <JourneyProgress level={level} segments={playableSegments} current={playableSegments[1].id} onTravel={onTravel} />,
    )
    const nav = screen.getByRole('navigation', { name: 'Journey' })
    const buttons = within(nav).getAllByRole('button')
    expect(buttons).toHaveLength(playableSegments.length)
    expect(buttons[0]).toHaveAccessibleName(`${playableSegments[0].label} (${level.stops[0].country})`)
    expect(buttons[1]).toHaveAttribute('aria-current', 'step')
    expect(buttons.filter((b) => b.hasAttribute('aria-current'))).toHaveLength(1)
    expect(await axeViolations(container)).toEqual([])
    await user.click(buttons[3])
    expect(onTravel).toHaveBeenCalledWith(playableSegments[3].id)
  })

  it('moves the marker with the player', () => {
    const { container } = render(
      <JourneyProgress level={level} segments={playableSegments} current={null} onTravel={vi.fn()} />,
    )
    const marker = container.querySelector<HTMLElement>('.journey-marker')!
    act(() => gameStore.setState({ player: [level.stops[0].x, 1, 0] }))
    expect(marker.style.left).toBe('0%')
    act(() => gameStore.setState({ player: [level.stops.at(-1)!.x, 1, 0] }))
    expect(marker.style.left).toBe('100%')
  })
})
