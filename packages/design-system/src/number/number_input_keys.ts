/**
 * Reject the locale’s decimal separator for whole numbers. Base UI’s default
 * filter allows it even when the format has no decimal places.
 */
export class NumberInputKeys {
  #decimalMark: string | undefined

  constructor(
    format: Intl.NumberFormatOptions | undefined,
    locale: Intl.LocalesArgument | undefined
  ) {
    this.#decimalMark =
      format?.maximumFractionDigits === 0
        ? new Intl.NumberFormat(locale).formatToParts(1.5).find((part) => part.type === 'decimal')
            ?.value
        : undefined
  }

  /** Return true if Base UI should handle this key. */
  allows(key: string): boolean {
    return this.#decimalMark === undefined || key !== this.#decimalMark
  }
}
