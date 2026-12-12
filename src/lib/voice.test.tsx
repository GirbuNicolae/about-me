import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { checkpoints, speech } from '../content.ts'
import { SpeechCaption } from '../components/SpeechCaption.tsx'
import { axeViolations } from '../test/axe.ts'
import { setSound } from './sound.ts'
import { hush, readingTime, resetVoice, say, sayOnce, speechUrl } from './voice.ts'

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockReturnValue()
})
afterEach(() => {
  resetVoice()
  setSound(false)
  localStorage.clear()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('spoken lines', () => {
  it('every stop has a line, and so do the intro, the car and the kiosk', () => {
    for (const c of checkpoints) expect(c.speech.length, c.id).toBeGreaterThan(20)
    for (const line of Object.values(speech)) expect(line.length).toBeGreaterThan(20)
  })

  it('the car line names no car (rule 5)', () => {
    expect(speech.car).not.toMatch(/polo|jetta|megane|mégane|lexus|tucson|hyundai|renault|vw|volkswagen|car\b/i)
  })

  it('every line has its recording', () => {
    for (const key of [...checkpoints.map((c) => c.id), ...Object.keys(speech)]) expect(speechUrl(key), key).toBeDefined()
  })

  it('requests no file for a line that has no recording', () => {
    expect(speechUrl('no-such-line')).toBeUndefined()
  })

  it('says nothing with Sound off', () => {
    render(<SpeechCaption />)
    act(() => say('intro', speech.intro))
    expect(screen.queryByTestId('speech-caption')).toBeNull()
  })

  it('shows the line as a caption while it plays, once per visit, then hides it', async () => {
    setSound(true)
    const { container } = render(<SpeechCaption />)
    act(() => sayOnce('start', checkpoints[0].speech))
    expect(screen.getByTestId('speech-caption')).toHaveTextContent(checkpoints[0].speech)
    expect(screen.getByTestId('speech-caption')).toHaveAttribute('aria-hidden', 'true')
    vi.useRealTimers()
    expect(await axeViolations(container)).toEqual([])
    vi.useFakeTimers()
    act(() => hush('start'))
    expect(screen.queryByTestId('speech-caption')).toBeNull()
    act(() => sayOnce('start', checkpoints[0].speech))
    expect(screen.queryByTestId('speech-caption')).toBeNull()
  })

  it('a new line replaces the one playing; hushing another key leaves it', () => {
    setSound(true)
    render(<SpeechCaption />)
    act(() => say('car', speech.car))
    act(() => say('kiosk', speech.kiosk))
    expect(screen.getByTestId('speech-caption')).toHaveTextContent(speech.kiosk)
    act(() => hush('car'))
    expect(screen.getByTestId('speech-caption')).toHaveTextContent(speech.kiosk)
    act(() => vi.advanceTimersByTime(readingTime(speech.kiosk) + 10))
    expect(screen.queryByTestId('speech-caption')).toBeNull()
  })
})
