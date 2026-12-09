import { checkpoints, type Outfit } from '../../content.ts'

/** Which garment parts the walking figure shows for an outfit (pure: tested without three). */
export interface OutfitLook {
  /** Short sleeves end above the elbow (bare forearms); long ones reach the wrist. */
  sleeves: 'short' | 'long'
  /** Hoodie: a hood behind the neck, a front pocket and drawstrings. */
  hood: boolean
  /** Polo and shirt: a turned-down collar. */
  collar: boolean
  /** Buttons down the front: a short strip (polo) or all the way (shirt). */
  placket: 'none' | 'short' | 'full'
  /** Chinos are worn with a belt. */
  belt: boolean
  /** The colour of the soles: light on trainers, dark on shoes. */
  soleColour: string
}

export function outfitLook(outfit: Outfit): OutfitLook {
  const { top } = outfit
  return {
    sleeves: top === 'hoodie' || top === 'shirt' ? 'long' : 'short',
    hood: top === 'hoodie',
    collar: top === 'polo' || top === 'shirt',
    placket: top === 'shirt' ? 'full' : top === 'polo' ? 'short' : 'none',
    belt: outfit.bottom === 'chinos',
    soleColour: outfit.shoes === 'trainers' ? '#d9d9d3' : '#141110',
  }
}

/** The outfit worn at a journey step (segment id); the first step's for an unknown id. */
export function outfitFor(segmentId: string | null | undefined): Outfit {
  return (checkpoints.find((c) => c.id === segmentId) ?? checkpoints[0]).outfit
}
