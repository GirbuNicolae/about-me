import { describe, expect, it } from 'vitest'
import { checkpoints } from '../../content.ts'
import { outfitFor, outfitLook } from './outfit.ts'

const base = { topColour: '#000000', bottomColour: '#000000', shoesColour: '#000000' } as const

describe('outfits', () => {
  it('every step of the journey has an outfit, and they change along the way', () => {
    for (const c of checkpoints) expect(c.outfit.topColour).toMatch(/^#[0-9a-f]{6}$/i)
    expect(new Set(checkpoints.map((c) => c.outfit.top)).size).toBe(4)
  })

  it('gives each top its own garment parts', () => {
    const look = (top: 'tshirt' | 'hoodie' | 'polo' | 'shirt') =>
      outfitLook({ ...base, top, bottom: 'jeans', shoes: 'trainers' })
    expect(look('tshirt')).toMatchObject({ sleeves: 'short', hood: false, collar: false, placket: 'none' })
    expect(look('hoodie')).toMatchObject({ sleeves: 'long', hood: true, collar: false, placket: 'none' })
    expect(look('polo')).toMatchObject({ sleeves: 'short', hood: false, collar: true, placket: 'short' })
    expect(look('shirt')).toMatchObject({ sleeves: 'long', hood: false, collar: true, placket: 'full' })
  })

  it('wears a belt with chinos, and dark soles on shoes', () => {
    const smart = outfitLook({ ...base, top: 'shirt', bottom: 'chinos', shoes: 'shoes' })
    const casual = outfitLook({ ...base, top: 'tshirt', bottom: 'jeans', shoes: 'trainers' })
    expect(smart.belt).toBe(true)
    expect(casual.belt).toBe(false)
    expect(smart.soleColour).not.toBe(casual.soleColour)
  })

  it('finds a step outfit by id, with the first step as the fallback', () => {
    expect(outfitFor('amdaris').top).toBe('shirt')
    expect(outfitFor('cfb').top).toBe('hoodie')
    // A backpack at the college and the academy, and only there.
    expect(outfitFor('cfb').backpack).toBeTruthy()
    expect(outfitFor('ase').backpack).toBeTruthy()
    expect(outfitFor('start').backpack).toBeUndefined()
    expect(outfitFor('planeo').backpack).toBeUndefined()
    expect(outfitFor(null)).toBe(checkpoints[0].outfit)
  })
})
