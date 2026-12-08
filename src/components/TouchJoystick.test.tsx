import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { gameStore, resetGame } from '../game/store.ts'
import { axeViolations } from '../test/axe.ts'
import { TouchJoystick } from './TouchJoystick.tsx'

beforeEach(() => resetGame())

function setup() {
  const view = render(<TouchJoystick />)
  const stick = screen.getByTestId('joystick')
  // jsdom has no layout: a 120 px ring at (0, 0).
  stick.getBoundingClientRect = () => ({ left: 0, top: 0, width: 120, height: 120, right: 120, bottom: 120, x: 0, y: 0, toJSON: () => ({}) })
  return { ...view, stick }
}

describe('TouchJoystick', () => {
  it('steers while dragged and lets go when released', () => {
    const { stick } = setup()
    fireEvent.pointerDown(stick, { pointerId: 1, clientX: 60, clientY: 60 })
    fireEvent.pointerMove(stick, { pointerId: 1, clientX: 120, clientY: 60 })
    expect(gameStore.getState().stick).toEqual({ x: 1, z: 0 })
    // Another finger doesn't take over.
    fireEvent.pointerMove(stick, { pointerId: 2, clientX: 0, clientY: 60 })
    expect(gameStore.getState().stick.x).toBe(1)
    fireEvent.pointerUp(stick, { pointerId: 1 })
    expect(gameStore.getState().stick).toEqual({ x: 0, z: 0 })
  })

  it('is hidden from screen readers and has no axe violations', async () => {
    const { container, stick } = setup()
    expect(stick).toHaveAttribute('aria-hidden', 'true')
    expect(await axeViolations(container)).toEqual([])
  })
})
