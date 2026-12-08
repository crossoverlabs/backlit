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
 * Scales a ratio to percent units for the input, and back. A scale by 100
 * gives float noise, such as 0.29 × 100 = 28.999999999999996, so each
 * direction cuts the result to 15 significant digits, as Base UI 1.9.0 cleans
 * its own steps (`number-field/utils/validate.mjs`). With `decimals`, the
 * shown number rounds to `decimals`, and the ratio to `decimals` + 2.
 */
export class PercentScale implements NumberScale {
  #decimals: number | undefined

  constructor(decimals: number | undefined) {
    this.#decimals = decimals
  }

  /** The ratio in the form as the number that the input shows: 0.29 is 29. */
  toShown(ratio: number | null): number | null {
    return ratio === null ? null : this.#round(ratio * 100, this.#decimals)
  }

  /** The number that the person typed as the ratio for the form: 14.3 is 0.143. */
  toValue(shown: number | null): number | null {
    if (shown === null) {
      return null
    }
    return this.#round(shown / 100, this.#decimals === undefined ? undefined : this.#decimals + 2)
  }

  /** A limit of the field, a ratio, in percent units: `max: 1` is 100. */
  toLimit(ratio: number | undefined): number | undefined {
    return ratio === undefined ? undefined : this.#round(ratio * 100, undefined)
  }

  #round(value: number, digits: number | undefined): number {
    const cut = Number.parseFloat(value.toPrecision(15))
    return digits === undefined ? cut : Number(cut.toFixed(digits))
  }
}
