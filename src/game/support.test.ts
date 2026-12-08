import { afterEach, describe, expect, it, vi } from 'vitest'
import { canRun3D, prefersReducedMotion } from './support.ts'

afterEach(() => {
  vi.restoreAllMocks()
  Reflect.deleteProperty(navigator, 'connection')
})

describe('canRun3D', () => {
  it('says no without WebGL', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    expect(canRun3D()).toEqual({ ok: false, reason: 'no-webgl' })
  })

  it('says yes with WebGL, and releases the probe context', () => {
    const loseContext = vi.fn()
    const gl = { getExtension: (name: string) => (name === 'WEBGL_lose_context' ? { loseContext } : null) }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(gl as unknown as RenderingContext)
    expect(canRun3D()).toEqual({ ok: true })
    expect(loseContext).toHaveBeenCalledOnce()
  })

  it('respects Data Saver', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as RenderingContext)
    Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true })
    expect(canRun3D()).toEqual({ ok: false, reason: 'save-data' })
  })
})

describe('prefersReducedMotion', () => {
  it('reads the media query', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce') }) as MediaQueryList)
    expect(prefersReducedMotion()).toBe(true)
    vi.unstubAllGlobals()
  })
})
