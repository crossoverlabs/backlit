/**
 * Gives the colour that the browser computes for a CSS colour. A colour such
 * as `color-mix(...)` computes to a different text than the text that the
 * stylesheet holds, so a test compares two computed colours.
 */
export function computedColour(value: string): string {
  const element = document.createElement('span')
  element.style.color = value
  document.body.append(element)
  const colour = getComputedStyle(element).color
  element.remove()
  return colour
}

/** Gives the computed colour of a fill of `value` at `percent`, 10% by default. */
export function computedFill(value: string, percent = 10): string {
  return computedColour(`color-mix(in oklab, ${value} ${percent}%, transparent)`)
}
