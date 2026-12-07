/**
 * The colours of the Tailwind palette that the default tones use, as Tailwind
 * 4 declares them.
 */
export const palette = {
  'blue-400': 'oklch(70.7% 0.165 254.624)',
  'blue-500': 'oklch(62.3% 0.214 259.815)',
  'blue-600': 'oklch(54.6% 0.245 262.881)',
  'emerald-400': 'oklch(76.5% 0.177 163.223)',
  'emerald-500': 'oklch(69.6% 0.17 162.48)',
  'emerald-600': 'oklch(59.6% 0.145 163.225)',
  'amber-400': 'oklch(82.8% 0.189 84.429)',
  'amber-500': 'oklch(76.9% 0.188 70.08)',
  'amber-600': 'oklch(66.6% 0.179 58.318)',
  'rose-400': 'oklch(71.2% 0.194 13.428)',
  'rose-500': 'oklch(64.5% 0.246 16.439)',
  'rose-600': 'oklch(58.6% 0.253 17.585)',
} as const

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
