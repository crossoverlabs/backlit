/**
 * The keys that a number input refuses on top of the key filter of Base UI
 * `NumberField`.
 *
 * Base UI refuses each key that is not part of a number. It lets the decimal
 * mark of the locale through, such as "." in en-US and "," in de-DE, also when
 * the format allows no fraction digits. The number input then refuses the
 * decimal mark, so that it takes only whole numbers.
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

  /**
   * If the input lets Base UI handle `key`, the `key` of a keyboard event.
   * It gives `false` for a key that the input refuses.
   */
  allows(key: string): boolean {
    return this.#decimalMark === undefined || key !== this.#decimalMark
  }
}
