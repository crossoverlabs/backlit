/**
 * A number with the options of `Intl.NumberFormat`, in the locale of the
 * browser. It gives the full text of the number, and its short form, such as
 * "12.5K" for 12,480.
 *
 * The short form takes the options of `format`, with `notation: 'compact'`
 * and at most 1 fraction digit. The fraction digits of `format`, such as a
 * fixed count, apply only to the full text.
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
   * The short text, such as "12.5K". When the locale does not shorten the
   * value, it is the value with at most 1 fraction digit.
   */
  toCompactText(): string {
    return this.#toCompactParts()
      .map((part) => part.value)
      .join('')
  }

  /**
   * If the locale shortens the value. The locale decides: $12.50 has no
   * short form, and 12,480 has none in `de-DE`.
   */
  hasCompactForm(): boolean {
    return this.#toCompactParts().some((part) => part.type === 'compact')
  }

  /** The parts of the short form, from `formatToParts`. */
  #toCompactParts(): Intl.NumberFormatPart[] {
    const compact: Intl.NumberFormatOptions = { ...this.#format }
    delete compact.minimumFractionDigits
    return new Intl.NumberFormat(undefined, {
      ...compact,
      notation: 'compact',
      maximumFractionDigits: 1,
    }).formatToParts(this.#value)
  }
}
