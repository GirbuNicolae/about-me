import { useCaption } from '../lib/voice.ts'

/**
 * The line being spoken, as a caption over the game. Hidden from screen readers: the same facts are in the stop's
 * card, the building's card and the controls, so they would hear them twice.
 */
export function SpeechCaption() {
  const caption = useCaption()
  if (!caption) return null
  return (
    <p className="play-caption" aria-hidden="true" data-testid="speech-caption">
      {caption.text}
    </p>
  )
}
