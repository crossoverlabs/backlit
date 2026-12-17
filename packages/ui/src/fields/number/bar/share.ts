/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * Calculate the percentage of the maximum for a bar. A missing or nonpositive
 * maximum leaves the bar empty and hides the percentage.
 */
export class Share {
  #value: number
  #max: number | undefined

  constructor(value: number, max: number | undefined) {
    this.#value = value
    this.#max = max
  }

  /** Use zero for a missing maximum so the meter stays empty. */
  toMeter(): { value: number; max: number } {
    return { value: this.#value, max: this.#max ?? 0 }
  }

  /**
   * Format the percentage as a whole number in the browser locale. Values can
   * exceed 100%. Return `undefined` if the maximum is missing or nonpositive.
   */
  percentage(): string | undefined {
    if (this.#max === undefined || this.#max <= 0) {
      return undefined
    }

    return new Intl.NumberFormat(undefined, {
      style: 'percent',
      maximumFractionDigits: 0,
    }).format(this.#value / this.#max)
  }
}
