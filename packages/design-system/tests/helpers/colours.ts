/**
 * Return the colour as the browser computes it.
 * Compare computed colours because the browser may format `color-mix(...)`
 * differently from the stylesheet.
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
