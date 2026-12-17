/*
 * @usebacklit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { NumberScale } from '../number_scale.ts'

/**
 * Multiplying 0.29 by 100 produces 28.999999999999996. Round to 15
 * significant digits in both directions, as Base UI 1.9.0 does for steps
 * (`number-field/utils/validate.mjs`). If the field specifies `decimals`,
 * keep two more decimal places in the ratio than in the percentage.
 */
export class PercentScale implements NumberScale {
  #decimals: number | undefined

  constructor(decimals: number | undefined) {
    this.#decimals = decimals
  }

  /** Display a ratio of 0.29 as 29 percent. */
  toDisplayValue(ratio: number | null): number | null {
    return ratio === null ? null : this.#roundValue(ratio * 100, this.#decimals)
  }

  /** Store 14.3 percent as a ratio of 0.143. */
  toFormValue(inputValue: number | null): number | null {
    if (inputValue === null) {
      return null
    }
    return this.#roundValue(
      inputValue / 100,
      this.#decimals === undefined ? undefined : this.#decimals + 2
    )
  }

  /** Convert a limit such as `max: 1` to 100 percent. */
  toInputLimit(ratio: number | undefined): number | undefined {
    return ratio === undefined ? undefined : this.#roundValue(ratio * 100, undefined)
  }

  #roundValue(value: number, digits: number | undefined): number {
    const roundedValue = Number.parseFloat(value.toPrecision(15))
    return digits === undefined ? roundedValue : Number(roundedValue.toFixed(digits))
  }
}
