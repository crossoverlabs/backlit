/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/** An optional fixed number of decimal places. */
export class FractionDigits {
  #count: number | undefined

  constructor(count: number | undefined) {
    this.#count = count
  }

  /**
   * Set both fraction digit limits to the same count. If no count is specified,
   * use the caller’s default formatting options.
   */
  toFormat(defaultFormatOptions: Intl.NumberFormatOptions = {}): Intl.NumberFormatOptions {
    if (this.#count === undefined) {
      return defaultFormatOptions
    }

    return { minimumFractionDigits: this.#count, maximumFractionDigits: this.#count }
  }
}
