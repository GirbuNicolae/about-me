// The small "E Go in" pill (HTML, outside the canvas) floats over the building or kiosk the player is at. The stop
// prompt registers the pill's element here; the 3D world (PromptAnchor.tsx) places it each frame. Kept free of three.js, so the page's
// first bundle can import it.

let element: HTMLElement | null = null

/** The pill's element, or null while it isn't mounted. */
export const promptElement = () => element

/** A ref callback for the pill's element. */
export function setPromptElement(el: HTMLElement | null) {
  element = el
}
