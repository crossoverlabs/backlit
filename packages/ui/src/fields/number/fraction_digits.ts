/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/** The fixed count of fraction digits that `decimals` gives a number, or no count. */
export class FractionDigits {
  #count: number | undefined

  constructor(count: number | undefined) {
    this.#count = count
  }

  /**
   * The options of `Intl.NumberFormat` that fix the count. With no count, it
   * returns `otherwise`: the default of the format, such as
   * `{ maximumFractionDigits: 1 }` for a percentage, or no options.
   */
  toFormat(otherwise: Intl.NumberFormatOptions = {}): Intl.NumberFormatOptions {
    if (this.#count === undefined) {
      return otherwise
    }

    return { minimumFractionDigits: this.#count, maximumFractionDigits: this.#count }
  }
}
