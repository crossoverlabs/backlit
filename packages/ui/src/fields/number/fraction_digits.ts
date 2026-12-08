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

  /** The options of `Intl.NumberFormat` that fix the count, or `undefined` with no count. */
  toFormat(): Intl.NumberFormatOptions | undefined {
    if (this.#count === undefined) {
      return undefined
    }

    return { minimumFractionDigits: this.#count, maximumFractionDigits: this.#count }
  }
}
