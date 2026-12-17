/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

/**
 * A value against its `max`, as a bar shows it: 4200 of 10000 is 42%. A
 * `max` that is missing, 0 or less gives no share, so the bar stays empty and
 * has no percentage.
 */
export class Share {
  #value: number
  #max: number | undefined

  constructor(value: number, max: number | undefined) {
    this.#value = value
    this.#max = max
  }

  /**
   * The value and the total that the meter draws. A missing `max` is 0, so
   * the meter stays empty.
   */
  toMeter(): { value: number; max: number } {
    return { value: this.#value, max: this.#max ?? 0 }
  }

  /**
   * The share as a whole percentage in the locale of the browser, with no
   * limit: 4200 of 10000 is "42%", and 13100 of 12480 is "105%". It is
   * `undefined` when `max` is missing, 0 or less.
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
