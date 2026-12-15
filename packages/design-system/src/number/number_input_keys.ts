/**
 * The keys that a number input refuses on top of the key filter of Base UI
 * `NumberField`.
 *
 * Base UI refuses each key that is not part of a number. It lets two keys
 * through that the number input refuses:
 *
 * - The decimal mark of the locale, such as "." in en-US and "," in de-DE,
 *   when the format allows no fraction digits. The input then takes only
 *   whole numbers.
 * - The minus sign, when `min` is 0 or more. The input then takes no
 *   negative number.
 */
export class NumberInputKeys {
  #decimalMark: string | undefined
  #refusesMinus: boolean

  constructor(
    format: Intl.NumberFormatOptions | undefined,
    locale: Intl.LocalesArgument | undefined,
    min: number | undefined
  ) {
    this.#decimalMark =
      format?.maximumFractionDigits === 0
        ? new Intl.NumberFormat(locale).formatToParts(1.5).find((part) => part.type === 'decimal')
            ?.value
        : undefined
    this.#refusesMinus = min !== undefined && min >= 0
  }

  /**
   * If the input lets Base UI handle `key`, the `key` of a keyboard event.
   * It gives `false` for a key that the input refuses.
   */
  allows(key: string): boolean {
    if (this.#decimalMark !== undefined && key === this.#decimalMark) {
      return false
    }
    if (this.#refusesMinus && key === '-') {
      return false
    }
    return true
  }
}
