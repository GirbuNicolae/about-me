import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { rememberMoved } from '../lib/firstVisit.ts'
import { axeViolations } from '../test/axe.ts'
import { FirstVisitHint } from './FirstVisitHint.tsx'

describe('FirstVisitHint', () => {
  afterEach(() => localStorage.clear())

  it('says how to move (keys or joystick) until the first move', async () => {
    const { container, rerender } = render(<FirstVisitHint touch={false} moved={false} />)
    expect(screen.getByText(/to move/)).toHaveTextContent('Use ← → or A D to move')
    expect(await axeViolations(container)).toEqual([])
    rerender(<FirstVisitHint touch moved={false} />)
    expect(screen.getByText('Drag the joystick to move')).toBeInTheDocument()
    rerender(<FirstVisitHint touch moved />)
    expect(screen.queryByText(/to move/)).not.toBeInTheDocument()
  })

  it('is not shown again once the visitor has moved before', () => {
    rememberMoved()
    render(<FirstVisitHint touch={false} moved={false} />)
    expect(screen.queryByText(/to move/)).not.toBeInTheDocument()
  })
})
