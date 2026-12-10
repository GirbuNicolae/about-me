import { describe, expect, it } from 'vitest'
import { journey } from '../../content.ts'
import { FADE_TIME, interiorOrigin } from './interior.ts'
import { buildWorld } from './layout.ts'

const level = buildWorld(journey)

describe('the room', () => {
  it('is far from the road', () => {
    expect(interiorOrigin(level)[0]).toBeLessThan(level.road.fromX - 200)
  })

  it('is a quick fade away', () => {
    expect(FADE_TIME).toBeLessThanOrEqual(0.3)
  })
})
