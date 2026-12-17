/**
 * Format a number in the browser locale. The full value uses the supplied
 * precision. The compact value uses at most one decimal place, so 12,480
 * becomes "12.5K" in en-US.
 */
export class FormattedNumber {
  #value: number
  #format: Intl.NumberFormatOptions | undefined

  constructor(value: number, format?: Intl.NumberFormatOptions) {
    this.#value = value
    this.#format = format
  }

  /** The full text, such as "12,480". */
  toText(): string {
    return new Intl.NumberFormat(undefined, this.#format).format(this.#value)
  }

  /**
   * Return the compact text. If the locale has no abbreviation for the
   * value, this still rounds to at most one decimal place.
   */
  toCompactText(): string {
    return this.#toCompactParts()
      .map((part) => part.value)
      .join('')
  }

  /**
   * Check for a compact label such as "K". If there is none, the caller
   * can show the full value without losing precision.
   */
  hasCompactForm(): boolean {
    return this.#toCompactParts().some((part) => part.type === 'compact')
  }

  /** The parts of the short form, from `formatToParts`. */
  #toCompactParts(): Intl.NumberFormatPart[] {
    const compactOptions: Intl.NumberFormatOptions = { ...this.#format }
    delete compactOptions.minimumFractionDigits
    return new Intl.NumberFormat(undefined, {
      ...compactOptions,
      notation: 'compact',
      maximumFractionDigits: 1,
    }).formatToParts(this.#value)
  }
}
